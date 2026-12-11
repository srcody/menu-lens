// API client for /extract and /enrich. Responses are NDJSON (netlify/functions/lib/http.ts): "progress"
// heartbeats, then "menu" | "dish" and "meta", or {type:"error",code,message}. No profile or allergen list
// is ever sent (validate-request.ts rejects unknown fields). Model text is returned as data; render it as text.
import { enrichedDishWireSchema, validateMenu, type EnrichedDishWire, type Menu } from "../../shared/schema";
import type { PreparedImage } from "./image-prep";
import { NdjsonError, readNdjson } from "./ndjson";

/** ux-flows §6 error-state keys (headline key in i18n, `err.<id>.title`). */
export type ErrorKey = "retake" | "notmenu" | "offline" | "slow" | "file" | "server";

export class ApiError extends Error {
  constructor(readonly key: ErrorKey, readonly code: string, message = code) {
    super(message);
    this.name = "ApiError";
  }
}

export type StreamEvent =
  | { kind: "progress" }
  | { kind: "menu"; menu: Menu }
  | { kind: "dish"; dish: EnrichedDishWire }
  | { kind: "meta"; meta: unknown };

/** E4: only trigger is no stream data for 20 s (ux-flows §6, N5/C15). Never auto-aborts. */
export const STALL_MS = 20_000;

export interface CallOptions {
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
  /** Fired once per silent gap of STALL_MS; the UI offers "Keep waiting" / "Cancel". */
  onStall?: () => void;
  stallMs?: number;
}

/** Maps a function error code (or HTTP status) to a §6 state. Unknown codes are E6 (server). */
export function errorKeyFor(code: string, status = 0): ErrorKey {
  switch (code) {
    case "payload_too_large":
    case "image_too_large":
    case "too_many_images":
    case "unsupported_media_type":
      return "file";
    case "unreadable":
      return "retake";
    default:
      return status === 413 || status === 415 ? "file" : "server";
  }
}

/** Stage A status -> error state, or null when the menu is usable. */
export function menuErrorKey(menu: Menu): ErrorKey | null {
  if (menu.status === "needs_retake") return "retake";
  if (menu.status === "not_a_menu") return "notmenu";
  return null;
}

/** Async iterator over typed events. Throws ApiError for error lines, bad streams and network failures. */
export async function* streamCall(path: string, body: unknown, opts: CallOptions = {}): AsyncGenerator<StreamEvent> {
  const doFetch = opts.fetchImpl ?? fetch;
  let res: Response;
  try {
    res = await doFetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: opts.signal,
      cache: "no-store",
    });
  } catch (e) {
    if (opts.signal?.aborted) throw e;
    throw new ApiError("offline", "network");
  }
  if (!res.body) throw new ApiError("server", "no_body");

  let timer: ReturnType<typeof setTimeout> | undefined;
  const arm = () => {
    clearTimeout(timer);
    if (opts.onStall) timer = setTimeout(() => { opts.onStall?.(); arm(); }, opts.stallMs ?? STALL_MS);
  };
  arm();
  try {
    for await (const line of readNdjson(res.body, arm)) {
      const ev = toEvent(line, res.status);
      if (ev) yield ev;
    }
  } catch (e) {
    if (e instanceof ApiError || opts.signal?.aborted) throw e;
    if (e instanceof NdjsonError) throw new ApiError("server", "bad_stream");
    throw new ApiError(navigator.onLine === false ? "offline" : "server", "stream_broken");
  } finally {
    clearTimeout(timer);
  }
}

function toEvent(line: unknown, status: number): StreamEvent | null {
  if (typeof line !== "object" || line === null) throw new ApiError("server", "bad_stream");
  const o = line as Record<string, unknown>;
  switch (o["type"]) {
    case "progress":
      return { kind: "progress" };
    case "meta":
      return { kind: "meta", meta: o["meta"] };
    case "error":
      throw new ApiError(errorKeyFor(String(o["code"] ?? ""), status), String(o["code"] ?? "error"));
    case "menu": {
      const m = validateMenu(o["menu"]);
      if (!m.ok) throw new ApiError("server", "invalid_menu");
      return { kind: "menu", menu: m.value };
    }
    case "dish": {
      const d = enrichedDishWireSchema.safeParse(o["dish"]);
      if (!d.success) throw new ApiError("server", "invalid_dish");
      return { kind: "dish", dish: d.data };
    }
    default:
      return null; // unknown line types are ignored (forward compatible)
  }
}

/** POST /extract. Resolves with a usable menu, or throws ApiError (retake / notmenu / ...). */
export async function extractMenu(images: readonly PreparedImage[], userLanguage: string, opts: CallOptions = {}): Promise<Menu> {
  const body = { images: images.map((i) => ({ media_type: i.media_type, data: i.data })), user_language: userLanguage };
  let menu: Menu | null = null;
  for await (const ev of streamCall("/.netlify/functions/extract", body, opts)) if (ev.kind === "menu") menu = ev.menu;
  if (!menu) throw new ApiError("server", "no_menu");
  const bad = menuErrorKey(menu);
  if (bad) throw new ApiError(bad, menu.status);
  return menu;
}

/**
 * POST /enrich for one batch of dish ids; `onDish` fires per dish as it arrives. Resolves with the batch `meta`
 * ({model, status, ...} or null when the stream sent none): stage C needs it for the model allowlist (S.9 #9),
 * so a missing meta makes the batch C-3 instead of trusting the dishes.
 */
export async function enrichBatch(
  menu: Menu,
  batchDishIds: readonly string[],
  userLanguage: string,
  onDish: (d: EnrichedDishWire) => void,
  opts: CallOptions = {},
): Promise<unknown> {
  const body = { user_language: userLanguage, menu, batch_dish_ids: batchDishIds };
  let meta: unknown = null;
  for await (const ev of streamCall("/.netlify/functions/enrich", body, opts)) {
    if (ev.kind === "dish") onDish(ev.dish);
    else if (ev.kind === "meta") meta = ev.meta;
  }
  return meta;
}

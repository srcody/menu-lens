// Test helpers: scripted mock Claude client (no network, no SDK calls), image fixtures, log capture.
import { vi } from "vitest";
import type { ClaudeClient, ClaudeEvent, ClaudeRequest, Usage } from "../../netlify/functions/lib/types.js";
import { createLogger } from "../../netlify/functions/lib/logger.js";
import { TokenBucketLimiter } from "../../netlify/functions/lib/rate-limit.js";
import type { HandlerDeps } from "../../netlify/functions/lib/handler-core.js";
import { padThaiWire, sampleMenu } from "../schema/fixtures.js";

export const OPUS = "claude-opus-5-5";
export const USAGE: Usage = { input_tokens: 1200, output_tokens: 800, cache_read_input_tokens: 0, cache_creation_input_tokens: 600 };

export interface Script {
  model?: unknown;
  noStart?: boolean;
  text?: string;
  chunks?: string[];
  stop?: string | null;
  hang?: boolean; // never yields anything
  stallAfterStart?: boolean; // message_start, then silence
  activity?: { count: number; everyMs: number }; // message_start, then thinking-like events, then text
  throws?: unknown;
}
export const okMenu = (): Script => ({ model: OPUS, text: JSON.stringify(sampleMenu()), stop: "end_turn" });
export const okEnrich = (id?: string): Script => ({ model: OPUS, text: JSON.stringify({ dishes: [{ ...padThaiWire(), id: id ?? sampleMenu().sections[0]!.dishes[0]!.id }] }), stop: "end_turn" });

export class MockClient implements ClaudeClient {
  calls: ClaudeRequest[] = [];
  signals: AbortSignal[] = [];
  yielded: ClaudeEvent[] = [];
  constructor(private scripts: Script[]) {}
  get callCount() {
    return this.calls.length;
  }
  stream(params: ClaudeRequest, { signal }: { signal: AbortSignal }): AsyncIterable<ClaudeEvent> {
    this.calls.push(structuredClone(params));
    this.signals.push(signal);
    const s = this.scripts[Math.min(this.calls.length - 1, this.scripts.length - 1)]!;
    const self = this;
    return (async function* () {
      if (s.throws !== undefined) throw s.throws;
      if (s.hang) await new Promise<never>(() => undefined);
      if (!s.noStart) {
        const ev: ClaudeEvent = { type: "message_start", model: s.model };
        self.yielded.push(ev);
        yield ev;
      }
      if (s.stallAfterStart) await new Promise<never>(() => undefined);
      for (let i = 0; i < (s.activity?.count ?? 0); i++) {
        await new Promise((r) => setTimeout(r, s.activity!.everyMs));
        yield { type: "activity" } as ClaudeEvent;
      }
      for (const t of s.chunks ?? (s.text !== undefined ? [s.text] : [])) {
        const ev: ClaudeEvent = { type: "text", text: t };
        self.yielded.push(ev);
        yield ev;
      }
      yield { type: "end", stop_reason: s.stop ?? "end_turn", usage: USAGE };
    })();
  }
}

export function deps(client: ClaudeClient, over: Partial<HandlerDeps> = {}): Partial<HandlerDeps> & { limiter: TokenBucketLimiter } {
  return {
    getClient: () => client,
    limiter: new TokenBucketLimiter({ capacity: 10_000, windowMs: 60_000 }),
    logger: createLogger(() => undefined),
    heartbeatMs: 60_000,
    deadlineMs: 2000,
    idleMs: 2000,
    ...over,
  };
}

// ---------- image fixtures ----------
const seg = (marker: number, payload: Uint8Array): number[] => [0xff, marker, (payload.length + 2) >> 8, (payload.length + 2) & 255, ...payload];
const ascii = (s: string) => Uint8Array.from(Buffer.from(s, "latin1"));

export function makeJpeg(o: { exif?: string; com?: string; scan?: string; padTo?: number } = {}): Uint8Array {
  const parts: number[] = [0xff, 0xd8];
  parts.push(...seg(0xe0, ascii("JFIF\0\x01\x01\0\0\x01\0\x01\0\0")));
  if (o.exif !== undefined) parts.push(...seg(0xe1, ascii("Exif\0\0" + o.exif)));
  if (o.com !== undefined) parts.push(...seg(0xfe, ascii(o.com)));
  parts.push(...seg(0xda, Uint8Array.of(1, 1, 0, 0, 0x3f, 0)));
  const head = Uint8Array.from(parts);
  const scan = ascii(o.scan ?? "scan-data");
  const total = Math.max(head.length + scan.length + 2, o.padTo ?? 0);
  const out = new Uint8Array(total);
  out.set(head, 0);
  out.set(scan, head.length);
  out[total - 2] = 0xff;
  out[total - 1] = 0xd9;
  return out;
}
export const makePng = (): Uint8Array => Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);
export const makeWebp = (): Uint8Array => Uint8Array.from([...ascii("RIFF"), 4, 0, 0, 0, ...ascii("WEBP"), 1, 2]);
export const b64 = (b: Uint8Array): string => Buffer.from(b).toString("base64");
export const imgEntry = (b: Uint8Array = makeJpeg(), media_type = "image/jpeg") => ({ media_type, data: b64(b) });

// ---------- request fixtures ----------
export function post(url: string, body: unknown, headers: Record<string, string> = {}, signal?: AbortSignal): Request {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  return new Request(`https://example.test${url}`, {
    method: "POST",
    body: text,
    headers: { "content-type": "application/json", "x-nf-client-connection-ip": "203.0.113.7", ...headers },
    signal,
  });
}
export const extractReq = (body: unknown = { images: [imgEntry()], user_language: "en" }, h: Record<string, string> = {}) => post("/api/extract", body, h);

export function enrichBody(over: Record<string, unknown> = {}) {
  const menu = sampleMenu();
  return { user_language: "en", menu, batch_dish_ids: [menu.sections[0]!.dishes[0]!.id], ...over };
}
export const firstDishId = (): string => sampleMenu().sections[0]!.dishes[0]!.id;
export const enrichReq = (body: unknown = enrichBody(), h: Record<string, string> = {}) => post("/api/enrich", body, h);

export interface Parsed {
  status: number;
  text: string;
  lines: Record<string, any>[]; // eslint-disable-line @typescript-eslint/no-explicit-any -- test-only loose JSON
}
export async function read(res: Response): Promise<Parsed> {
  const text = await res.text();
  const lines = text.split("\n").filter(Boolean).map((l) => JSON.parse(l));
  return { status: res.status, text, lines };
}
export const metaOf = (p: Parsed) => p.lines.find((l) => l.type === "meta")?.meta;

export function captureLogs() {
  const out: string[] = [];
  const fmt = (...a: unknown[]) => out.push(a.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(" "));
  const spies = (["log", "info", "warn", "error", "debug"] as const).map((m) => vi.spyOn(console, m).mockImplementation(fmt));
  return { out, restore: () => spies.forEach((s) => s.mockRestore()) };
}
export { createLogger };

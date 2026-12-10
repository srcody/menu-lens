// HTTP helpers. Every body is NDJSON (one JSON object per line) so streamed and single responses share
// one parser in the browser: {type:"error"}, {type:"menu"|"dish"}, {type:"progress"}, {type:"meta"}.
import { HttpError } from "./validate-request.js";

const HEADERS = {
  "content-type": "application/x-ndjson; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
};

export const toLine = (o: unknown): string => JSON.stringify(o) + "\n";

export function ndjsonResponse(status: number, lines: object[], extra: Record<string, string> = {}): Response {
  return new Response(lines.map(toLine).join(""), { status, headers: { ...HEADERS, ...extra } });
}

/** Generic body only: never an SDK message, header, stack or variable name. */
export function errorResponse(status: number, code: string, message: string, extra: Record<string, string> = {}): Response {
  return ndjsonResponse(status, [{ type: "error", code, message }], extra);
}

export function streamResponse(
  start: (write: (o: object) => void, close: () => void) => void,
  onCancel: () => void,
): Response {
  let closed = false;
  const enc = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      const write = (o: object) => {
        if (!closed) controller.enqueue(enc.encode(toLine(o)));
      };
      const close = () => {
        if (!closed) {
          closed = true;
          controller.close();
        }
      };
      start(write, close);
    },
    cancel() {
      closed = true;
      onCancel();
    },
  });
  return new Response(body, { status: 200, headers: HEADERS });
}

/** Reads the body with a hard byte cap, counting actual bytes (Content-Length can lie). */
export async function readJsonBody(req: Request, maxBytes: number): Promise<unknown> {
  const ct = req.headers.get("content-type") ?? "";
  if (!/^application\/json\s*(;|$)/i.test(ct)) throw new HttpError(415, "unsupported_media_type", "Send JSON.");
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > maxBytes) throw new HttpError(413, "payload_too_large", "Request is too large.");
  const reader = req.body?.getReader();
  if (!reader) throw new HttpError(400, "invalid_request", "Request body is not valid.");
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > maxBytes) {
      void reader.cancel().catch(() => undefined);
      throw new HttpError(413, "payload_too_large", "Request is too large.");
    }
    chunks.push(value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new HttpError(400, "invalid_request", "Request body is not valid.");
  }
}

// NDJSON line parser for the function responses (see netlify/functions/lib/http.ts). Pure, no I/O.

export class NdjsonError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NdjsonError";
  }
}

/** Incremental splitter: feed text chunks, get complete parsed lines back. Blank lines are skipped. */
export class NdjsonSplitter {
  private buf = "";
  push(chunk: string): unknown[] {
    this.buf += chunk;
    const parts = this.buf.split("\n");
    this.buf = parts.pop() ?? "";
    return parts.map(parseLine).filter((x): x is { v: unknown } => x !== null).map((x) => x.v);
  }
  /** Call at end of stream: a final line without a trailing newline still counts. */
  end(): unknown[] {
    const rest = this.buf;
    this.buf = "";
    const r = parseLine(rest);
    return r ? [r.v] : [];
  }
}

function parseLine(line: string): { v: unknown } | null {
  const s = line.trim();
  if (s === "") return null;
  try {
    return { v: JSON.parse(s) };
  } catch {
    throw new NdjsonError("Malformed line in response stream.");
  }
}

/**
 * Async iterator over parsed lines. `onChunk` fires for every network chunk (used for the stall timer).
 * Honors the reader's cancellation when the consumer stops iterating.
 */
export async function* readNdjson(body: ReadableStream<Uint8Array>, onChunk?: () => void): AsyncGenerator<unknown> {
  const reader = body.getReader();
  const dec = new TextDecoder();
  const sp = new NdjsonSplitter();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      onChunk?.();
      yield* sp.push(dec.decode(value, { stream: true }));
    }
    yield* sp.push(dec.decode());
    yield* sp.end();
  } finally {
    void reader.cancel().catch(() => undefined);
  }
}

// Allowlist logger (PD §2.1 F-8). Only these keys can ever be written; strings are shape-checked.
// Never pass request bodies, error messages, images, menu text or profiles: they have no allowed key.
export const ALLOWED_LOG_KEYS = [
  "event",
  "stage",
  "request_id",
  "prompt_id",
  "model",
  "fail_reason",
  "stop_reason",
  "usage",
  "latency_ms",
  "attempt",
  "http_status",
  "error_name",
  "status",
  "schema_issue",
] as const;
type AllowedKey = (typeof ALLOWED_LOG_KEYS)[number];
export type LogFields = Partial<Record<AllowedKey, string | number | null | Record<string, number>>>;

const SAFE_STRING = /^[A-Za-z0-9_.:\-]{1,64}$/;

export interface Logger {
  log(fields: LogFields): void;
}

export function createLogger(sink: (line: string) => void = (l) => console.log(l)): Logger {
  return {
    log(fields) {
      const out: Record<string, unknown> = {};
      for (const k of ALLOWED_LOG_KEYS) {
        const v = (fields as Record<string, unknown>)[k];
        if (v === undefined) continue;
        if (k === "usage" && v !== null && typeof v === "object") {
          const u: Record<string, number> = {};
          for (const [uk, uv] of Object.entries(v)) if (typeof uv === "number" && SAFE_STRING.test(uk)) u[uk] = uv;
          out[k] = u;
        } else if (typeof v === "number" || v === null) out[k] = v;
        else if (typeof v === "string") out[k] = SAFE_STRING.test(v) ? v : "[redacted]";
      }
      sink(JSON.stringify(out));
    },
  };
}

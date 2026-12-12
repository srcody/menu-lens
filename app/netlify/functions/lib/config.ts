// Backend limits. Sources: docs/07 security rules, PD §3, docs/work/spec/netlify-limits.md (C17).
export const MAX_IMAGES = 3;
/** "Max 5 MB each" is read as 5 MiB, inclusive, measured on DECODED bytes (QA plan §4, open question answered). */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
/** Whole request body cap. Netlify buffered payload limit is ~6 MB [Verify C17]; stay under it. */
export const MAX_EXTRACT_BODY_BYTES = 5_900_000;
export const MAX_ENRICH_BODY_BYTES = 256 * 1024;
export const NETLIFY_SYNC_PAYLOAD_BYTES = 6_000_000; // [Verify] docs.netlify.com blocked, see netlify-limits.md
/** Observed on the first deploy (2026-12-11 logs): functions are killed at exactly 30,000 ms. [Sourced: our logs] */
export const NETLIFY_SYNC_TIMEOUT_MS = 30_000;
/** Total deadline for a stage including retries; below the platform limit. */
export const STAGE_DEADLINE_MS = 26_000;
/** Abort if the upstream stream sends NO event (text, thinking, ping) this long. Thinking and ping events
 *  count as activity (before 2026-12-12 they did not, and enrich died at ~21 s during adaptive thinking). */
export const STREAM_IDLE_MS = 20_000;
export const HEARTBEAT_MS = 5_000;
/** Guard against runaway model output held in memory. */
export const MAX_MODEL_OUTPUT_CHARS = 2_000_000;
/** Client resize target is 1,600 px JPEG q~0.8, expected < 1 MB per page [Estimate, PD §3]. */
export const CLIENT_TARGET_IMAGE_BYTES = 1_000_000;

/** Best-effort, per instance. Not global (see netlify-limits.md). [Estimate] demo values. */
export const RATE_LIMITS = {
  extract: { capacity: 6, windowMs: 10 * 60_000 },
  enrich: { capacity: 60, windowMs: 10 * 60_000 },
} as const;

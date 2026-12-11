# Netlify function and streaming limits (C17)

Owner: backend-engineer (Omar). Date: 2026-12-10. Status: **partly verified. Official page not reachable.**

## Evidence status
- `docs.netlify.com` could not be fetched from this session (DNS failure: host outside the allowed network domains). **[Verify]** every figure below against the official page once `docs.netlify.com` is allowed.
- The figures come from a web-search summary of the official Netlify docs pages "Functions API reference", "Configuration for functions" and "Lambda compatibility for Functions" (https://docs.netlify.com/build/functions/api/, https://docs.netlify.com/build/functions/configuration/, https://docs.netlify.com/build/functions/lambda-compatibility/), plus Netlify forum threads. That is secondary evidence, so every row is **[Verify]**.

| Limit | Value reported | Label | Used in code as |
|---|---|---|---|
| Synchronous function execution | 60 s, not configurable | [Verify] | `NETLIFY_SYNC_TIMEOUT_MS = 60000`; `STAGE_DEADLINE_MS = 50000` (test pins deadline < limit) |
| Streaming function execution | Same 60 s window; streamed response up to 20 MB | [Verify] | Heartbeats every 5 s; idle abort 20 s |
| Buffered request/response payload | 6 MB; binary bodies base64-encoded so ~4.5 MB of binary | [Verify] | `MAX_EXTRACT_BODY_BYTES = 5,900,000` (JSON body, base64 inside) |
| Background functions | 15 min, no response streaming | [Verify] | Not used (the browser needs the stream) |
| Conflicting reports | Old docs and forum posts: 10 s (26 s on paid plans); one recent forum report of a streaming function killed at 30 s | [Verify] | Test on a deploy preview in B1 |

## Consequences for the design (planning, [Estimate])
1. **Payload.** 3 images at the 5 MiB per-image rule cannot fit in a ~6 MB request. The effective limit is the body cap (about 4.4 MB of image bytes in total). The device resize (1,600 px JPEG, expected under 1 MB per page) fits easily: 3 pages are about 4 MB of base64. The per-image 5 MiB rule is kept as a sanity cap. QA plan §4 expects "4.9 MB decoded must pass" through the whole handler. That conflicts with this payload limit. The per-image rule is tested at the parser, and the body cap at the handler.
2. **60 s window vs stage time.** Stage A on a 2 to 3 page dense menu may approach 50 s (PD §6 plans a full menu in at most 90 s across stages; per-call time is unmeasured). If B1 shows A over about 40 s, options are: fewer pages per call (one call per page, merged in the browser), a lower effort, or a background function plus polling. Raise this with ai-pipeline-architect before B1.
3. **Streaming.** Upstream is streamed from Claude. The browser stream carries heartbeats and then validated results only. Whether Netlify cuts a stream at 30 s (forum report) is checked at B1 with a deliberate 35 s heartbeat-only run (no model cost).
4. **Rate limit.** In-memory per instance only; instances are recycled and run in parallel, so the limit is best effort and not global. Candidate real fix: Netlify rate-limiting rules in `netlify.toml` (`[[headers]]`/edge rules) **[Verify: not confirmed to exist for functions on this plan]**. Client IP is read only from `x-nf-client-connection-ip` **[Verify]**; `X-Forwarded-For` is ignored.

## Next steps
- Project owner: allow `docs.netlify.com`, or paste the "Functions" limits table, so this file can move to **[Sourced]**.
- B1 (owner approval, cap $5): measure real stage A time and the streaming cut-off on a deploy preview.

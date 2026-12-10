---
name: netlify-claude-functions
description: "Build the Menu Lens backend on Netlify Functions in TypeScript: Claude API calls with @anthropic-ai/sdk, input validation, streaming responses, schema validation, rate limits, secrets and deploy settings. Use for any server-side code or deploy question."
metadata:
  used_by: [ai-pipeline-architect, frontend-engineer, backend-engineer]
---

# Netlify Functions and the Claude API

## Layout
`app/netlify/functions/{extract,enrich,rank,ask,card}.ts`, shared code in `app/netlify/functions/lib/` (client, prompts, schema validation, limits). `netlify.toml` at the repository root sets the base `app`, the build command and the functions folder.

## Claude client
- `import Anthropic from "@anthropic-ai/sdk"`; create one client per cold start; the key comes from `process.env.ANTHROPIC_API_KEY`.
- Follow the API rules in `prompt-engineering-claude` (model, adaptive thinking, explicit effort, structured outputs, refusal check, fallbacks, no prefill, no forced tool choice).
- Use streaming for enrich and ask; return a streamed `Response` to the browser.
- Before writing new Claude API code, check current SDK usage in the official docs; never guess method names.

## Every function
1. Allow `POST` only; parse JSON; reject unexpected fields.
2. Enforce limits: max 3 images, max 5 MB each, image MIME types only, a request timeout.
3. Rate-limit per IP (simple in-memory token bucket for the demo; document its limits).
4. Validate the model output against the schema (zod or ajv). On failure retry once, then return 502 with a friendly message.
5. Log the request ID, stage, latency, `usage` and stop reason. Never log images, menus or profiles.
6. Map SDK typed errors to HTTP codes: rate limit → 429, overloaded → 503, everything else → 502.

## Secrets and deploy
- `ANTHROPIC_API_KEY` only in Netlify environment variables; locally, use `ant auth login` or a git-ignored `.env`.
- Deploy previews for every pull request; production from `main`.

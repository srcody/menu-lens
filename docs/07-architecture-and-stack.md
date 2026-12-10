# 07. Architecture and stack

## Stack
| Layer | Choice | Why |
|---|---|---|
| Frontend | React + TypeScript + Vite, as an installable PWA | Matches the Experts21 web app; camera works in mobile browsers; no app store |
| Styling | Plain CSS modules or Tailwind (frontend-engineer decides in the design doc) | Fast to build; accessible defaults |
| Backend | Netlify Functions (TypeScript) | Keeps the API key server-side; free tier; one-click deploy from GitHub |
| AI | Claude API via `@anthropic-ai/sdk` | Vision, structured outputs, streaming |
| Storage | **None on the server.** Profile and scan history in the browser (`localStorage` or IndexedDB) | Privacy by design; no database to secure |
| Tests | Vitest (unit), Playwright (end to end), the `evals/` harness (AI quality) | One tool per layer |
| Hosting | Netlify, deployed from `main` | Same as Experts21 |

## Folder layout (to be created by the build team)
```
app/
  index.html
  src/            React app: screens, components, hooks, i18n
  netlify/functions/
    extract.ts    stage A
    enrich.ts     stage B (streaming)
    rank.ts       stage C reasons
    ask.ts        stage D chat (streaming)
    card.ts       stage E server card
  shared/         menu schema types, shared by app and functions
  tests/          Vitest and Playwright
evals/
  test-menus/     gold set
  run-evals.ts    harness
netlify.toml
```

## Data flow
1. The browser captures the photo, resizes it, strips EXIF metadata (location) and sends base64 to `/extract`.
2. `/extract` validates size and type, calls Claude and validates the JSON against the schema. It never stores the image.
3. The browser sends the `Menu` JSON (no image) to `/enrich`, which streams enriched dishes back.
4. Ranking runs **in the browser** against the on-device profile. Only the shortlist and the profile's *allergen and diet list* go to `/rank` for reason lines.
5. Chat and server-card requests send only the enriched menu, the question and the allergen list.

## Security rules
- `ANTHROPIC_API_KEY` exists only in Netlify environment variables. Never in the browser, the repository or logs.
- Functions enforce: max 3 images, max 5 MB each, image MIME types only, a per-IP rate limit, and a request timeout.
- Validate every model output against the schema before use. Invalid output means a retry, then a clear error. Never a partial guess.
- No `dangerouslySetInnerHTML` with model output. Render it as text.
- Log request IDs, latency and token usage, never images or profiles.

## Environments
- **Local:** `netlify dev` with a key from `ant auth login` or a local `.env` that is git-ignored.
- **Preview:** a Netlify deploy preview per pull request.
- **Production:** `main`.

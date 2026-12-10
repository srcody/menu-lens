---
name: react-pwa-camera
description: "Build the Menu Lens frontend: React + TypeScript + Vite PWA, camera capture and image prep, streaming results, on-device storage, i18n and the ranking module. Use for any frontend code."
metadata:
  used_by: [ux-designer, frontend-engineer]
---

# React PWA with camera

## Setup
- Vite + React + TypeScript (strict). Same toolchain as the Experts21 `web/` app.
- PWA: a web app manifest, icons and a service worker that caches the app shell (for example `vite-plugin-pwa`). Never cache API responses containing profiles.

## Camera and images
- Use `<input type="file" accept="image/*" capture="environment">` as the reliable baseline; add a `getUserMedia` live viewfinder only if time allows.
- Draw to a canvas to resize (long edge about 1,600 px) and re-encode to JPEG; this also strips EXIF.
- Show a thumbnail strip for up to 3 pages, with remove and reorder.

## Data and state
- Types from `app/shared/schema.ts` only.
- Profile and history in `localStorage` or IndexedDB, behind one `storage.ts` module, with a "delete all my data" function.
- Ranking in `src/lib/rank.ts`, pure and unit-tested.

## Streaming
- Read `/enrich` and `/ask` responses with `fetch` + `ReadableStream`; render dishes as they arrive.
- Abort with `AbortController` when the user leaves the screen.

## Rules
- Render model text as text, never HTML.
- All strings through i18n.
- Every component meets the `ux-accessibility` checklist.

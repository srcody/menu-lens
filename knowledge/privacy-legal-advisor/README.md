# Knowledge folder: Celeste, Privacy & Legal Advisor (`privacy-legal-advisor`)

The `privacy-legal-advisor` agent reads this folder **before every answer**. Put documents here that only this agent needs. Documents several agents need go in [`knowledge/shared/`](../shared/README.md).

## What belongs here
- Provider terms and policies (Anthropic, Netlify)
- School rules on publishing student apps

## What does not belong here
- General research. That belongs in `docs/01-09` (propose changes instead).
- Passwords, API keys, tokens or personal IDs.

## Conventions
- **Formats:** Markdown, text, CSV, JSON, images or PDF. Add a short `.md` summary next to PDFs and images.
- **File names:** `YYYY-MM-DD-short-description.ext`.
- **Header:** start Markdown notes with a source line, a date and the status (draft, final or superseded).
- **Superseded files:** move them to `archive/` instead of deleting them.

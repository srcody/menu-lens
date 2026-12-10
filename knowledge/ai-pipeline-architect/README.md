# Knowledge folder: Kai, AI Pipeline Architect (`ai-pipeline-architect`)

The `ai-pipeline-architect` agent reads this folder **before every answer**. Put documents here that only this agent needs. Documents several agents need go in [`knowledge/shared/`](../shared/README.md).

## What belongs here
- Prompt experiments and their results
- Anthropic docs excerpts the team relies on

## What does not belong here
- General research. That belongs in `docs/01-09` (propose changes instead).
- Passwords, API keys, tokens or personal IDs.

## Conventions
- **Formats:** Markdown, text, CSV, JSON, images or PDF. Add a short `.md` summary next to PDFs and images.
- **File names:** `YYYY-MM-DD-short-description.ext`.
- **Header:** start Markdown notes with a source line, a date and the status (draft, final or superseded).
- **Superseded files:** move them to `archive/` instead of deleting them.

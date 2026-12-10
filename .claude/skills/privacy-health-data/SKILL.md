---
name: privacy-health-data
description: "Apply privacy-by-design and health-data caution to Menu Lens: data minimization, on-device storage, EXIF stripping, logging rules, disclaimers, terms, and the laws that may apply (FTC Health Breach Notification Rule, state health-data laws, COPPA). Use for any feature touching user data or user-facing legal text."
metadata:
  used_by: [product-manager, ai-safety-red-team, allergen-safety-advisor, backend-engineer, privacy-legal-advisor]
---

# Privacy and health data

Reference: `docs/08-privacy-safety-legal.md`. Legal content: confirm with a licensed attorney before any public launch [Verify].

## Data minimization checklist
| Question | Required answer |
|---|---|
| Does this feature need the data at all? | Yes, with a stated reason |
| Can it stay on the device? | Default yes |
| Is any identifier attached (name, email, location)? | No |
| Is it logged? | Only request ID, stage, latency, tokens |
| Can the user delete it? | One tap |

## Rules
- Allergy and diet data are treated as sensitive health data.
- Strip EXIF before upload; never store photos on our side.
- Send the allergen and diet list only to the stages that need it (rank reasons, ask, card), never to extract or enrich.
- Disclose that photos are processed by an AI provider (Anthropic) and link its policy [Verify current terms].
- No analytics SDKs that collect identifiers in the MVP.

## Laws to check before a public launch [Verify]
- FTC Act section 5 (deceptive claims: never overstate accuracy) and the FTC Health Breach Notification Rule.
- State consumer-health-data laws (for example Washington's My Health My Data Act).
- COPPA for users under 13.
- GDPR if offered in the EU (health data is a special category).

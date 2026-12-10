---
name: ux-accessibility
description: "Design accessible, mobile-first Menu Lens screens: camera flow, results, allergen badges, profile setup, server card, error states and WCAG 2.2 AA checks. Use for any screen, component or copy layout decision."
metadata:
  used_by: [product-manager, translation-localization-specialist, ux-designer, frontend-engineer, qa-test-engineer]
---

# UX and accessibility

## Core screens
1. **Onboarding:** what it does, the disclaimer, privacy summary, profile setup (allergens, diets, language, budget) in 3 steps or fewer.
2. **Capture:** full-screen camera, framing guide, add-page button (max 3), upload from gallery, retake tips.
3. **Processing:** staged progress ("Reading menu…", "Checking ingredients…"); show dishes as they stream in.
4. **Results:** a Top picks card, then the full menu by section. Each dish shows its name, explanation, price, allergen badges and diet chips. Excluded dishes collapse with the reason.
5. **Dish detail:** ingredients (stated and typical), every allergen with level and evidence, calories range.
6. **Server card:** always bilingual, **no translation toggle** (decision D-10): large text in the menu's language with the user's language shown alongside, from the fixed ARR §4.3 template. Non-reviewed languages are marked "not reviewed" and include the English text.
7. **Errors:** retake, not-a-menu, offline, timeout. Each has a clear next action.

## Accessibility (WCAG 2.2 AA)
- Badges: color + icon + text. Contrast at least 4.5:1 for text and 3:1 for icons.
- Tap targets at least 44×44 px; one-handed reach for primary actions.
- Screen-reader labels for every badge ("Peanuts: likely, traditional garnish").
- Supports 200% text zoom and dark mode; respects reduced motion.
- Live regions announce streaming results without flooding.

## Deliverables
`docs/work/design/ux-flows.md`: flow diagram, screen-by-screen wireframes (Markdown or SVG), the component list, the copy deck keys and the accessibility checklist.

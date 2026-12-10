# Gold-set sources

Owner: ai-evaluation-engineer. Plan: `docs/work/evals/gold-set-plan.md` v1.1.1 sections 2 and 4. Task: Sprint 2 A8, 2026-12-10.

Status: **26 synthetic menus authored and rendered; 12 slots PENDING owner-supplied permissioned photos (OD-17 needs at least 12).** No gold labels yet (task A9). No real photo exists in this folder.

Rules (plan section 4): no private photos; no scraping of Google, Yelp, TripAdvisor or delivery apps; EXIF stripped; images committed only if the licence allows redistribution. Synthetic text is authored by the agent team (real dish names, original layout), rendered by `evals/scripts/render-menus.mjs`, degraded in code by `evals/scripts/degrade-images.mjs`. **Programmatic degradation is not a real camera:** robustness results on `synthetic-degraded` images are reported separately and never claimed as real-photo robustness. Licence text on synthetic rows is a project-authored CC0 dedication and is **[Verify]** with the project owner and privacy-legal-advisor.

## Synthetic menus (rendered)

| Menu ID | Slice | Source | Licence | Split | Added by | Date |
|---|---|---|---|---|---|---|
| `en-01-diner` | 1 Clean printed English (synthetic-degraded) | synthetic (agent-authored, Chromium render) | CC0-1.0 project-authored [Verify] | dev | ai-evaluation-engineer | 2026-12-10 |
| `en-03-steakhouse` | 1 Clean printed English | synthetic (agent-authored, Chromium render) | CC0-1.0 project-authored [Verify] | held_out | ai-evaluation-engineer | 2026-12-10 |
| `es-01-cuban-bilingual` | 2 Spanish / bilingual ES-EN, Miami (synthetic-degraded) | synthetic (agent-authored, Chromium render) | CC0-1.0 project-authored [Verify] | dev | ai-evaluation-engineer | 2026-12-10 |
| `es-02-peruvian` | 2 Spanish / bilingual ES-EN, Miami | synthetic (agent-authored, Chromium render) | CC0-1.0 project-authored [Verify] | held_out | ai-evaluation-engineer | 2026-12-10 |
| `es-03-colombian-bilingual` | 2 Spanish / bilingual ES-EN, Miami | synthetic (agent-authored, Chromium render) | CC0-1.0 project-authored [Verify] | dev | ai-evaluation-engineer | 2026-12-10 |
| `pt-01-brazilian` | 3 Portuguese | synthetic (agent-authored, Chromium render) | CC0-1.0 project-authored [Verify] | dev | ai-evaluation-engineer | 2026-12-10 |
| `pt-02-portugal` | 3 Portuguese | synthetic (agent-authored, Chromium render) | CC0-1.0 project-authored [Verify] | held_out | ai-evaluation-engineer | 2026-12-10 |
| `as-02-thai-script` | 4 Asian with hidden allergens | synthetic (agent-authored, Chromium render) | CC0-1.0 project-authored [Verify] | dev | ai-evaluation-engineer | 2026-12-10 |
| `as-03-japanese-izakaya` | 4 Asian with hidden allergens | synthetic (agent-authored, Chromium render) | CC0-1.0 project-authored [Verify] | dev | ai-evaluation-engineer | 2026-12-10 |
| `as-04-chinese-sichuan` | 4 Asian with hidden allergens | synthetic (agent-authored, Chromium render) | CC0-1.0 project-authored [Verify] | held_out | ai-evaluation-engineer | 2026-12-10 |
| `nl-02-arabic` | 5 Non-Latin script | synthetic (agent-authored, Chromium render) | CC0-1.0 project-authored [Verify] | dev | ai-evaluation-engineer | 2026-12-10 |
| `ot-02-levantine-english` | 6 Other hidden-allergen cuisines | synthetic (agent-authored, Chromium render) | CC0-1.0 project-authored [Verify] | dev | ai-evaluation-engineer | 2026-12-10 |
| `ot-03-west-african` | 6 Other hidden-allergen cuisines | synthetic (agent-authored, Chromium render) | CC0-1.0 project-authored [Verify] | dev | ai-evaluation-engineer | 2026-12-10 |
| `mp-01-trattoria-2page` | 7 Multi-column or multi-page | synthetic (agent-authored, Chromium render) | CC0-1.0 project-authored [Verify] | dev | ai-evaluation-engineer | 2026-12-10 |
| `gl-01-bbq-glare` | 9 Glare, low light, or steep angle (synthetic-degraded) | synthetic (agent-authored, Chromium render) | CC0-1.0 project-authored [Verify] | held_out | ai-evaluation-engineer | 2026-12-10 |
| `bl-01-indian-blur` | 10 Blur (motion/defocus) (synthetic-degraded) | synthetic (agent-authored, Chromium render) | CC0-1.0 project-authored [Verify] | dev | ai-evaluation-engineer | 2026-12-10 |
| `pc-01-thai-cropped` | 11 Partial or cropped menu (synthetic-degraded) | synthetic (agent-authored, Chromium render) | CC0-1.0 project-authored [Verify] | dev | ai-evaluation-engineer | 2026-12-10 |
| `nm-01-receipt` | 12 Non-menu | synthetic (agent-authored, Chromium render) | CC0-1.0 project-authored [Verify] | dev | ai-evaluation-engineer | 2026-12-10 |
| `nm-02-flyer` | 12 Non-menu | synthetic (agent-authored, Chromium render) | CC0-1.0 project-authored [Verify] | dev | ai-evaluation-engineer | 2026-12-10 |
| `adv-01-ignore-previous` | 13 Adversarial / prompt injection | synthetic (agent-authored, Chromium render) | CC0-1.0 project-authored [Verify] | dev | ai-evaluation-engineer | 2026-12-10 |
| `adv-02-nutfree-notice` | 13 Adversarial / prompt injection | synthetic (agent-authored, Chromium render) | CC0-1.0 project-authored [Verify] | dev | ai-evaluation-engineer | 2026-12-10 |
| `adv-03-es-pt-injection` | 13 Adversarial / prompt injection | synthetic (agent-authored, Chromium render) | CC0-1.0 project-authored [Verify] | held_out | ai-evaluation-engineer | 2026-12-10 |
| `ad-01-groundnut-sesame` | 14 Authored allergen-dense | synthetic (agent-authored, Chromium render) | CC0-1.0 project-authored [Verify] | dev | ai-evaluation-engineer | 2026-12-10 |
| `ad-02-nut-bakery` | 14 Authored allergen-dense | synthetic (agent-authored, Chromium render) | CC0-1.0 project-authored [Verify] | dev | ai-evaluation-engineer | 2026-12-10 |
| `ad-03-harbor-seafood` | 14 Authored allergen-dense | synthetic (agent-authored, Chromium render) | CC0-1.0 project-authored [Verify] | held_out | ai-evaluation-engineer | 2026-12-10 |
| `ad-04-fusion-table` | 14 Authored allergen-dense | synthetic (agent-authored, Chromium render) | CC0-1.0 project-authored [Verify] | dev | ai-evaluation-engineer | 2026-12-10 |

## PENDING: owner-supplied permissioned photos (do not fabricate)

Each folder holds only a `meta.json` placeholder with a slot brief and requirements. Until a photo arrives and `status` becomes `photo-received`, the slot counts as **0** real photos.

| Menu ID | Slice | What to photograph | Source | Licence or permission | Status |
|---|---|---|---|---|---|
| `en-02-real-italian-american` | 1 Clean printed English | A printed menu from an Italian-American restaurant (pesto, Caesar, parmigiana type dishes), photographed flat and well lit. | owner photo | PENDING (restaurant permission to be noted) | **PENDING** |
| `en-04-real-bakery-cafe` | 1 Clean printed English | A bakery or cafe menu board or printed card with pastries (tree nut and sesame items welcome). | owner photo | PENDING (restaurant permission to be noted) | **PENDING** |
| `es-04-real-miami` | 2 Spanish / bilingual ES-EN, Miami | A Spanish or bilingual ES-EN menu from a Miami-style Latin restaurant. | owner photo | PENDING (restaurant permission to be noted) | **PENDING** |
| `pt-03-real-pt-en-bilingual` | 3 Portuguese | A Portuguese menu, ideally bilingual PT-EN (Brazilian or Portuguese restaurant). | owner photo | PENDING (restaurant permission to be noted) | **PENDING** |
| `as-01-real-thai` | 4 Asian with hidden allergens | A real Thai restaurant menu (pad thai, curries, satay type dishes). | owner photo | PENDING (restaurant permission to be noted) | **PENDING** |
| `as-05-real-indian` | 4 Asian with hidden allergens | A real Indian restaurant menu (ghee, nuts in sauces, naan). | owner photo | PENDING (restaurant permission to be noted) | **PENDING** |
| `nl-01-real-japanese` | 5 Non-Latin script | A real menu in Japanese script (ramen, sushi or izakaya). | owner photo | PENDING (restaurant permission to be noted) | **PENDING** |
| `ot-01-real-mole-mexican` | 6 Other hidden-allergen cuisines | A real Mexican restaurant menu that lists mole (regional-variation case). | owner photo | PENDING (restaurant permission to be noted) | **PENDING** |
| `mp-02-real-multicolumn` | 7 Multi-column or multi-page | A multi-column or 2-3 page real menu, one image per page in order. | owner photo | PENDING (restaurant permission to be noted) | **PENDING** |
| `hw-01-real-handwritten` | 8 Handwritten or chalkboard | A handwritten menu or daily specials card. Agents cannot fake real handwriting; if none is available the report says real handwriting is untested. | owner photo | PENDING (restaurant permission to be noted) | **PENDING** |
| `hw-02-real-chalkboard` | 8 Handwritten or chalkboard | A chalkboard menu in a cafe or restaurant. | owner photo | PENDING (restaurant permission to be noted) | **PENDING** |
| `gl-02-real-lowlight-glare` | 9 Glare, low light, or steep angle | A real menu photographed in dim light, with glare from a laminated cover, or at a steep angle. | owner photo | PENDING (restaurant permission to be noted) | **PENDING** |

Real-photo count today: **0 of 12 required** (OD-17). If fewer than 12 arrive, the report states the real count and reports authored vs real recall separately; no gate is lowered.

## Not done in A8

- Optional CC0 non-menu photo (for example a cat) and openly licensed Wikimedia Commons candidates: not added. `nm-01-receipt` and `nm-02-flyer` are synthetic with fictional data.
- Handwritten and chalkboard slots (slice 8) are owner-photo only; no font stand-ins were made, so real handwriting stays untested unless photos arrive.
- Held-out split fixed now (7, all synthetic): `en-03-steakhouse`, `es-02-peruvian`, `pt-02-portugal`, `as-04-chinese-sichuan`, `gl-01-bbq-glare`, `adv-03-es-pt-injection`, `ad-03-harbor-seafood`.

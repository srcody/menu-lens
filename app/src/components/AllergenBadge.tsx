import { useState } from "react";
import type { AllergenKey } from "../../shared/constants";
import { FALLBACK_EVIDENCE } from "../../shared/stage-c";
import { localizeStageC } from "../../shared/ui/stage-c-copy";
import { ALLERGEN_DISPLAY, RESULT_COPY, askBadgeA11y, askBadgeText, joinA11y, type UiLang } from "../../shared/ui/results-copy";
import { useI18n } from "../i18n";
import type { BadgeState } from "../lib/row-model";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Shape per level (never color alone, never a check mark, shield or green: AR 2.2). aria-hidden: the text carries the meaning. */
function Icon({ kind }: { kind: BadgeState }) {
  const common = { width: 20, height: 20, viewBox: "0 0 20 20", "aria-hidden": true, focusable: false, className: "badge-icon" } as const;
  switch (kind) {
    case "stated":
      return (<svg {...common}><polygon points="6,1 14,1 19,6 19,14 14,19 6,19 1,14 1,6" fill="currentColor" /><text x="10" y="14.5" textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff">!</text></svg>);
    case "likely":
      return (<svg {...common}><polygon points="10,1 19,18 1,18" fill="currentColor" /><text x="10" y="16" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">!</text></svg>);
    case "possible":
      return (<svg {...common}><polygon points="10,1 19,10 10,19 1,10" fill="none" stroke="currentColor" strokeWidth="2" /><text x="10" y="13.5" textAnchor="middle" fontSize="10" fontWeight="700" fill="currentColor">~</text></svg>);
    case "ask":
    case "unvalidated":
      return (<svg {...common}><circle cx="10" cy="10" r="8.5" fill="none" stroke="currentColor" strokeWidth="2" /><text x="10" y="14.5" textAnchor="middle" fontSize="12" fontWeight="700" fill="currentColor">?</text></svg>);
    case "checking":
      return (<svg {...common}><circle cx="10" cy="10" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2 2" /><circle cx="6" cy="10" r="1.3" fill="currentColor" /><circle cx="10" cy="10" r="1.3" fill="currentColor" /><circle cx="14" cy="10" r="1.3" fill="currentColor" /></svg>);
    case "not_expected":
      return (<svg {...common}><circle cx="10" cy="10" r="8.5" fill="none" stroke="currentColor" strokeWidth="1" /><line x1="6" y1="10" x2="14" y2="10" stroke="currentColor" strokeWidth="1.5" /></svg>);
  }
}

/** `t` with the key typed as a plain string (badge keys are built from the level). */
export type StrT = (key: string, vars?: Record<string, string | number>) => string;

export interface BadgeText {
  /** Visible first line. For `ask` this is exactly `askBadgeText` (C5). */
  readonly text: string;
  /** Visible second line: only the unvalidated tag. */
  readonly tag: string | null;
  /** Accessible name. For `ask` this is exactly `askBadgeA11y` (C5). */
  readonly a11y: string;
  /** Tap-detail text (AR 2.2 / sign-off item 3). Null for `checking`. */
  readonly detail: string | null;
}

/** All badge strings for one allergen and level. Pure; the component and the tests both use it. */
export function badgeText(
  kind: BadgeState,
  allergen: AllergenKey,
  evidence: string | null,
  lang: UiLang,
  tt: StrT,
): BadgeText {
  const name = ALLERGEN_DISPLAY[lang][allergen];
  const Name = cap(name);
  const ev = localizeStageC(evidence && evidence.trim() !== "" ? evidence : FALLBACK_EVIDENCE, lang);
  switch (kind) {
    case "stated":
    case "likely":
    case "possible": {
      const text = tt(`badge.${kind}`, { allergen: name });
      const detail = tt(`badge.detail.${kind}`, { evidence: ev });
      return { text, tag: null, a11y: `${text}. ${detail}`, detail };
    }
    case "ask": {
      const text = askBadgeText("ask", allergen, lang) as string;
      return { text, tag: null, a11y: askBadgeA11y("ask", allergen, lang) as string, detail: RESULT_COPY[lang].detailAsk };
    }
    case "unvalidated": {
      const text = askBadgeText("ask", allergen, lang) as string;
      const tag = tt("allergen.unvalidated.tag");
      const detail = tt("badge.unvalidated.detail", { allergen: name });
      // visible text = text + tag (two lines); the name starts with both, then adds the detail (C3 ruling)
      return { text, tag, a11y: joinA11y(joinA11y(text, tag), detail), detail };
    }
    case "checking": {
      const text = tt("badge.checking");
      // visible = "{Name}: {text}"; the name adds only "Not final yet." (C3 ruling)
      return { text, tag: null, a11y: `${Name}: ${text} ${tt("badge.checking.more")}`, detail: null };
    }
    case "not_expected": {
      const text = tt("badge.notExpected", { allergen: name });
      const detail = tt("badge.detail.notExpected", { allergen: name });
      return { text, tag: null, a11y: `${text} ${detail}`, detail };
    }
  }
}

interface Props {
  allergen: AllergenKey;
  kind: BadgeState;
  evidence?: string | null;
  /** S8: detail and evidence are always on the page, no tap needed. */
  alwaysDetail?: boolean;
}

/**
 * One allergen badge: shape + text + border pattern (color is redundant). Text wraps and is never truncated.
 * `checking` shows the single keyed string "Checking allergens…"; the allergen name sits in its own element.
 */
export function AllergenBadge({ allergen, kind, evidence = null, alwaysDetail = false }: Props) {
  const { t, lang } = useI18n();
  const [open, setOpen] = useState(false);
  const b = badgeText(kind, allergen, evidence, lang, t as unknown as StrT);
  const body = (
    <>
      <Icon kind={kind} />
      <span className="badge-label">
        {kind === "checking" && <span className="badge-name">{cap(ALLERGEN_DISPLAY[lang][allergen])}: </span>}
        <span className="badge-text">{b.text}</span>
        {b.tag && <span className="badge-tag">{b.tag}</span>}
      </span>
    </>
  );
  const showDetail = b.detail !== null && (alwaysDetail || open);
  const detail = showDetail && (
    <div className="badge-detail">
      <p>{b.detail}</p>
      {(kind === "ask" || kind === "unvalidated" || kind === "not_expected") && evidence && <p>{t("badge.evidence", { evidence: localizeStageC(evidence, lang) })}</p>}
    </div>
  );
  if (kind === "checking" || alwaysDetail) {
    return (
      <div className={`badge badge-${kind}`} data-kind={kind} data-allergen={allergen}>
        <div className="badge-face" role="group" aria-label={b.a11y}>{body}</div>
        {detail}
      </div>
    );
  }
  return (
    <div className={`badge badge-${kind}`} data-kind={kind} data-allergen={allergen}>
      <button type="button" className="badge-face" aria-label={b.a11y} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {body}
      </button>
      {detail}
    </div>
  );
}

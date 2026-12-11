// PLUG-IN POINT FOR T2. Thin end-to-end stub: extract, then show the dish names as text. T2 replaces the body
// with the S6/S7 results screen (StageCSession, rank, badges, DisclaimerBlock). Props stay the same.
import { useEffect, useState } from "react";
import { extractMenu, ApiError, type ErrorKey } from "../lib/api";
import type { Page } from "../lib/pages";
import { disclaimerText } from "../../shared/ui/results-copy";
import { useI18n } from "../i18n";
import type { Menu } from "../../shared/schema";

export function ErrorState({ errorKey, onAction }: { errorKey: ErrorKey; onAction: () => void }) {
  const { t } = useI18n();
  const action = errorKey === "slow" ? t("err.slow.keep") : t(`err.${errorKey}.action` as "err.server.action");
  return (
    <div role="alert" className="error-state">
      <h2>{t(`err.${errorKey}.title`)}</h2>
      <p>{t(`err.${errorKey}.body`)}</p>
      <button type="button" className="primary" onClick={onAction}>{action}</button>
    </div>
  );
}

export function ResultsScreen({ pages, onBack }: { pages: Page[]; onBack: () => void }) {
  const { t, lang } = useI18n();
  const [menu, setMenu] = useState<Menu | null>(null);
  const [err, setErr] = useState<ErrorKey | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const ac = new AbortController();
    setErr(null);
    setSlow(false);
    extractMenu(pages.map((p) => p.image), lang, { signal: ac.signal, onStall: () => setSlow(true) })
      .then(setMenu)
      .catch((e: unknown) => {
        if (ac.signal.aborted) return;
        setErr(e instanceof ApiError ? e.key : "server");
      });
    return () => ac.abort();
  }, [pages, lang, attempt]);
  return (
    <main className="screen">
      <button type="button" className="link" onClick={onBack}>{t("common.back")}</button>
      {err ? (
        <ErrorState errorKey={err} onAction={err === "server" || err === "offline" ? () => setAttempt((a) => a + 1) : onBack} />
      ) : menu ? (
        <ul>{menu.sections.flatMap((s) => s.dishes).map((d) => <li key={d.id}>{d.name_original}</li>)}</ul>
      ) : (
        <p role="status">{t("stage.reading")}</p>
      )}
      {slow && !err && !menu && <p role="status">{t("err.slow.title")}</p>}
      <p>{disclaimerText(lang)}</p>
    </main>
  );
}

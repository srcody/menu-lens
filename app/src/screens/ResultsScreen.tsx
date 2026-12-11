// S6 (streaming, pre-freeze) -> S7 (complete, post-freeze) -> S8 dish detail -> S11 server card.
// All levels, groups and picks come from the shared stage C code (StageCSession, rank). This file only renders them.
import { useCallback, useId, useMemo, useState, type ReactNode } from "react";
import { rank, templateReason, type FrozenMenu, type Group } from "../../shared/stage-c";
import { localizeStageC } from "../../shared/ui/stage-c-copy";
import { DisclaimerBlock } from "../components/DisclaimerBlock";
import { DishRow } from "../components/DishRow";
import { ErrorState } from "../components/ErrorState";
import { LiveRegion } from "../components/LiveRegion";
import { ProfileSummary } from "../components/ProfileSummary";
import { ServerCard } from "../components/ServerCard";
import { useI18n } from "../i18n";
import type { Page } from "../lib/pages";
import { frozenRow, previewRow } from "../lib/row-model";
import { useResults } from "../lib/use-results";
import { useAppState } from "../state";
import { DishDetail } from "./DishDetail";

export { ErrorState };

const ASK_OPEN_MAX = 8;

function Disclosure({ title, sub, count, defaultOpen, children }: { title: string; sub: string; count: number; defaultOpen: boolean; children: ReactNode }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <section className="group" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`}>
        <button type="button" className="disclosure" aria-expanded={open} aria-controls={`${id}-body`} onClick={() => setOpen((o) => !o)}>
          {t("group.count", { title, n: count })}
        </button>
      </h2>
      <div id={`${id}-body`} hidden={!open}>
        <p>{sub}</p>
        {open && <ul className="dish-list">{children}</ul>}
      </div>
    </section>
  );
}

export function ResultsScreen({ pages, onBack, onOpenProfile }: { pages: Page[]; onBack: () => void; onOpenProfile?: () => void }) {
  const { state: app } = useAppState();
  const { t, lang } = useI18n();
  const profile = app.profile;
  const { state, retry, keepWaiting } = useResults(pages, lang);
  const [openId, setOpenId] = useState<string | null>(null);
  const [cardOpen, setCardOpen] = useState(false);
  const closeCard = useCallback(() => setCardOpen(false), []);
  const reasonId = useId();
  const reasonId2 = useId();

  const frozen: FrozenMenu | null = state.phase === "frozen" ? state.frozen : null;
  const hasProfile = profile.allergens.length > 0 || profile.diets.length > 0;
  const ranked = useMemo(() => (frozen && hasProfile ? rank(frozen, profile) : null), [frozen, hasProfile, profile]);
  const nAllergens = profile.allergens.length;

  if (state.phase === "error" || (frozen && frozen.banner.kind === "error_e6")) {
    const key = state.phase === "error" ? state.key : "server";
    return (
      <main className="screen">
        <button type="button" className="link" onClick={onBack}>{t("common.back")}</button>
        <ErrorState errorKey={key} onAction={key === "server" || key === "offline" ? retry : onBack} />
      </main>
    );
  }
  if (state.phase === "empty") {
    return (
      <main className="screen">
        <button type="button" className="link" onClick={onBack}>{t("common.back")}</button>
        <div role="alert" className="error-state">
          <h2>{t("results.empty")}</h2>
          <button type="button" className="primary" onClick={onBack}>{t("results.emptyAction")}</button>
        </div>
      </main>
    );
  }

  const card = cardOpen && (
    <ServerCard allergens={profile.allergens} menuLanguage={state.phase === "frozen" || state.phase === "enriching" ? state.menu.menu_language : null} onClose={closeCard} />
  );

  if (frozen && openId) {
    const fd = frozen.dishes.find((x) => x.dish.id === openId);
    if (fd) {
      return (
        <>
          <div {...(cardOpen ? ({ inert: "" } as object) : {})} aria-hidden={cardOpen || undefined}>
            <DishDetail fd={fd} profile={profile} onBack={() => setOpenId(null)} onCard={() => setCardOpen(true)} />
          </div>
          {card}
        </>
      );
    }
  }

  const cardButton = (label: string, rid: string) => (
    <button
      type="button"
      className="card-open"
      aria-disabled={frozen ? undefined : true}
      aria-describedby={frozen ? undefined : rid}
      onClick={() => { if (frozen) setCardOpen(true); }}
    >
      {label}
    </button>
  );
  const waitReason = (rid: string) => !frozen && <span id={rid} className="wait-reason">{t("freeze.wait.card")}</span>;

  // ---- progress text and the single throttled live message
  const total = state.phase === "enriching" ? state.total : 0;
  let stage = t("stage.reading");
  let live = stage;
  if (state.phase === "enriching") {
    stage = t("stage.checkingIngredients", { done: state.done, total: state.total });
    live = stage;
  } else if (frozen) {
    stage = t("freeze.done", { n: frozen.dishes.length });
    live = ranked ? `${stage} ${t("freeze.picks", { n: ranked.top_picks.length })}` : stage;
  }
  const slow = (state.phase === "reading" || state.phase === "enriching") && state.slow;

  // ---- rows
  const dishById = new Map<string, FrozenMenu["dishes"][number]>();
  frozen?.dishes.forEach((fd) => dishById.set(fd.dish.id, fd));
  const rowOf = (id: string) => frozenRow(dishById.get(id)!, profile, lang);
  const groupRows = (g: Group) => (ranked?.groups[g] ?? []).map((id) => <DishRow key={id} row={rowOf(id)} onOpen={setOpenId} />);

  let menuBody: ReactNode = null;
  if (frozen) {
    const sections: { id: string; name: string; ids: string[] }[] = [];
    for (const fd of frozen.dishes) {
      const last = sections[sections.length - 1];
      if (last && last.id === fd.section_id) last.ids.push(fd.dish.id);
      else sections.push({ id: fd.section_id, name: fd.section_name, ids: [fd.dish.id] });
    }
    menuBody = sections.map((s) => (
      <section key={s.id}>
        <h3>{s.name}</h3>
        <ul className="dish-list">{s.ids.map((id) => <DishRow key={id} row={rowOf(id)} level={4} onOpen={setOpenId} />)}</ul>
      </section>
    ));
  } else if (state.phase === "enriching") {
    const pv = new Map(state.preview.map((p) => [p.id, p]));
    menuBody = state.menu.sections.map((s) => (
      <section key={s.id}>
        <h3>{s.name_original}</h3>
        <ul className="dish-list">
          {s.dishes.map((d) => <DishRow key={d.id} row={previewRow(d, pv.get(d.id), state.texts.get(d.id), profile, lang)} level={4} />)}
        </ul>
      </section>
    ));
  }

  return (
    <>
      <div {...(cardOpen ? ({ inert: "" } as object) : {})} aria-hidden={cardOpen || undefined}>
        <main className="screen results">
          <button type="button" className="link" onClick={onBack}>{t("common.back")}</button>
          <h1>{t("results.title")}</h1>
          {onOpenProfile && <ProfileSummary onOpen={onOpenProfile} />}
          <DisclaimerBlock />
          <LiveRegion message={live} />

          {nAllergens > 0 && (
            <div className="allergy-banner" role="note">
              <p>{t("banner.allergy")}</p>
              {cardButton(t("banner.allergy.action"), reasonId)}
              {waitReason(reasonId)}
            </div>
          )}

          {frozen && frozen.banner.kind === "banner" && (
            <div className="failed-banner" role="status">
              <p>{localizeStageC(frozen.banner.text, lang)}</p>
              {frozen.banner.fryer_text && <p>{localizeStageC(frozen.banner.fryer_text, lang)}</p>}
            </div>
          )}

          <p className="stage-line">{stage}</p>
          {slow && (
            <div role="status" className="slow">
              <p>{t("err.slow.title")}</p>
              <p>{t("err.slow.body")}</p>
              <button type="button" onClick={keepWaiting}>{t("err.slow.keep")}</button>
              <button type="button" onClick={onBack}>{t("err.slow.cancel")}</button>
            </div>
          )}
          {state.phase === "reading" && !slow && <button type="button" onClick={onBack}>{t("common.cancel")}</button>}
          {state.phase === "enriching" && total > 0 && <p className="wait-picks">{t("freeze.wait.picks")}</p>}

          {frozen && !hasProfile && <p className="no-profile">{t("profile.noneSet")}</p>}

          {ranked && (
            <section className="picks" aria-labelledby="picks-h">
              <h2 id="picks-h">{t("picks.title")}</h2>
              <p>{t("picks.sub")}</p>
              {ranked.pick_state === "empty" && <p className="picks-empty">{ranked.empty_text && localizeStageC(ranked.empty_text, lang)}</p>}
              {ranked.pick_state === "short" && <p>{t("picks.few", { n: ranked.top_picks.length })}</p>}
              {ranked.top_picks.length > 0 && (
                <ol className="dish-list">
                  {ranked.top_picks.map((id) => (
                    <DishRow key={id} row={rowOf(id)} onOpen={setOpenId}
                      reason={templateReason({ id, matched_likes: ranked.by_id[id]?.matched_likes ?? [] })} />
                  ))}
                </ol>
              )}
            </section>
          )}
          {ranked && ranked.groups.ask_first.length > 0 && (
            <Disclosure title={t("group.ask.title")} sub={t("group.ask.sub")} count={ranked.groups.ask_first.length} defaultOpen={ranked.groups.ask_first.length <= ASK_OPEN_MAX}>
              {groupRows("ask_first")}
            </Disclosure>
          )}
          {ranked && ranked.groups.contains.length > 0 && (
            <Disclosure title={t("group.excluded.title")} sub={t("group.excluded.sub")} count={ranked.groups.contains.length} defaultOpen={false}>
              {groupRows("contains")}
            </Disclosure>
          )}

          {menuBody && (
            <section className="full-menu">
              <h2>{t("results.fullMenu")}</h2>
              {menuBody}
            </section>
          )}
          {nAllergens > 0 && <p className="unchecked">{t("profile.unchecked")}</p>}
        </main>
        {nAllergens > 0 && (
          <div className="actionbar">
            {cardButton(t(nAllergens === 1 ? "action.card.one" : "action.card.many", { n: nAllergens }), reasonId2)}
            {waitReason(reasonId2)}
          </div>
        )}
      </div>
      {card}
    </>
  );
}

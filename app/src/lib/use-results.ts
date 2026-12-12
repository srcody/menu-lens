// Drives S6 -> S7: extract (stage A), then stage B in batches of MAX_ENRICH_DISHES, fed into one StageCSession.
// Pre-freeze the screen reads `session.preview()`; when every batch has finished or failed the session freezes once.
// Levels never come from the wire directly: only from the session (C-1..C-8). A batch whose stream broke or whose meta is
// missing goes in as a failed batch (C-3), so its dishes end up in "Ask your server first".
import { useEffect, useRef, useState } from "react";
import { MAX_ENRICH_DISHES } from "../../netlify/functions/lib/request-limits";
import type { EnrichedDishWire, Menu } from "../../shared/schema";
import { ACTIVE_LEXICON, FALLBACK_EXPLANATION, StageCSession, filterC8, type BatchMeta, type FrozenMenu, type PreviewDish } from "../../shared/stage-c";
import { ApiError, enrichBatch, extractMenu, type ErrorKey } from "./api";
import type { Page } from "./pages";
import type { PreviewText } from "./row-model";

export type ResultsState =
  | { phase: "reading"; slow: boolean }
  | { phase: "error"; key: ErrorKey }
  | { phase: "empty" }
  | { phase: "enriching"; menu: Menu; preview: readonly PreviewDish[]; texts: ReadonlyMap<string, PreviewText>; done: number; total: number; slow: boolean }
  | { phase: "frozen"; menu: Menu; frozen: FrozenMenu };

// 5 at a time: with one dish per call (Netlify's 30 s function limit, 2026-12-12 logs) a 15-dish menu takes 3 rounds.
const CONCURRENCY = 5;

export const chunk = <T,>(xs: readonly T[], n: number): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < xs.length; i += n) out.push(xs.slice(i, i + n));
  return out;
};

export function useResults(pages: readonly Page[], lang: string): { state: ResultsState; retry: () => void; keepWaiting: () => void } {
  const [state, setState] = useState<ResultsState>({ phase: "reading", slow: false });
  const [attempt, setAttempt] = useState(0);
  const slowRef = useRef(false);

  useEffect(() => {
    const ac = new AbortController();
    slowRef.current = false;
    setState({ phase: "reading", slow: false });
    const onStall = () => {
      slowRef.current = true;
      setState((s) => (s.phase === "reading" || s.phase === "enriching" ? { ...s, slow: true } : s));
    };
    const opts = { signal: ac.signal, onStall };

    (async () => {
      let menu: Menu;
      try {
        menu = await extractMenu(pages.map((p) => p.image), lang, opts);
      } catch (e) {
        if (ac.signal.aborted) return;
        setState({ phase: "error", key: e instanceof ApiError ? e.key : "server" });
        return;
      }
      const dishes = menu.sections.flatMap((s) => s.dishes);
      if (dishes.length === 0) {
        setState({ phase: "empty" });
        return;
      }
      const session = new StageCSession(menu, { language: lang });
      const texts = new Map<string, PreviewText>();
      const batches = chunk(dishes.map((d) => d.id), MAX_ENRICH_DISHES);
      const show = () => {
        const preview = session.preview();
        setState({
          phase: "enriching", menu, preview, texts: new Map(texts),
          done: preview.filter((p) => p.state !== "pending").length, total: preview.length, slow: slowRef.current,
        });
      };
      show();

      const accepted = (id: string, w: EnrichedDishWire | undefined) => {
        // Text is shown only for dishes the session accepted (model allowlist, status ok), and only after C-8.
        if (!w || session.preview().find((p) => p.id === id)?.state !== "enriched") return;
        const orig = dishes.find((d) => d.id === id)?.name_original ?? "";
        texts.set(id, {
          name_translated: filterC8(w.name_translated, orig, ACTIVE_LEXICON, undefined, lang),
          explanation: filterC8(w.explanation, FALLBACK_EXPLANATION, ACTIVE_LEXICON, undefined, lang),
        });
      };

      let next = 0;
      const worker = async () => {
        while (next < batches.length && !ac.signal.aborted) {
          const ids = batches[next++] as string[];
          const got: EnrichedDishWire[] = [];
          try {
            const meta = await enrichBatch(menu, ids, lang, (d) => got.push(d), opts);
            if (ac.signal.aborted) return;
            session.addBatch({ ids, meta: meta as BatchMeta | null, body: { dishes: got } });
            for (const id of ids) accepted(id, got.find((g) => g.id === id));
          } catch (e) {
            if (ac.signal.aborted) return;
            const reason = e instanceof ApiError ? e.code : "stream_broken";
            session.addBatch({ ids, meta: { status: "failed", fail_reason: reason }, body: null });
          }
          show();
        }
      };
      await Promise.all(Array.from({ length: Math.min(CONCURRENCY, batches.length) }, worker));
      if (ac.signal.aborted) return;
      setState({ phase: "frozen", menu, frozen: session.freeze() });
    })().catch(() => {
      if (!ac.signal.aborted) setState({ phase: "error", key: "server" });
    });
    return () => ac.abort();
  }, [pages, lang, attempt]);

  return {
    state,
    retry: () => setAttempt((a) => a + 1),
    keepWaiting: () => {
      slowRef.current = false;
      setState((s) => (s.phase === "reading" || s.phase === "enriching" ? { ...s, slow: false } : s));
    },
  };
}

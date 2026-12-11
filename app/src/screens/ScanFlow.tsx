import { useRef, useState } from "react";
import { MAX_PAGES, ImagePrepError, prepareImage } from "../lib/image-prep";
import { movePage, previewSrc, type Page } from "../lib/pages";
import { useI18n } from "../i18n";
import { ProfileSummary } from "../components/ProfileSummary";

type FileError = "file" | null;

/**
 * S4 (home) + S5 (capture review). `onRead` receives the prepared pages; the results screen (T2) takes over.
 * Pages are held in component state only.
 */
export function ScanFlow({ onRead, onOpenProfile }: { onRead: (pages: Page[]) => void; onOpenProfile: () => void }) {
  const { t } = useI18n();
  const [pages, setPages] = useState<Page[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<FileError>(null);
  const nextId = useRef(1);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const retakeIndex = useRef<number | null>(null);

  async function addFiles(files: FileList | null) {
    const list = files ? Array.from(files) : [];
    const target = retakeIndex.current;
    retakeIndex.current = null;
    if (list.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      let next = [...pages];
      for (const f of list) {
        const image = await prepareImage(f);
        if (target !== null && next[target]) next[target] = { id: next[target]!.id, image };
        else if (next.length < MAX_PAGES) next.push({ id: nextId.current++, image });
        if (target !== null) break;
      }
      setPages(next);
    } catch (e) {
      if (e instanceof ImagePrepError) setError("file");
      else throw e;
    } finally {
      setBusy(false);
    }
  }

  const pick = (ref: React.RefObject<HTMLInputElement | null>, retake: number | null = null) => {
    retakeIndex.current = retake;
    if (ref.current) {
      ref.current.value = "";
      ref.current.click();
    }
  };
  const full = pages.length >= MAX_PAGES;

  return (
    <main className="screen">
      <ProfileSummary onOpen={onOpenProfile} />
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden data-testid="camera-input" onChange={(e) => void addFiles(e.target.files)} />
      <input ref={galleryRef} type="file" accept="image/*" multiple hidden data-testid="gallery-input" onChange={(e) => void addFiles(e.target.files)} />

      {pages.length === 0 ? (
        <>
          <h1>{t("scan.title")}</h1>
          <h2>{t("scan.tips.title")}</h2>
          <ul>
            <li>{t("scan.tip.flat")}</li>
            <li>{t("scan.tip.sharp")}</li>
            <li>{t("scan.tip.light")}</li>
            <li>{t("scan.tip.pages")}</li>
          </ul>
        </>
      ) : (
        <>
          <h1>{t("capture.title", { n: pages.length, max: MAX_PAGES })}</h1>
          <ol className="thumbs">
            {pages.map((p, i) => (
              <li key={p.id}>
                <img src={previewSrc(p.image)} alt={t("capture.thumbAlt", { n: i + 1, total: pages.length })} />
                <button type="button" disabled={busy} onClick={() => pick(cameraRef, i)}>{t("capture.retake", { n: i + 1 })}</button>
                <button type="button" onClick={() => setPages((ps) => ps.filter((x) => x.id !== p.id))}>{t("capture.remove", { n: i + 1 })}</button>
                <button type="button" disabled={i === 0} onClick={() => setPages((ps) => movePage(ps, i, -1))}>{t("capture.moveUp", { n: i + 1 })}</button>
                <button type="button" disabled={i === pages.length - 1} onClick={() => setPages((ps) => movePage(ps, i, 1))}>{t("capture.moveDown", { n: i + 1 })}</button>
              </li>
            ))}
          </ol>
        </>
      )}

      {busy && <p role="status">{t("capture.preparing")}</p>}
      {error && (
        <div role="alert">
          <h2>{t("err.file.title")}</h2>
          <p>{t("err.file.body")}</p>
        </div>
      )}
      {full && <p>{t("capture.max")}</p>}

      <div className="actions">
        <button type="button" disabled={busy || full} onClick={() => pick(galleryRef)}>{t("scan.choosePhoto")}</button>
        <button type="button" className={pages.length === 0 ? "primary" : ""} disabled={busy || full} onClick={() => pick(cameraRef)}>
          {pages.length === 0 ? t("scan.takePhoto") : t("capture.add")}
        </button>
        {pages.length > 0 && (
          <>
            <p>{t("capture.privacy")}</p>
            <button type="button" className="primary" disabled={busy} onClick={() => onRead(pages)}>{t("capture.read")}</button>
          </>
        )}
      </div>
    </main>
  );
}

import dynamic from "next/dynamic";
import { useCallback, useRef, useState } from "react";
import { PreviewBoundary } from "../studio/Studio";
import StoryForm from "./StoryForm";
import type { SaveDetails, Exhibit, Pose } from "./store";
import styles from "./ObjectBook.module.css";

const Viewer = dynamic(() => import("../studio/Viewer"), {ssr: false});
type Capture = (canvas: HTMLCanvasElement) => void;

function collectedDate(value?: string) {
  if (!value) return null;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  return new Intl.DateTimeFormat("en", {
    dateStyle: "long",
    timeZone: /^\d{4}-\d{2}-\d{2}$/.test(value) ? "UTC" : undefined,
  }).format(date);
}

export type PageCapture = () => string;

export function BookPage({item, index, current, urls, pose, saving, saveDetails, manage, captures, side}: {
  item?: Exhibit;
  index: number;
  current: boolean;
  urls: Record<string, string>;
  pose?: Pose;
  saving: boolean;
  saveDetails: SaveDetails;
  manage: (id: string) => void;
  captures: Map<string, PageCapture>;
  side: "left" | "right";
}) {
  const editor = useRef<HTMLDialogElement>(null);
  const [failed, setFailed] = useState(false);
  const surface = useRef<HTMLCanvasElement>(null);
  const id = item?.id;
  const registerCapture = useCallback((capture: Capture | null) => {
    if (!id) return;
    if (!capture) { captures.delete(id); return; }
    captures.set(id, () => {
      const canvas = surface.current;
      if (!canvas) return "";
      capture(canvas);
      return canvas.toDataURL("image/png");
    });
  }, [captures, id]);

  if (!item) return <div className={styles.leaf} data-book-page={side} aria-hidden="true"/>;
  const added = collectedDate(item.collectedAt);
  const photo = item.photo && urls[item.id + "-photo"];
  return <article className={styles.leaf} data-book-page={side} data-selected={current ? "true" : undefined}
    aria-label={current ? `${item.name}, selected object` : item.name}>
    <div className={styles.pageTop}><span>{current ? "Selected object" : "Collection record"}</span>
      <button type="button" className={styles.edit} disabled={saving} aria-label={`Edit details for ${item.name}`}
        onClick={() => {
          setFailed(false);
          editor.current?.showModal();
          editor.current?.querySelector("input")?.focus();
        }}>Edit details</button>
      <span>{String(index + 1).padStart(2, "0")}</span></div>
    <div className={styles.pageHeader}>
      <figure className={styles.plate}>
        <div className={styles.viewer} data-model-viewer role="group" aria-label={`3D view of ${item.name}`}>
          {urls[item.id] && <PreviewBoundary key={item.id}>
            <Viewer url={urls[item.id]} pose={pose} presentation="folio" registerCapture={registerCapture}/>
          </PreviewBoundary>}
          <canvas ref={surface} hidden/>
        </div>
        <figcaption>Drag to rotate</figcaption>
      </figure>
      <div className={styles.identity}>
        <h2>{item.name}</h2>
        {(added || item.date || item.location || item.tags || photo) && <dl className={styles.metadata}>
          {item.date && <div><dt>Acquired</dt><dd>{item.date}</dd></div>}
          {item.location && <div><dt>Place</dt><dd>{item.location}</dd></div>}
          {item.tags && <div><dt>Tags</dt><dd>{item.tags}</dd></div>}
          {added && <div><dt>Added to collection</dt><dd><time dateTime={item.collectedAt}>{added}</time></dd></div>}
          {photo && <div><dt>Reference</dt><dd><a href={photo} target="_blank" rel="noreferrer">Original photo ↗</a></dd></div>}
        </dl>}
      </div>
    </div>
    {item.story && <div className={styles.memory}><h3>Story</h3><p>{item.story}</p></div>}
    {item.gratitude && <div className={styles.memory}><h3>Gratitude</h3><blockquote>{item.gratitude}</blockquote></div>}
    <button className={styles.manage} onClick={() => manage(item.id)} disabled={saving}>Manage object ↗</button>
    <dialog ref={editor} className={styles.editor} aria-label={`Edit ${item.name}`}
      onKeyDown={e => e.stopPropagation()}
      onCancel={e => {e.stopPropagation(); if (saving) e.preventDefault();}}
      onClose={e => e.currentTarget.querySelector("form")?.reset()}>
      {failed && <p role="alert">Could not save. Check browser storage and try again.</p>}
      <StoryForm item={item} saving={saving} cancel={() => editor.current?.close()}
        onSave={async details => {
          setFailed(false);
          if (await saveDetails(item.id, details)) editor.current?.close();
          else setFailed(true);
        }}/>
    </dialog>
  </article>;
}

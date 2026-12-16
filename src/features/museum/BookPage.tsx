import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { PreviewBoundary } from "../studio/Studio";
import StoryForm from "./StoryForm";
import type { SaveDetails, Exhibit, Pose } from "./store";
import styles from "./ObjectBook.module.css";

const Viewer = dynamic(() => import("../studio/Viewer"), {ssr: false});

function collectedDate(value?: string) {
  if (!value) return null;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  return new Intl.DateTimeFormat("en", {
    dateStyle: "long",
    timeZone: /^\d{4}-\d{2}-\d{2}$/.test(value) ? "UTC" : undefined,
  }).format(date);
}

export function BookPage({item, current, urls, pose, saving, saveDetails, manage, side}: {
  item?: Exhibit;
  current: boolean;
  urls: Record<string, string>;
  pose?: Pose;
  saving: boolean;
  saveDetails: SaveDetails;
  manage: (id: string) => void;
  side: "left" | "right";
}) {
  const editor = useRef<HTMLDialogElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const [failed, setFailed] = useState(false);
  if (!item) return <div className={styles.leaf} data-book-page={side} aria-hidden="true"/>;
  const added = collectedDate(item.collectedAt);
  const photo = item.photo && urls[item.id + "-photo"];
  return <article className={styles.leaf} data-book-page={side} data-selected={current ? "true" : undefined}
    aria-label={current ? `${item.name}, selected object` : item.name}>
    <div className={styles.pageHeader}>
      <figure className={styles.plate}>
        <div className={styles.viewer} data-model-viewer role="group" aria-label={`3D view of ${item.name}`}>
          {urls[item.id] && <PreviewBoundary key={item.id}>
            <Viewer url={urls[item.id]} pose={pose} presentation="folio"/>
          </PreviewBoundary>}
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
    <div className={styles.memory}>
      <h3>Story</h3>
      <p className={item.story ? undefined : styles.empty}>{item.story || "—"}</p>
    </div>
    <div className={styles.gratitude}>
      <h3>Gratitude</h3>
      <blockquote className={item.gratitude ? undefined : styles.empty}>{item.gratitude || "—"}</blockquote>
    </div>
    <footer className={styles.pageFooter}>
      <button ref={editButton} type="button" className={styles.edit} disabled={saving} aria-label={`Edit details for ${item.name}`}
        onClick={() => {
          setFailed(false);
          editor.current?.showModal();
          editor.current?.querySelector("input")?.focus();
        }}>Edit details</button>
      <button className={styles.manage} onClick={() => manage(item.id)} disabled={saving}>Manage object ↗</button>
    </footer>
    <dialog ref={editor} className={styles.editor} aria-label={`Edit ${item.name}`}
      onKeyDown={e => e.stopPropagation()}
      onCancel={e => {e.stopPropagation(); if (saving) e.preventDefault();}}
      onClose={event => {
        event.currentTarget.querySelector("form")?.reset();
        requestAnimationFrame(() => editButton.current?.focus({preventScroll: true}));
      }}>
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

import dynamic from "next/dynamic";
import Image from "next/image";
import { useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { PreviewBoundary } from "../studio/Studio";
import { readObjectTags, tagKey } from "./objectTags";
import { readPaperStyle } from "./paperStyle";
import StoryForm from "./StoryForm";
import type { Exhibit, Pose, SaveDetails } from "./store";
import styles from "./ObjectArchive.module.css";

const Viewer = dynamic(() => import("../studio/Viewer"), {ssr: false});

const illustratedModels = new Map([
  ["/exhibits/letter-b.glb", "#eee3cc"],
  ["/exhibits/plush-money-plant.glb", "#e4e4cc"],
  ["/exhibits/dinosaur.glb", "#ecddc8"],
  ["/exhibits/plush.glb", "#e7e1d4"],
  ["/exhibits/train.glb", "#e0e3d9"],
  ["/exhibits/cupcake.glb", "#eddfd6"],
]);

type Props = {
  title: string;
  items: Exhibit[];
  current: Exhibit;
  urls: Record<string, string>;
  pose?: Pose;
  saving: boolean;
  close: () => void;
  select: (id: string) => void;
  saveOrder: (order: string[]) => Promise<boolean>;
  saveDetails: SaveDetails;
  manage: (id: string) => void;
};

function plateFor(item: Exhibit, urls: Props["urls"]): {src: string; color?: string} | undefined {
  const photo = urls[item.id + "-photo"];
  if (photo) return {src: photo};
  if (typeof item.model !== "string") return;
  const color = illustratedModels.get(item.model);
  if (color) return {src: item.model.replace("/exhibits/", "/exhibit-plates/").replace(".glb", ".png"), color};
}

function addedDate(value?: string) {
  if (!value) return;
  const date = new Date(value);
  if (Number.isFinite(date.getTime())) return new Intl.DateTimeFormat("en", {dateStyle: "medium"}).format(date);
}

type IndexDrag = {
  pointer: number;
  from: number;
  to: number;
  y: number;
  initialScroll: number;
  centers: number[];
  height: number;
  row: HTMLLIElement;
};

export function ObjectArchive({title, items, current, urls, pose, saving, close, select, saveOrder, saveDetails, manage}: Props) {
  const [paperStyle] = useState(readPaperStyle);
  const [orderError, setOrderError] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [tagFilter, setTagFilter] = useState("");
  const [drop, setDrop] = useState<{from: number; to: number; height: number}>();
  const dialog = useRef<HTMLDialogElement>(null);
  const editor = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const editorButton = useRef<HTMLButtonElement>(null);
  const rail = useRef<HTMLUListElement>(null);
  const indexList = useRef<HTMLOListElement>(null);
  const drag = useRef<IndexDrag | null>(null);
  const tags = readObjectTags(items.map(item => item.tags).join(","))
    .sort((left, right) => left.localeCompare(right));
  const visibleItems = tagFilter ? items.filter(item => readObjectTags(item.tags).some(tag => tagKey(tag) === tagFilter)) : items;
  const selected = visibleItems.findIndex(item => item.id === current.id);
  const previous = visibleItems[selected - 1];
  const next = visibleItems[selected + 1];

  function filterBy(tag?: string) {
    const key = tag ? tagKey(tag) : "";
    const filter = tagFilter === key ? "" : key;
    const matching = filter ? items.filter(item => readObjectTags(item.tags).some(value => tagKey(value) === filter)) : items;
    if (matching.length && !matching.some(item => item.id === current.id)) select(matching[0].id);
    setTagFilter(filter);
  }

  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    heading.current?.focus({preventScroll: true});
    return () => element?.close();
  }, []);

  useLayoutEffect(() => {
    const track = rail.current;
    const card = track?.querySelector('[data-selected="true"]');
    if (!track || !card) return;
    const bounds = track.getBoundingClientRect();
    const position = card.getBoundingClientRect();
    if (position.left < bounds.left || position.right > bounds.right) {
      track.scrollLeft += position.left - bounds.left - 12;
    }
    const focused = document.activeElement;
    if (!dialog.current?.contains(focused) || (focused instanceof HTMLButtonElement && focused.disabled)) {
      heading.current?.focus({preventScroll: true});
    }
  }, [selected, tagFilter]);

  async function move(from: number, to: number) {
    if (saving || from === to || to < 0 || to >= visibleItems.length) return;
    const subset = visibleItems.map(item => item.id);
    const reordered = [...subset];
    const [objectId] = reordered.splice(from, 1);
    reordered.splice(to, 0, objectId);

    // A filtered reorder keeps the slots occupied by other objects in place.
    const included = new Set(subset);
    let index = 0;
    const order = items.map(item => included.has(item.id) ? reordered[index++] : item.id);
    setOrderError(!(await saveOrder(order)));
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>, from: number) {
    const list = indexList.current;
    const row = event.currentTarget.closest<HTMLLIElement>("[data-index-row]");
    if (!list || !row || saving || drag.current || drop || !event.isPrimary || event.button !== 0) return;
    const bounds = row.getBoundingClientRect();
    drag.current = {
      pointer: event.pointerId, from, to: -1, y: event.clientY,
      initialScroll: list.scrollTop, height: bounds.height, row,
      centers: Array.from(list.children, element => {
        const {top, height} = element.getBoundingClientRect();
        return top + height / 2;
      }),
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function trackDrag(event: PointerEvent<HTMLButtonElement>) {
    const active = drag.current;
    const list = indexList.current;
    if (!active || !list || active.pointer !== event.pointerId) return;
    const distance = event.clientY - active.y;
    if (active.to < 0 && Math.abs(distance) < 4) return;

    const bounds = list.getBoundingClientRect();
    if (event.clientY < bounds.top + 22) list.scrollTop -= 7;
    if (event.clientY > bounds.bottom - 22) list.scrollTop += 7;
    const offset = distance + list.scrollTop - active.initialScroll;
    active.row.style.setProperty("--drag-offset", `${offset}px`);
    const center = active.centers[active.from] + offset;
    const to = active.centers.findIndex((rowCenter, i, centers) =>
      i === centers.length - 1 || center < (rowCenter + centers[i + 1]) / 2);
    if (active.to === to) return;
    active.to = to;
    setDrop({from: active.from, to, height: active.height});
  }

  function cancelDrag() {
    drag.current?.row.style.removeProperty("--drag-offset");
    drag.current = null;
    setDrop(undefined);
  }

  async function finishDrag(event: PointerEvent<HTMLButtonElement>, commit: boolean) {
    const active = drag.current;
    if (!active || active.pointer !== event.pointerId) return;
    const bounds = indexList.current?.getBoundingClientRect();
    if (!commit || !bounds || event.clientY < bounds.top - 14 || event.clientY > bounds.bottom + 14 ||
      event.clientX < bounds.left - 20 || event.clientX > bounds.right + 20) {
      cancelDrag();
      return;
    }
    const destination = indexList.current?.children[active.to];
    let landing: Animation | undefined;
    if (destination instanceof HTMLElement && active.from !== active.to &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const after = active.from < active.to ? destination.offsetHeight - active.height : 0;
      const offset = destination.offsetTop - active.row.offsetTop + after;
      landing = active.row.animate(
        [{transform: getComputedStyle(active.row).transform}, {transform: `translateY(${offset}px)`}],
        {duration: 145, easing: "ease-out", fill: "forwards"},
      );
    }
    drag.current = null;
    try {
      if (landing) await landing.finished;
      await move(active.from, active.to);
    } finally {
      landing?.cancel();
      active.row.style.removeProperty("--drag-offset");
      setDrop(undefined);
    }
  }

  function openFromIndex(id: string) {
    select(id);
    rail.current?.scrollIntoView({block: "nearest", inline: "nearest"});
  }

  return <dialog className={`${styles.archive} museum-paper-surface`} data-paper={paperStyle}
    ref={dialog} aria-label={`${title} object archive`}
    onKeyDown={event => {
      if (event.altKey || event.metaKey || event.ctrlKey ||
        (event.target instanceof Element && event.target.closest("[data-model-viewer], input, textarea, select, [contenteditable]"))) return;
      const destination = event.key === "ArrowLeft" ? previous : event.key === "ArrowRight" ? next : undefined;
      if (destination) {event.preventDefault(); select(destination.id);}
    }}
    onCancel={event => {
      event.preventDefault();
      if (drag.current) cancelDrag();
      else close();
    }}>
    <div className={styles.workspace}>
      <header className={styles.toolbar}>
        <button onClick={close}><span aria-hidden="true">←</span> Shelf view</button>
        <span className={styles.room}>{title}</span>
      </header>

      <div className={styles.layout}>
        <section className={styles.stack} aria-labelledby="archive-title">
          <div className={styles.intro}>
            <h1 id="archive-title" ref={heading} tabIndex={-1}>Object Archive</h1>
            <span aria-live="polite">{visibleItems.length} {visibleItems.length === 1 ? "object" : "objects"}</span>
          </div>

          <ul className={styles.rail} ref={rail} aria-label="Objects">
            {visibleItems.map(item => {
              const active = item.id === current.id;
              const plate = plateFor(item, urls);
              const added = addedDate(item.collectedAt);
              const photo = urls[item.id + "-photo"];
              return <li key={item.id} data-selected={active}>
                <article className={styles.card} aria-label={item.name}>
                  <div className={styles.cardScroll}>
                    <div className={styles.plate} style={{backgroundColor: plate?.color}}>
                      {active && urls[item.id] ? <div className={styles.viewer} data-model-viewer role="group"
                        aria-label={`3D view of ${item.name}`}>
                        <PreviewBoundary key={item.id}>
                          <Viewer url={urls[item.id]} pose={pose} presentation="folio"/>
                        </PreviewBoundary>
                      </div> : plate ? <Image src={plate.src} alt="" fill unoptimized sizes="410px"/> : <span>3D model</span>}
                      {active && urls[item.id] && <span className={styles.rotate}>Drag to rotate</span>}
                    </div>
                    <h2><button className={styles.cardTitle} aria-current={active ? "true" : undefined}
                      aria-label={`Open ${item.name}`} onClick={() => select(item.id)}>{item.name}</button></h2>
                    {(item.date || item.location || item.tags || added || photo) && <dl className={styles.details}>
                      {item.date && <div><dt>Acquired</dt><dd>{item.date}</dd></div>}
                      {item.location && <div><dt>Place</dt><dd>{item.location}</dd></div>}
                      {item.tags && <div><dt>Tags</dt><dd>{item.tags}</dd></div>}
                      {added && <div><dt>Collected</dt><dd><time dateTime={item.collectedAt}>{added}</time></dd></div>}
                      {photo && active && <div><dt>Reference</dt><dd><a href={photo} target="_blank" rel="noreferrer">Original photo ↗</a></dd></div>}
                    </dl>}
                    <div className={styles.memories}>
                      {(item.story || active) && <section><h3>Story</h3><p>{item.story || "—"}</p></section>}
                      {(item.gratitude || active) && <section><h3>Gratitude</h3><blockquote>{item.gratitude || "—"}</blockquote></section>}
                    </div>
                  </div>
                  {active && <div className={styles.actions}>
                    <button ref={editorButton} disabled={saving} onClick={() => {
                      setSaveError(false);
                      editor.current?.showModal();
                      editor.current?.querySelector("input")?.focus();
                    }}>Edit details</button>
                    <button disabled={saving} onClick={() => manage(item.id)}>Manage object ↗</button>
                  </div>}
                </article>
              </li>;
            })}
          </ul>

          <nav className={styles.browse} aria-label="Browse objects">
            <button disabled={!previous} aria-keyshortcuts="ArrowLeft" onClick={() => previous && select(previous.id)}>← Previous</button>
            <span className={styles.position} aria-live="polite">
              {selected + 1} / {visibleItems.length}<span className="sr-only"> · {current.name}</span>
            </span>
            <button disabled={!next} aria-keyshortcuts="ArrowRight" onClick={() => next && select(next.id)}>Next →</button>
          </nav>
        </section>

        <aside className={styles.index} aria-labelledby="archive-index-title">
          <h2 id="archive-index-title">Object index</h2>
          <ol ref={indexList} data-reordering={drop ? "true" : undefined}
            style={drop ? {"--lift-height": `${drop.height}px`} as CSSProperties : undefined}>
            {visibleItems.map((item, i) => <li key={item.id} data-index-row={i}
              data-active={item.id === current.id}
              data-lifted={drop?.from === i ? "true" : undefined}
              data-shift={drop && (i > drop.from && i <= drop.to ? "up" :
                i < drop.from && i >= drop.to ? "down" : undefined)}>
              <button className={styles.grip} aria-label={`Reorder ${item.name}`}
                title="Drag to reorder or press the up or down arrow key" disabled={saving || visibleItems.length < 2}
                onPointerDown={event => startDrag(event, i)} onPointerMove={trackDrag}
                onPointerUp={event => void finishDrag(event, true)} onPointerCancel={event => void finishDrag(event, false)}
                onLostPointerCapture={event => void finishDrag(event, false)}
                onKeyDown={event => {
                  if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
                  event.preventDefault();
                  if (drop) return;
                  void move(i, i + (event.key === "ArrowUp" ? -1 : 1));
                }}><span aria-hidden="true">⠿</span></button>
              <button className={styles.jump} aria-current={item.id === current.id ? "true" : undefined}
                onClick={() => openFromIndex(item.id)}>{item.name}</button>
            </li>)}
          </ol>
          {orderError && <p className={styles.orderError} role="alert">Could not save the order. Try again.</p>}
          {!!tags.length && <div className={styles.tags}>
            <h3>Tags</h3>
            <ul>
              <li><button type="button" aria-pressed={!tagFilter} disabled={!!drop} onClick={() => filterBy()}>All</button></li>
              {tags.map(tag => <li key={tagKey(tag)}><button type="button" aria-pressed={tagFilter === tagKey(tag)}
                disabled={!!drop} onClick={() => filterBy(tag)}>{tag}</button></li>)}
            </ul>
          </div>}
        </aside>
      </div>

      <dialog ref={editor} className={styles.editor} aria-label={`Edit ${current.name}`}
        onKeyDown={event => event.stopPropagation()}
        onCancel={event => {event.stopPropagation(); if (saving) event.preventDefault();}}
        onClose={event => {
          event.currentTarget.querySelector("form")?.reset();
          requestAnimationFrame(() => editorButton.current?.focus({preventScroll: true}));
        }}>
        {saveError && <p role="alert">Could not save. Check browser storage and try again.</p>}
        <StoryForm key={current.id} item={current} saving={saving} cancel={() => editor.current?.close()}
          onSave={async details => {
            if (await saveDetails(current.id, details)) {
              if (tagFilter && !readObjectTags(details.tags).some(tag => tagKey(tag) === tagFilter)) setTagFilter("");
              editor.current?.close();
            } else setSaveError(true);
          }}/>
      </dialog>
    </div>
  </dialog>;
}

import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { BookPage } from "./BookPage";
import type { SaveDetails, Exhibit, Pose } from "./store";
import { readPaperStyle } from "./paperStyle";
import styles from "./ObjectBook.module.css";

export function orderedExhibits(items: Exhibit[], order: string[] | undefined) {
  const remaining = new Map(items.map(item => [item.id, item]));
  const ordered: Exhibit[] = [];
  for (const id of order ?? []) {
    const item = remaining.get(id);
    if (item) {
      ordered.push(item);
      remaining.delete(id);
    }
  }
  return [...ordered, ...remaining.values()];
}

type Props = {
  title: string;
  items: Exhibit[];
  current: Exhibit;
  urls: Record<string, string>;
  poseFor: (id: string) => Pose | undefined;
  saving: boolean;
  close: () => void;
  select: (id: string) => void;
  onPageTurn: () => void;
  saveOrder: (order: string[]) => Promise<boolean>;
  saveDetails: SaveDetails;
  manage: (id: string) => void;
};

type Drag = {pointer: number; x: number; side: "left" | "right"; distance: number};

export function ObjectBook({title, items, current, urls, poseFor, saving, close, select, onPageTurn, saveOrder, saveDetails, manage}: Props) {
  const [paperStyle] = useState(readPaperStyle);
  const dialog = useRef<HTMLDialogElement>(null);
  const contentsToggle = useRef<HTMLButtonElement>(null);
  const roomHeading = useRef<HTMLParagraphElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const gesture = useRef<Drag | null>(null);
  const [contents, setContents] = useState(false);
  const [orderError, setOrderError] = useState(false);
  const index = items.findIndex(item => item.id === current.id);
  const start = Math.floor(index / 2) * 2;
  const previous = items[start - 2];
  const next = items[start + 2];
  const spreadCount = Math.ceil(items.length / 2);

  useLayoutEffect(() => {
    const element = dialog.current;
    if (element && !element.open) {
      element.showModal();
      roomHeading.current?.focus({preventScroll: true});
    }
    return () => {
      if (element?.open) element.close();
    };
  }, []);

  useLayoutEffect(() => {
    const focused = document.activeElement;
    if (!dialog.current?.contains(focused) ||
        (focused instanceof HTMLButtonElement && focused.disabled)) {
      roomHeading.current?.focus({preventScroll: true});
    }
  }, [current.id]);

  function requestTurn(id: string) {
    const position = items.findIndex(item => item.id === id);
    if (position < 0 || id === current.id) return;
    select(id);
    if (Math.floor(position / 2) * 2 !== start) onPageTurn();
  }

  function dragDistance(drag: Drag, x: number) {
    return Math.max(0, (x - drag.x) * (drag.side === "right" ? -1 : 1));
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>, side: Drag["side"]) {
    if (!event.isPrimary || event.button !== 0 || gesture.current || !stage.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = {
      pointer: event.pointerId, x: event.clientX, side,
      distance: Math.min(120, stage.current.clientWidth * .14),
    };
    stage.current.dataset.dragSide = side;
  }

  function trackDrag(event: PointerEvent<HTMLButtonElement>) {
    const drag = gesture.current;
    if (!drag || drag.pointer !== event.pointerId) return;
    const progress = Math.min(1, dragDistance(drag, event.clientX) / drag.distance);
    stage.current?.style.setProperty("--grip", String(progress));
  }

  function endDrag(event: PointerEvent<HTMLButtonElement>, id?: string) {
    const drag = gesture.current;
    if (!drag || drag.pointer !== event.pointerId) return;
    gesture.current = null;
    if (stage.current) {
      delete stage.current.dataset.dragSide;
      stage.current.style.removeProperty("--grip");
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (id && dragDistance(drag, event.clientX) >= drag.distance) requestTurn(id);
  }

  async function move(from: number, to: number) {
    if (saving || to < 0 || to >= items.length) return;
    const ids = items.map(item => item.id);
    [ids[from], ids[to]] = [ids[to], ids[from]];
    setOrderError(!(await saveOrder(ids)));
  }

  function edge(side: "left" | "right", destination?: Exhibit) {
    if (!destination) return null;
    return <button type="button" className={styles.edge} data-turn-edge={side}
      aria-label={side === "left" ? "Drag left page to turn back" : "Drag right page to turn forward"}
      onPointerDown={event => startDrag(event, side)}
      onPointerMove={trackDrag}
      onPointerUp={event => endDrag(event, destination.id)}
      onPointerCancel={event => endDrag(event)}
      onLostPointerCapture={event => endDrag(event)}
      onClick={event => {if (event.detail === 0) requestTurn(destination.id);}}/>;
  }

  return <dialog className={`${styles.desk} museum-paper-surface`} data-paper={paperStyle} ref={dialog} aria-label={`${title} collection book`}
    onKeyDown={event => {
      if (contents || event.altKey || event.ctrlKey || event.metaKey ||
        (event.target instanceof Element && event.target.closest("[data-model-viewer], input, textarea, select, [contenteditable]"))) return;
      const destination = event.key === "ArrowLeft" ? previous : event.key === "ArrowRight" ? next : undefined;
      if (!destination) return;
      event.preventDefault();
      requestTurn(destination.id);
    }}
    onCancel={event => {
      event.preventDefault();
      if (contents) {setContents(false); contentsToggle.current?.focus();}
      else close();
    }}>
    <div className={styles.workspace}>
      <header className={styles.header}>
        <button className={styles.close} onClick={close}><span aria-hidden="true">←</span> Shelf view</button>
        <p ref={roomHeading} tabIndex={-1} className={styles.room}>{title}</p>
        <button ref={contentsToggle} className={styles.contentsToggle} aria-expanded={contents}
          aria-controls={contents ? "book-contents" : undefined}
          onClick={() => {setContents(!contents); setOrderError(false);}}>Contents</button>
      </header>

      {contents && <section className={styles.contents} id="book-contents" aria-label="Collection order">
        <h2>Collection order</h2>
        <ol>
          {items.map((item, i) => <li key={item.id}>
            <button className={styles.jump} aria-current={item.id === current.id ? "page" : undefined}
              onClick={() => requestTurn(item.id)}>{item.name}</button>
            <button className={styles.move} aria-label={`Move ${item.name} up`} disabled={saving || i === 0}
              onClick={() => void move(i, i - 1)}>↑</button>
            <button className={styles.move} aria-label={`Move ${item.name} down`} disabled={saving || i === items.length - 1}
              onClick={() => void move(i, i + 1)}>↓</button>
          </li>)}
        </ol>
        {orderError && <p role="alert">Could not save the order. Try again.</p>}
      </section>}

      <div className={styles.binding}>
        <div className={styles.stage} ref={stage} data-book-frame>
          <div className={styles.spread} key={start} data-active-spread>
            {(["left", "right"] as const).map((side, offset) => {
              const item = items[start + offset];
              return <div className={styles.pageSlot} key={side}>
                <BookPage item={item} side={side} current={item?.id === current.id} urls={urls}
                  pose={item ? poseFor(item.id) : undefined} saving={saving} saveDetails={saveDetails} manage={manage}/>
              </div>;
            })}
          </div>
          <div className={styles.spine} data-book-spine aria-hidden="true"/>
          <div className={styles.dragShade} aria-hidden="true"/>
        </div>

        {edge("left", previous)}
        {edge("right", next)}

        <nav className={styles.tabs} aria-label="Object index">
          {items.map((item, i) => <button key={item.id} className={styles.tab}
            aria-label={`Open ${item.name}`} aria-current={item.id === current.id ? "page" : undefined}
            title={item.name} onClick={() => requestTurn(item.id)}>{String(i + 1).padStart(2, "0")}</button>)}
        </nav>
      </div>

      <nav className={styles.pagination} aria-label="Browse the collection">
        <button disabled={!previous} aria-keyshortcuts="ArrowLeft" onClick={() => previous && requestTurn(previous.id)}><span aria-hidden="true">‹</span> Previous spread</button>
        <span className={styles.count} aria-live="polite" aria-label="Spread">{start / 2 + 1} / {spreadCount}
          <span className="sr-only"> · {current.name}</span></span>
        <button disabled={!next} aria-keyshortcuts="ArrowRight" onClick={() => next && requestTurn(next.id)}>Next spread <span aria-hidden="true">›</span></button>
      </nav>
    </div>
  </dialog>;
}

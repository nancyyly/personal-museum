import { useCallback, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { BookPage, type PageCapture } from "./BookPage";
import { PaperCurl, type CurlPainter, type TurnDirection } from "./PaperCurl";
import type { SaveDetails, Exhibit, Pose } from "./store";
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

type Turn = {
  direction: TurnDirection;
  start: number;
  destination: number;
  id: string;
  poster: string;
  corner: number;
};
type Drag = {pointer: number; x: number; travel: number; direction: TurnDirection};

export function ObjectBook({title, items, current, urls, poseFor, saving, close, select, onPageTurn, saveOrder, saveDetails, manage}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const contentsToggle = useRef<HTMLButtonElement>(null);
  const roomHeading = useRef<HTMLParagraphElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const gesture = useRef<Drag | null>(null);
  const pending = useRef<Turn | null>(null);
  const animation = useRef(0);
  const progress = useRef(0);
  const painter = useRef<CurlPainter | null>(null);
  const [captures] = useState(() => new Map<string, PageCapture>());
  const [turn, setTurn] = useState<Turn>();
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
      cancelAnimationFrame(animation.current);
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

  const captureBack = useCallback(() => {
    if (!turn) return "";
    const index = turn.destination + (turn.direction === "backward" ? 1 : 0);
    const item = items[index];
    return item ? captures.get(item.id)?.() ?? "" : "";
  }, [captures, items, turn]);

  const registerPainter = useCallback((paint: CurlPainter | null) => {painter.current = paint;}, []);

  function finish(commit: boolean) {
    const active = pending.current;
    if (!active) return;
    pending.current = null;
    setTurn(undefined);
    if (commit) {
      select(active.id);
      onPageTurn();
    }
  }

  function animate(to: number, commit: boolean) {
    const from = progress.current;
    let startTime: number | undefined;
    const duration = commit ? 240 + 280 * (1 - from) : 190 + from * 180;
    const tick = (time: number) => {
      startTime ??= time;
      const t = Math.min(1, (time - startTime) / duration);
      const eased = commit ? 1 - (1 - t) ** 2.25 : 1 - (1 - t) ** 3;
      const value = from + (to - from) * eased;
      progress.current = value;
      painter.current?.(value);
      if (t < 1) animation.current = requestAnimationFrame(tick);
      else finish(commit);
    };
    animation.current = requestAnimationFrame(tick);
  }

  function begin(id: string, corner: number) {
    if (pending.current) return null;
    const position = items.findIndex(item => item.id === id);
    const destination = Math.floor(position / 2) * 2;
    if (position < 0 || destination === start) return null;
    const direction = destination > start ? "forward" : "backward";
    const from = items[start + (direction === "forward" ? 1 : 0)];
    const nextTurn: Turn = {
      direction, start, destination, id, corner,
      poster: from ? captures.get(from.id)?.() ?? "" : "",
    };
    progress.current = .028;
    pending.current = nextTurn;
    setTurn(nextTurn);
    return nextTurn;
  }

  function requestTurn(id: string) {
    if (pending.current || id === current.id) return;
    const position = items.findIndex(item => item.id === id);
    if (position < 0) return;
    if (Math.floor(position / 2) * 2 === start) {select(id); return;}
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      select(id);
      onPageTurn();
      return;
    }
    if (begin(id, .85)) animate(1, true);
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>, id: string) {
    if (!event.isPrimary || event.button !== 0 || pending.current) return;
    const page = event.currentTarget.parentElement?.getBoundingClientRect();
    if (!page) return;
    const corner = (event.clientY - page.top) / Math.max(1, page.height);
    const nextTurn = begin(id, corner);
    if (!nextTurn) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = {pointer: event.pointerId, x: event.clientX, travel: page.width * 1.7, direction: nextTurn.direction};
  }

  function trackDrag(event: PointerEvent<HTMLButtonElement>) {
    const drag = gesture.current;
    if (!drag || drag.pointer !== event.pointerId) return;
    const dx = drag.direction === "forward" ? drag.x - event.clientX : event.clientX - drag.x;
    const value = Math.max(.018, Math.min(.998, .028 + dx / drag.travel));
    progress.current = value;
    painter.current?.(value);
  }

  function endDrag(event: PointerEvent<HTMLButtonElement>, released: boolean) {
    const drag = gesture.current;
    if (!drag || drag.pointer !== event.pointerId) return;
    if (released) trackDrag(event);
    gesture.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    const commit = released && progress.current >= .49;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) finish(commit);
    else animate(commit ? 1 : 0, commit);
  }

  async function move(from: number, to: number) {
    if (pending.current || saving || to < 0 || to >= items.length) return;
    const ids = items.map(item => item.id);
    [ids[from], ids[to]] = [ids[to], ids[from]];
    setOrderError(!(await saveOrder(ids)));
  }

  function edge(side: "left" | "right", destination?: Exhibit) {
    if (!destination) return null;
    return <button type="button" className={styles.edge} data-turn-edge={side}
      aria-label={side === "left" ? "Drag left page to turn back" : "Drag right page to turn forward"}
      onPointerDown={event => startDrag(event, destination.id)}
      onPointerMove={trackDrag}
      onPointerUp={event => endDrag(event, true)}
      onPointerCancel={event => endDrag(event, false)}
      onLostPointerCapture={event => endDrag(event, false)}
      onClick={event => {if (event.detail === 0) requestTurn(destination.id);}}/>;
  }

  return <dialog className={styles.desk} ref={dialog} aria-label={`${title} collection book`}
    onKeyDown={event => {
      if (contents || event.altKey || event.ctrlKey || event.metaKey ||
        (event.target instanceof Element && event.target.closest("[data-model-viewer]"))) return;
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
        <p ref={roomHeading} tabIndex={-1} className={styles.room}>{title}<span>Collection</span></p>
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
            <button className={styles.move} aria-label={`Move ${item.name} up`} disabled={!!turn || saving || i === 0}
              onClick={() => void move(i, i - 1)}>↑</button>
            <button className={styles.move} aria-label={`Move ${item.name} down`} disabled={!!turn || saving || i === items.length - 1}
              onClick={() => void move(i, i + 1)}>↓</button>
          </li>)}
        </ol>
        {orderError && <p role="alert">Could not save the order. Try again.</p>}
      </section>}

      <div className={styles.binding}>
        <div className={styles.stage} ref={stage} aria-busy={!!turn} data-turn-direction={turn?.direction}>
          {(turn ? [start, turn.destination] : [start]).map(spread => {
            const active = spread === start;
            return <div className={styles.spread} key={spread} data-book-spread={spread}
              data-active-spread={active ? "true" : undefined} inert={!active}
              aria-hidden={active ? undefined : true}>
              {(["left", "right"] as const).map((side, offset) => {
                const item = items[spread + offset];
                return <div className={styles.pageSlot} key={side}>
                  <BookPage key={item?.id ?? side} item={item} index={spread + offset} side={side}
                    current={item?.id === (active ? current.id : turn?.id)} urls={urls}
                    pose={item ? poseFor(item.id) : undefined} saving={saving || !!turn} saveDetails={saveDetails} manage={manage} captures={captures}/>
                  {active && edge(side, side === "left" ? previous : next)}
                </div>;
              })}
            </div>;
          })}
          {turn && <PaperCurl {...turn} stage={stage} progress={progress} registerPainter={registerPainter} captureBack={captureBack}/>}
        </div>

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

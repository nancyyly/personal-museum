import { useLayoutEffect, useRef, type RefObject } from "react";
import styles from "./ObjectBook.module.css";

export type TurnDirection = "forward" | "backward";
export type CurlPainter = (progress: number) => void;

const count = 16;

function pageCopy(page: HTMLElement, width: number, height: number, poster: string) {
  const clone = page.cloneNode(true) as HTMLElement;
  for (const canvas of clone.querySelectorAll("canvas")) {
    if (canvas.hidden || !poster) {canvas.remove(); continue;}
    const image = document.createElement("img");
    image.src = poster;
    image.alt = "";
    image.className = styles.frozenModel;
    canvas.replaceWith(image);
  }
  for (const node of clone.querySelectorAll("[id]")) node.removeAttribute("id");
  Object.assign(clone.style, {width: `${width}px`, height: `${height}px`, margin: "0", position: "absolute", top: "0"});
  return clone;
}

export function PaperCurl({direction, start, destination, corner, poster, stage, progress, registerPainter, captureBack}: {
  direction: TurnDirection;
  start: number;
  destination: number;
  corner: number;
  poster: string;
  stage: RefObject<HTMLDivElement | null>;
  progress: RefObject<number>;
  registerPainter: (paint: CurlPainter | null) => void;
  captureBack: () => string;
}) {
  const layer = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const book = stage.current;
    const root = layer.current;
    const sign = direction === "forward" ? 1 : -1;
    const side = sign === 1 ? "right" : "left";
    const oldPage = book?.querySelector<HTMLElement>(`[data-book-spread="${start}"] [data-book-page="${side}"]`);
    const newPage = book?.querySelector<HTMLElement>(`[data-book-spread="${destination}"] [data-book-page="${sign === 1 ? "left" : "right"}"]`);
    if (!book || !root || !oldPage || !newPage) return;
    const bookBounds = book.getBoundingClientRect();
    const bounds = oldPage.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const width = bounds.width;
    const height = bounds.height;
    const step = width / count;
    const hinge = (sign === 1 ? bounds.left : bounds.right) - bookBounds.left;
    const top = bounds.top - bookBounds.top;
    const mobile = window.matchMedia("(max-width: 700px)").matches;
    const front = pageCopy(oldPage, width, height, poster);
    const layers = Array.from({length: count}, (_, i) => {
      const segment = document.createElement("div");
      segment.className = styles.paperSegment;
      Object.assign(segment.style, {
        left: `${hinge - (sign === -1 ? step : 0)}px`, top: `${top}px`,
        width: `${step + .65}px`, height: `${height}px`,
        transformOrigin: sign === 1 ? "left center" : "right center",
      });
      const frontFace = document.createElement("div");
      frontFace.className = styles.paperFront;
      const copy = front.cloneNode(true) as HTMLElement;
      copy.style.left = `${-(sign === 1 ? i : count - i - 1) * step}px`;
      frontFace.append(copy);
      const backFace = document.createElement("div");
      backFace.className = styles.paperBack;
      segment.append(frontFace, backFace);
      root.append(segment);
      return {segment, backFace};
    });
    const shadow = document.createElement("div");
    shadow.className = styles.foldShadow;
    root.prepend(shadow);
    let hasBack = false;

    const paint = (p: number) => {
      const lift = Math.sin(Math.PI * p);
      if (!hasBack && (p >= .24 || mobile)) {
        const image = captureBack();
        if (image || p >= .40) {
          const reverse = pageCopy(newPage, width, height, image);
          for (const [i, {backFace}] of layers.entries()) {
            const copy = reverse.cloneNode(true) as HTMLElement;
            copy.style.left = `${-(sign === 1 ? count - i - 1 : i) * step}px`;
            backFace.append(copy);
          }
          hasBack = true;
        }
      }
      // Integrate the strip tangents from the fixed spine to the free edge.
      // The outer strips curl earlier and flatten together as the page lands.
      let x = 0;
      let depth = 0;
      for (const [i, {segment}] of layers.entries()) {
        const u = (i + .5) / count;
        const angle = Math.PI * p + lift * (u * 1.32 - .47) + .075 * (1 - p) * u * u;
        const rise = lift * u * u * (corner - .5) * -18;
        segment.style.transform = `translate3d(${sign * x}px,${rise}px,${depth}px) rotateY(${-sign * angle}rad)`;
        segment.style.setProperty("--fold-light", String(.16 * lift * Math.abs(Math.sin(angle))));
        x += Math.cos(angle) * step;
        depth += Math.sin(angle) * step;
      }
      const edge = hinge + sign * x;
      shadow.style.cssText = `left:${Math.min(hinge, edge) - 14}px;top:${top}px;height:${height}px;width:${Math.abs(x) + 28}px;opacity:${lift * .48}`;
      root.dataset.curlProgress = p.toFixed(3);
    };
    registerPainter(paint);
    paint(progress.current);
    return () => {
      registerPainter(null);
      root.replaceChildren();
    };
  }, [direction, start, destination, corner, poster, stage, progress, registerPainter, captureBack]);

  return <div ref={layer} inert aria-hidden="true" className={styles.paperCurl} data-paper-curl={direction}/>;
}

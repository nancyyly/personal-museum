import { useLayoutEffect, useRef, type RefObject } from "react";
import { paperStrips, paperSurface, projectStrip, type CurlFrame } from "./bookCurl";
import { snapshotPaper } from "./paperSnapshot";
import styles from "./ObjectBook.module.css";

export type TurnDirection = "forward" | "backward";
export type CurlPainter = (frame: CurlFrame) => void;

function fillFace(face: HTMLElement, sheet: string, offset: number, width: number, height: number) {
  face.style.backgroundImage = `url("${sheet}")`;
  face.style.backgroundSize = `${width}px ${height}px`;
  face.style.backgroundPosition = `${-offset}px 0`;
}

export function PaperCurl({direction, start, destination, corner, poster, stage, frame, registerPainter, captureBack}: {
  direction: TurnDirection;
  start: number;
  destination: number;
  corner: number;
  poster: string;
  stage: RefObject<HTMLDivElement | null>;
  frame: RefObject<CurlFrame>;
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
    const {width, height} = bounds;
    const step = width / paperStrips;
    const hinge = (sign === 1 ? bounds.left : bounds.right) - bookBounds.left;
    const top = bounds.top - bookBounds.top;
    const grip = Math.max(0, Math.min(1, corner));
    const front = snapshotPaper(oldPage, width, height, poster);
    let reverse = "";
    const shadow = document.createElement("div");
    shadow.className = styles.foldShadow;
    root.append(shadow);

    const layers = Array.from({length: paperStrips}, (_, i) => {
      const segment = document.createElement("div");
      segment.className = styles.paperSegment;
      Object.assign(segment.style, {
        left: `${hinge}px`, top: `${top}px`, width: `${step + .34}px`, height: `${height}px`,
      });
      const frontFace = document.createElement("div");
      frontFace.className = styles.paperFront;

      const backFace = document.createElement("div");
      backFace.className = styles.paperBack;
      segment.append(frontFace, backFace);
      root.append(segment);
      fillFace(frontFace, front, (sign === 1 ? i : paperStrips - i - 1) * step, width, height);
      return {segment, backFace};
    });
    let reverseReady = false;

    const paint = (value: CurlFrame) => {
      const {progress} = value;
      const lift = Math.sin(Math.PI * progress);
      if (!reverseReady && progress >= .16) {
        const image = captureBack();
        if (image || progress >= .43) {
          reverse = snapshotPaper(newPage, width, height, image);
          for (const [i, {backFace}] of layers.entries()) {
            fillFace(backFace, reverse, (sign === 1 ? paperStrips - i - 1 : i) * step, width, height);
          }
          reverseReady = true;
        }
      }
      const surface = paperSurface(width, height, grip, value);
      const row = (points: typeof surface.top) => points.map(point => ({...point, x: sign * point.x}));
      const upper = row(surface.top);
      const lower = row(surface.bottom);
      let crest = 0;
      let crestDepth = -Infinity;
      for (const [i, {segment}] of layers.entries()) {
        const nearTop = upper[i];
        const farTop = upper[i + 1];
        const nearBottom = lower[i];
        const farBottom = lower[i + 1];
        const back = sign * (farTop.x + farBottom.x - nearTop.x - nearBottom.x) < 0;
        const leftFirst = (sign === 1) !== back;
        const transform = projectStrip(leftFirst ?
          [nearTop, farTop, farBottom, nearBottom] : [farTop, nearTop, nearBottom, farBottom], step, height);
        segment.style.display = transform ? "" : "none";
        if (transform) segment.style.transform = transform;
        segment.dataset.back = String(back);
        const depth = (nearTop.depth + farTop.depth + nearBottom.depth + farBottom.depth) / 4;
        if (depth > crestDepth) {crest = i; crestDepth = depth;}
        segment.style.zIndex = String(1 + Math.round(depth * 5));
        const crease = 1 - Math.min(1, Math.abs(farTop.x + farBottom.x - nearTop.x - nearBottom.x) / (step * 2));
        segment.style.setProperty("--fold-light", String(lift * (.035 + .23 * crease)));
      }

      const topFold = upper[crest];
      const bottomFold = lower[crest];
      const feather = 16 + 47 * lift;
      const length = Math.hypot(bottomFold.x - topFold.x, bottomFold.y - topFold.y);
      shadow.style.cssText = `left:${hinge + topFold.x - feather / 2}px;top:${top + topFold.y}px;width:${feather}px;height:${length}px;opacity:${lift * .72};transform:rotate(${Math.atan2(topFold.x - bottomFold.x, bottomFold.y - topFold.y)}rad)`;
      root.dataset.curlProgress = progress.toFixed(3);
      root.dataset.curlGrip = `${Math.round(hinge + sign * surface.grip.x)},${Math.round(top + surface.grip.y)}`;
    };
    registerPainter(paint);
    paint(frame.current);
    return () => {
      registerPainter(null);
      root.replaceChildren();
      URL.revokeObjectURL(front);
      if (reverse) URL.revokeObjectURL(reverse);
    };
  }, [direction, start, destination, corner, poster, stage, frame, registerPainter, captureBack]);

  return <div ref={layer} inert aria-hidden="true" className={styles.paperCurl} data-paper-curl={direction}/>;
}

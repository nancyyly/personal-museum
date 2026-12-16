export type CurlFrame = {progress: number; offsetY: number};
type Point = {x: number; y: number; depth: number};
export const paperStrips = 24;

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const cameraDistance = (width: number) => Math.max(1300, width * 2.7);

function profile(width: number, progress: number, diagonal: number) {
  const lift = Math.sin(Math.PI * progress);
  const strip = width / paperStrips;
  const points = [{x: 0, depth: 0}];
  for (let i = 0; i < paperStrips; i++) {
    const u = (i + .5) / paperStrips;
    const angle = Math.PI * progress + lift * (1.82 * u - .70 + diagonal) +
      .26 * lift * (1 - progress) * u ** 4;
    const prior = points[i];
    points.push({x: prior.x + strip * Math.cos(angle), depth: prior.depth + strip * Math.sin(angle)});
  }
  return points;
}

// The projected grip travels from one fore-edge to the other. Inverting that
// projection avoids the acceleration around the spine of an angle-based drag.
export function followPaper(width: number, travel: number) {
  const target = clamp(width - travel, -width, width);
  let low = .018;
  let high = .998;
  for (let i = 0; i < 13; i++) {
    const progress = (low + high) / 2;
    const edge = profile(width, progress, 0)[paperStrips];
    if (edge.x > target) low = progress;
    else high = progress;
  }
  return (low + high) / 2;
}

export function paperSurface(width: number, height: number, grip: number, frame: CurlFrame) {
  const distance = cameraDistance(width);
  const {progress} = frame;
  const gripY = (grip - .5) * height;
  const deltaY = clamp(frame.offsetY, -height * .64, height * .64);
  const edge = profile(width, progress, 0)[paperStrips];
  const shift = (gripY + deltaY) * (distance - edge.depth) / distance - gripY;
  const diagonal = clamp(deltaY / height, -.75, .75) * 1.45;
  const projectRow = (v: number): Point[] => profile(width, progress, (v - grip) * diagonal)
    .map(({x, depth}, i) => {
      const scale = distance / (distance - depth);
      const u = i / paperStrips;
      return {x, y: height / 2 + ((v - .5) * height + shift * u ** 2) * scale, depth};
    });
  return {top: projectRow(0), bottom: projectRow(1), grip: projectRow(grip)[paperStrips]};
}

type Quad = [Point, Point, Point, Point];

// Maps a flat strip to its projected corners. Adjacent strips share their
// endpoints, so the diagonal crease stays joined when the pointer reverses.
export function projectStrip([a, b, c, d]: Quad, width: number, height: number) {
  const dx1 = b.x - c.x;
  const dx2 = d.x - c.x;
  const dy1 = b.y - c.y;
  const dy2 = d.y - c.y;
  const rx = a.x - b.x + c.x - d.x;
  const ry = a.y - b.y + c.y - d.y;
  const determinant = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(determinant) < .03) return null;
  const g = (rx * dy2 - dx2 * ry) / determinant;
  const h = (dx1 * ry - rx * dy1) / determinant;
  if (Math.min(1 + g, 1 + h, 1 + g + h) < .1) return null;
  return `matrix3d(${(b.x - a.x + g * b.x) / width},${(b.y - a.y + g * b.y) / width},0,${g / width},${(d.x - a.x + h * d.x) / height},${(d.y - a.y + h * d.y) / height},0,${h / height},0,0,1,0,${a.x},${a.y},0,1)`;
}

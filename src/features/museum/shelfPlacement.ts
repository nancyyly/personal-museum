import type { Placement } from "./store";

export type ShelfPosition = {x: number; z: number};
export type Footprint = {x: number; y: number; z: number};
export type Obstacle = {position: ShelfPosition; extent: Footprint};

export const boards = [-2.7, -.9, .9, 2.7] as const;
export const boardThickness = .16;
export const cabinetHalfWidth = 4.2;
const clearance = .035;
const tolerance = 1e-6;
const axes = ["x", "z"] as const;

export function rowOf(slot: number) {
  return Math.floor(slot / 4);
}

export function surfaceOf(slot: number) {
  return boards[2 - rowOf(slot)] + boardThickness / 2;
}

export function positionOf(placement: Pick<Placement, "slot" | "position">): ShelfPosition {
  return placement.position ?? {x: (placement.slot % 4 - 1.5) * 2.05, z: 0};
}

function limits(extent: Footprint) {
  return {
    x: [-4.1 + extent.x / 2 + clearance, 4.1 - extent.x / 2 - clearance],
    z: [-.8075 + extent.z / 2 + clearance, .92 - extent.z / 2 - clearance],
  };
}

function insideBoard(position: ShelfPosition, extent: Footprint): ShelfPosition {
  const board = limits(extent);
  return {
    x: Math.min(board.x[1], Math.max(board.x[0], position.x)),
    z: Math.min(board.z[1], Math.max(board.z[0], position.z)),
  };
}

function halfGap(a: Footprint, b: Footprint, axis: "x" | "z") {
  return (a[axis] + b[axis]) / 2 + clearance;
}

function overlaps(position: ShelfPosition, extent: Footprint, obstacle: Obstacle) {
  return axes.every(axis =>
    Math.abs(position[axis] - obstacle.position[axis]) < halfGap(extent, obstacle.extent, axis) - tolerance,
  );
}

// Sweep the center against boxes expanded by the moving object's footprint.
export function slideOnShelf(start: ShelfPosition, desired: ShelfPosition, extent: Footprint, obstacles: Obstacle[]) {
  const goal = insideBoard(desired, extent);
  let stop = 1;
  for (const obstacle of obstacles) {
    let entry = -Infinity;
    let exit = Infinity;
    for (const axis of axes) {
      const radius = halfGap(extent, obstacle.extent, axis);
      const relative = start[axis] - obstacle.position[axis];
      const delta = goal[axis] - start[axis];
      if (Math.abs(delta) < tolerance) {
        if (Math.abs(relative) >= radius - tolerance) {entry = Infinity; break;}
      } else {
        const near = (-radius - relative) / delta;
        const far = (radius - relative) / delta;
        entry = Math.max(entry, Math.min(near, far));
        exit = Math.min(exit, Math.max(near, far));
      }
    }
    if (entry >= -tolerance && entry < exit - tolerance && exit > tolerance) {
      stop = Math.min(stop, Math.max(0, entry));
    }
  }
  return {
    position: {x: start.x + (goal.x - start.x) * stop, z: start.z + (goal.z - start.z) * stop},
    contact: stop < 1 - tolerance,
  };
}

// Used when a new object is placed or its rotated footprint changes.
export function nearestClearPosition(desired: ShelfPosition, extent: Footprint, obstacles: Obstacle[]) {
  const goal = insideBoard(desired, extent);
  if (!obstacles.some(obstacle => overlaps(goal, extent, obstacle))) return goal;

  const board = limits(extent);
  const choices = (axis: "x" | "z") => [goal[axis], ...board[axis], ...obstacles.flatMap(obstacle => {
    const radius = halfGap(extent, obstacle.extent, axis);
    return [obstacle.position[axis] - radius, obstacle.position[axis] + radius];
  })].filter(value => value >= board[axis][0] && value <= board[axis][1]);

  let nearest: ShelfPosition | undefined;
  let best = Infinity;
  for (const x of choices("x")) {
    for (const z of choices("z")) {
      const candidate = {x, z};
      const distance = (x - goal.x) ** 2 + (z - goal.z) ** 2;
      if (distance < best && !obstacles.some(obstacle => overlaps(candidate, extent, obstacle))) {
        nearest = candidate;
        best = distance;
      }
    }
  }
  return nearest;
}

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useImperativeHandle, useLayoutEffect, useRef, type RefObject } from "react";
import { MathUtils, PerspectiveCamera, Plane, Raycaster, Vector2, Vector3, type Group, type Mesh } from "three";
import { nearestClearPosition, positionOf, rowOf, slideOnShelf, surfaceOf, type Footprint, type ShelfPosition } from "./shelfPlacement";
import { upright, type Placement, type Pose } from "./store";

export const defaultShelfAngle = .17;
const yawLimit = .27;

export type ShelfPiece = {
  placement: Placement;
  root: Group;
  hit: Mesh;
  extent: Footprint;
  measure: (pose: Pose) => {extent: Footprint};
};

export type ShelfControls = {rotate: (id: string, degrees: number) => void};

export type ShelfInteractionProps = {
  view: {angle: number};
  busy: boolean;
  clean: boolean;
  arranging: boolean;
  placements: Placement[];
  commands: RefObject<ShelfControls | null>;
  onOpen: (id: string) => void;
  onEdit: (id: string) => void;
  onHandling: (handling: boolean) => void;
  onContact: () => void;
  onSlot: (slot: number) => void;
  onCommit: (placement: Placement) => Promise<boolean>;
};

function center(piece: ShelfPiece): ShelfPosition {
  return {x: piece.root.position.x, z: piece.root.position.z};
}

function put(piece: ShelfPiece, position: ShelfPosition) {
  piece.root.position.set(position.x, surfaceOf(piece.placement.slot), position.z);
  piece.root.updateMatrixWorld(true);
}

function rowObstacles(registry: Map<string, ShelfPiece>, piece: ShelfPiece) {
  return [...registry.values()]
    .filter(other => other !== piece && rowOf(other.placement.slot) === rowOf(piece.placement.slot))
    .map(other => ({position: center(other), extent: other.extent}));
}

type Gesture = {
  pointer: number;
  x: number;
  y: number;
  yaw: number;
  moved: boolean;
  sounded: boolean;
  piece?: ShelfPiece;
  start?: ShelfPosition;
  anchor?: ShelfPosition;
  grabOffset?: Vector2;
};

export function ShelfInteraction({registry, ...props}: ShelfInteractionProps & {registry: Map<string, ShelfPiece>}) {
  const get = useThree(state => state.get);
  const latest = useRef(props);
  const rotateHandler = useRef<ShelfControls["rotate"]>(() => {});
  useImperativeHandle(props.commands, () => ({rotate: (id, degrees) => rotateHandler.current(id, degrees)}), []);
  const angle = useRef(defaultShelfAngle);
  const motion = useRef({
    look: new Vector3(0, -.26, 0),
    aim: new Vector3(),
    eye: new Vector3(),
    initialized: false,
    reduced: false,
  });

  useLayoutEffect(() => { latest.current = props; }, [props]);

  useLayoutEffect(() => {
    // Older saves and new imports may specify slot centers. Find a free center
    // on that board while giving already-saved coordinates priority.
    const pieces = props.placements.flatMap(placement => {
      const piece = registry.get(placement.objectId);
      return piece ? [piece] : [];
    }).sort((a, b) => Number(!!b.placement.position) - Number(!!a.placement.position));
    const placed = new Map<string, ShelfPiece>();
    for (const piece of pieces) {
      const preferred = positionOf(piece.placement);
      const position = nearestClearPosition(preferred, piece.extent, rowObstacles(placed, piece));
      if (!position) {
        for (const sameRow of pieces) {
          if (rowOf(sameRow.placement.slot) === rowOf(piece.placement.slot)) {
            put(sameRow, positionOf({slot: sameRow.placement.slot}));
            placed.set(sameRow.placement.objectId, sameRow);
          }
        }
      } else if (!placed.has(piece.placement.objectId)) {
        put(piece, position);
        placed.set(piece.placement.objectId, piece);
      }
    }
    get().invalidate();
  }, [get, props.placements, registry]);

  useEffect(() => {
    angle.current = props.view.angle;
    get().invalidate();
  }, [get, props.view]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => { motion.current.reduced = media.matches; };
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const {gl, invalidate} = get();
    const canvas = gl.domElement;
    const raycaster = new Raycaster();
    const pointer = new Vector2();
    const board = new Plane(new Vector3(0, 1, 0));
    const point = new Vector3();
    const projected = new Vector3();
    let gesture: Gesture | undefined;

    const rotate = (id: string, degrees: number) => {
      const current = latest.current;
      const piece = registry.get(id);
      if (!piece || current.busy || current.arranging || gesture) return;
      const previous = piece.placement.pose ?? upright;
      const pose = {...previous, yaw: (previous.yaw + degrees + 360) % 360};
      const position = center(piece);
      const candidate = nearestClearPosition(position, piece.measure(pose).extent, rowObstacles(registry, piece));
      if (!candidate || Math.hypot(candidate.x - position.x, candidate.z - position.z) > .45) {
        current.onContact();
        return;
      }
      void current.onCommit({...piece.placement, pose, position: candidate});
    };
    rotateHandler.current = rotate;

    function aim(event: PointerEvent, offset?: Vector2) {
      const rect = canvas.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const y = 1 - ((event.clientY - rect.top) / rect.height) * 2;
      pointer.set(x - (offset?.x ?? 0), y - (offset?.y ?? 0));
      raycaster.setFromCamera(pointer, get().camera);
    }

    function hitPiece(event: PointerEvent) {
      aim(event);
      const hit = raycaster.intersectObjects([...registry.values()].map(piece => piece.hit), false)[0];
      return hit && registry.get(hit.object.userData.objectId);
    }

    function pointOnBoard(event: PointerEvent, piece: ShelfPiece, offset?: Vector2) {
      aim(event, offset);
      board.constant = -surfaceOf(piece.placement.slot);
      return raycaster.ray.intersectPlane(board, point);
    }

    function down(event: PointerEvent) {
      if (!event.isPrimary || event.button !== 0) return;
      const current = latest.current;
      if (current.busy) return;
      const piece = current.clean ? undefined : hitPiece(event);
      const grabOffset = piece ? pointer.clone().sub(projected.copy(piece.root.position).project(get().camera)) : undefined;
      const anchor = piece && pointOnBoard(event, piece, grabOffset);
      gesture = {
        pointer: event.pointerId, x: event.clientX, y: event.clientY,
        yaw: angle.current,
        moved: false, sounded: false, piece,
        start: piece && center(piece),
        anchor: anchor ? {x: anchor.x, z: anchor.z} : undefined, grabOffset,
      };
      canvas.setPointerCapture(event.pointerId);
    }

    function move(event: PointerEvent) {
      const current = latest.current;
      if (!gesture) {
        if (event.pointerType === "mouse" && !current.clean) canvas.style.cursor =
          hitPiece(event) ? "grab" : "default";
        return;
      }
      if (event.pointerId !== gesture.pointer) return;
      const dx = event.clientX - gesture.x;
      if (!gesture.moved && Math.hypot(dx, event.clientY - gesture.y) < 6) return;
      if (!gesture.moved && gesture.piece && !current.arranging) {
        current.onEdit(gesture.piece.placement.objectId);
        current.onHandling(true);
      }
      gesture.moved = true;
      if (!current.clean) canvas.style.cursor = "grabbing";

      if (gesture.piece) {
        if (current.arranging || !gesture.anchor || !gesture.start) return;
        const next = pointOnBoard(event, gesture.piece, gesture.grabOffset);
        if (!next) return;
        const desired = {
          x: gesture.start.x + next.x - gesture.anchor.x,
          z: gesture.start.z + next.z - gesture.anchor.z,
        };
        const result = slideOnShelf(center(gesture.piece), desired, gesture.piece.extent, rowObstacles(registry, gesture.piece));
        put(gesture.piece, result.position);
        if (result.contact && !gesture.sounded) {
          gesture.sounded = true;
          current.onContact();
        }
      } else {
        angle.current = MathUtils.clamp(gesture.yaw - dx / 490, -yawLimit, yawLimit);
      }
      invalidate();
    }

    function finish(released: boolean) {
      if (!gesture) return;
      const ended = gesture;
      gesture = undefined;
      if (canvas.hasPointerCapture(ended.pointer)) canvas.releasePointerCapture(ended.pointer);
      canvas.style.cursor = "";
      const current = latest.current;
      const {piece, start, moved} = ended;
      if (!piece || !start) return;
      if (moved && !current.arranging) current.onHandling(false);
      if (!released) {
        put(piece, start);
        invalidate();
      } else if (moved && !current.arranging) {
        const position = center(piece);
        if (Math.hypot(position.x - start.x, position.z - start.z) < .001) return;
        void current.onCommit({...piece.placement, position}).then(saved => {
          if (saved) return;
          put(piece, start);
          invalidate();
        });
      } else if (!moved) {
        if (current.arranging) current.onSlot(piece.placement.slot);
        else current.onOpen(piece.placement.objectId);
      }
    }

    const up = (event: PointerEvent) => {
      if (event.pointerId === gesture?.pointer) {
        move(event);
        finish(true);
      }
    };
    const cancel = () => finish(false);
    const cancelPointer = (event: PointerEvent) => {
      if (event.pointerId === gesture?.pointer) cancel();
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", cancelPointer);
    canvas.addEventListener("lostpointercapture", cancelPointer);
    window.addEventListener("blur", cancel);
    return () => {
      cancel();
      rotateHandler.current = () => {};
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", cancelPointer);
      canvas.removeEventListener("lostpointercapture", cancelPointer);
      window.removeEventListener("blur", cancel);
    };
  }, [get, registry]);

  useFrame(({camera, size, invalidate}, delta) => {
    if (!(camera instanceof PerspectiveCamera)) return;
    const frame = motion.current;
    const distance = 13.8;
    const aspect = size.width / Math.max(1, size.height);
    const fov = MathUtils.radToDeg(2 * Math.atan(Math.max(3.83, 4.97 / aspect) / distance));
    frame.aim.set(0, -.26, 0);
    frame.eye.set(distance * Math.sin(angle.current), 1.35, distance * Math.cos(angle.current));

    const blend = frame.reduced || !frame.initialized ? 1 : 1 - Math.exp(-15 * Math.min(delta, 1 / 30));
    frame.initialized = true;
    const stillMoving = camera.position.distanceToSquared(frame.eye) > .000004 ||
      frame.look.distanceToSquared(frame.aim) > .000004 || Math.abs(camera.fov - fov) > .02;
    camera.position.lerp(frame.eye, stillMoving ? blend : 1);
    frame.look.lerp(frame.aim, stillMoving ? blend : 1);
    const nextFov = MathUtils.lerp(camera.fov, fov, stillMoving ? blend : 1);
    if (Math.abs(nextFov - camera.fov) > .0001) {
      camera.setFocalLength(camera.getFilmHeight() / (2 * Math.tan(MathUtils.degToRad(nextFov) / 2)));
    }
    camera.lookAt(frame.look);
    if (stillMoving && blend < 1) invalidate();
  });

  return null;
}

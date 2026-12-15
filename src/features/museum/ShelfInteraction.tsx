import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useImperativeHandle, useLayoutEffect, useRef, type RefObject } from "react";
import { MathUtils, PerspectiveCamera, Plane, Raycaster, Vector2, Vector3, type Group, type Mesh } from "three";
import { nearestClearPosition, positionOf, rowOf, nudge, freeSlot, rotateDrag, wheelIntent, surfaceOf, type Footprint, type ShelfPosition } from "./shelfPlacement";
import { upright, type Placement, type Pose } from "./store";

export const defaultShelfAngle = .17;
const yawLimit = .27;

export type ShelfPiece = {
  placement: Placement;
  root: Group;
  hit: Mesh;
  extent: Footprint;
  measure: (pose: Pose) => {extent: Footprint;maxSize:number};
  setLive: (pose?:Pose)=>void;
};

export type ShelfControls = {
  adjust: (id:string,pose:Pose)=>Placement|undefined;
};

export type ShelfInteractionProps = {
  view: {angle: number};
  busy: boolean;
  clean: boolean;
  arranging: boolean;
  placements: Placement[];
  commands: RefObject<ShelfControls | null>;
  onOpen: (id: string) => void;
  onOverflow: (ids:string[])=>void;
  onHover: (id:string)=>void;
  onPinch: (id:string,size:number,stage:"move"|"save"|"cancel")=>void;
  focusId: string;
  onEdit: (id: string) => void;
  onHandling: (handling: boolean) => void;
  onContact: () => void;
  onSlot: (slot: number) => void;
  onCommit: (placement: Placement[],automatic?:boolean) => Promise<boolean>;
};

function center(piece: ShelfPiece): ShelfPosition {
  return {x: piece.root.position.x, z: piece.root.position.z};
}

function put(piece: ShelfPiece, position: ShelfPosition, slot=piece.placement.slot) {
  piece.root.position.set(position.x, surfaceOf(slot), position.z);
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
  lastRotationX?: number;
  moved: boolean;
  sounded: boolean;
  piece?: ShelfPiece;
  start?: ShelfPosition;
  slot?: number;
  pose?:Pose;
  origin?: Map<string,ShelfPosition>;
  grabOffset?: Vector2;
};

export function ShelfInteraction({registry, ...props}: ShelfInteractionProps & {registry: Map<string, ShelfPiece>}) {
  const get = useThree(state => state.get);
  const latest = useRef(props);
  useImperativeHandle(props.commands, () => ({
    adjust(id,pose) {
      const piece=registry.get(id);
      if(!piece || latest.current.busy || latest.current.arranging) return;
      const start=center(piece);
      const {extent,maxSize}=piece.measure(pose);
      pose={...pose,size:Math.min(maxSize,pose.size)};
      const position=nearestClearPosition(start,extent,rowObstacles(registry,piece));
      if(!position || Math.hypot(position.x-start.x,position.z-start.z)>.18) return;
      return {...piece.placement,position,pose};
    }
  }), [registry]);
  const bump=useRef<{root:Group;time:number}|null>(null);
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
    const rows: {position:ShelfPosition;extent:Footprint}[][]=[[],[],[]];
    const occupied=props.placements.map(p=>p.slot);
    const overflow:string[]=[];
    const changes=new Map<string,Placement>();
    for (const piece of pieces) {
      const placement=piece.placement;
      const row=rowOf(placement.slot);
      const preferred=positionOf(placement);
      piece.root.visible=false;
      for(const target of [row,(row+1)%3,(row+2)%3]){
        const position=nearestClearPosition(preferred,piece.extent,rows[target]);
        if(!position) continue;
        const slot=target===row?placement.slot:freeSlot(target,occupied);
        occupied.push(slot);
        put(piece,position,slot);
        piece.root.visible=true;
        rows[target].push({position,extent:piece.extent});
        if(slot!==placement.slot || Math.hypot(position.x-preferred.x,position.z-preferred.z)>.00001)
          changes.set(placement.objectId,{...placement,position,slot});
        break;
      }
      if(!piece.root.visible) overflow.push(placement.objectId);
    }
    const current=latest.current;
    if(!current.arranging && !current.busy && pieces.length===current.placements.length){
      if(overflow.length) current.onOverflow(overflow);
      else if(changes.size) void current.onCommit(current.placements.map(p=>changes.get(p.objectId)??p),true);
    }
    get().invalidate();
  }, [get, props.placements, registry]);

  useLayoutEffect(()=>{get().invalidate();},[get,props.focusId]);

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
    const board = new Plane(new Vector3(0, 0, 1));
    const point = new Vector3();
    const projected = new Vector3();
    let gesture: Gesture | undefined;

    let hover = "";
    let pinch: {id:string; distance:number; size:number} | undefined;
    const touches = new Map<number, Vector2>();
    function separation(){
      const [a,b]=[...touches.values()];
      return Math.max(1,a.distanceTo(b));
    }
    function clearHover(){
      hover="";
      latest.current.onHover("");
    }
    function restore(g:Gesture){
      g.origin?.forEach((position,id)=>{
        const piece=registry.get(id);
        if(piece) put(piece,position);
      });
      invalidate();
    }

    function aim(event: Pick<MouseEvent,"clientX"|"clientY">, offset?: Vector2) {
      const rect = canvas.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const y = 1 - ((event.clientY - rect.top) / rect.height) * 2;
      pointer.set(x - (offset?.x ?? 0), y - (offset?.y ?? 0));
      raycaster.setFromCamera(pointer, get().camera);
    }

    function hitPiece(event: Pick<MouseEvent,"clientX"|"clientY">) {
      aim(event);
      const hit = raycaster.intersectObjects([...registry.values()].map(piece => piece.hit), false)[0];
      return hit && registry.get(hit.object.userData.objectId);
    }

    // Coalesce inertial wheel events into one save and one undo step.
    let wheelTimer=0;
    let safariScale=0;
    let safariPoint={clientX:0,clientY:0};
    function endWheel(){
      window.clearTimeout(wheelTimer);
      if(gesture?.pointer===-1) finish(true);
    }
    function transform(event:Pick<MouseEvent,"clientX"|"clientY"|"preventDefault">, factor:number, degrees:number) {
      const current=latest.current;
      if(current.busy || current.arranging || current.clean || pinch) return;
      const piece=gesture?.piece ?? registry.get(hover) ?? hitPiece(event);
      if(!piece || (gesture && !gesture.piece)) return;
      event.preventDefault();
      if(!gesture){
        gesture={pointer:-1,x:event.clientX,y:event.clientY,yaw:angle.current,
          moved:false,sounded:false,piece,start:center(piece),slot:piece.placement.slot,
          origin:new Map([...registry].map(([id,obj])=>[id,center(obj)]))};
      }
      if(!gesture.moved) {
        current.onHandling(true);
        clearHover();
      }
      gesture.moved=true;
      if(gesture.pointer===-1){
        window.clearTimeout(wheelTimer);
        wheelTimer=window.setTimeout(endWheel,220);
      }
      const before=gesture.pose??piece.placement.pose??upright;
      const pose={...before,yaw:((before.yaw+degrees)%360+360)%360,
        size:Math.max(1,before.size*factor)};
      const measured=piece.measure(pose);
      pose.size=Math.min(pose.size,measured.maxSize);
      const neighbors=[...registry.values()].filter(other=>
        other.placement.objectId!==piece.placement.objectId &&
        rowOf(other.placement.slot)===rowOf(gesture!.slot!));
      const obstacles=neighbors.map(o=>({position:center(o),extent:o.extent}));
      const start=center(piece);
      const candidate=nearestClearPosition(start,measured.extent,obstacles);
      if(!candidate || Math.hypot(candidate.x-start.x,candidate.z-start.z)>.12){
        if(!gesture.sounded){current.onContact();gesture.sounded=true;}
        return;
      }
      gesture.pose=pose;
      // Keep the collision footprint current even between two React frames.
      gesture.piece={...piece,extent:measured.extent};
      piece.setLive(pose);
      put(piece,candidate,gesture.slot);
      invalidate();
    }
    function wheel(event:WheelEvent){
      // Only suppress duplicate pinch events. WebKit may also send horizontal wheel events.
      if(safariScale && event.ctrlKey) return;
      const intent=wheelIntent(event.deltaX,event.deltaY,event.ctrlKey);
      if(intent) transform(event,intent.factor,intent.degrees);
    }
    function safari(event:Event){
      const e=event as MouseEvent & {scale:number};
      if(e.type==="gestureend"){
        if(safariScale) {e.preventDefault();endWheel();}
        safariScale=0;
        return;
      }
      if(e.type==="gesturestart"){
        safariScale=0;
        if(latest.current.clean || latest.current.arranging || (!gesture?.piece && !hitPiece(e))) return;
        safariScale=e.scale||1;
        safariPoint={clientX:e.clientX,clientY:e.clientY};
        e.preventDefault();
      } else if(safariScale && e.scale>0 && e.scale!==safariScale){
        transform({...safariPoint,preventDefault:()=>e.preventDefault()},e.scale/safariScale,0);
        e.preventDefault();
        safariScale=e.scale;
      }
    }

    function down(event: PointerEvent) {
      if(gesture?.pointer===-1){endWheel();return;}
      const current = latest.current;
      if (event.button !== 0 || current.busy || pinch) return;
      if(event.pointerType==="touch"){
        touches.set(event.pointerId,new Vector2(event.clientX,event.clientY));
        if(touches.size===2 && gesture?.piece && !current.arranging){
          gesture.piece.setLive(undefined);
          const {piece}=gesture;
          restore(gesture);
          pinch={id:piece.placement.objectId,distance:separation(),size:piece.placement.pose?.size??100};
          gesture=undefined;
          canvas.setPointerCapture(event.pointerId);
          current.onEdit(pinch.id);
          current.onHandling(true);
          return;
        }
      }
      if(!event.isPrimary || gesture) return;
      clearHover();
      const piece = current.clean ? undefined : hitPiece(event);
      const grabOffset = piece ? pointer.clone().sub(projected.copy(piece.root.position).project(get().camera)) : undefined;
      if(!piece) current.onEdit("");
      gesture = {
        pointer: event.pointerId, x: event.clientX, y: event.clientY,
        yaw: angle.current,
        moved: false, sounded: false, piece,
        start: piece && center(piece),
        slot:piece?.placement.slot,grabOffset,
        origin:piece ? new Map([...registry].map(([id,obj])=>[id,center(obj)])) : undefined,
      };
      canvas.setPointerCapture(event.pointerId);
    }

    function move(event: PointerEvent) {
      const current = latest.current;
      touches.get(event.pointerId)?.set(event.clientX,event.clientY);
      if(pinch && touches.size>=2){
        current.onPinch(pinch.id,Math.round(pinch.size*separation()/pinch.distance),"move");
        return;
      }
      if (!gesture) {
        if (event.pointerType === "mouse" && !current.clean && !current.arranging) {
          const id=hitPiece(event)?.placement.objectId??"";
          canvas.style.cursor=id?"grab":"default";
          if(id!==hover){hover=id;current.onHover(id);}
        }
        return;
      }
      if (event.pointerId !== gesture.pointer) return;
      const dx = event.clientX - gesture.x;
      if (!gesture.moved && Math.hypot(dx, event.clientY - gesture.y) < 6) return;
      if (!gesture.moved && gesture.piece && !current.arranging) {
        if (rotateDrag(event.pointerType, event.shiftKey, dx, event.clientY - gesture.y)) {
          gesture.lastRotationX = gesture.x;
        }
        current.onEdit(gesture.piece.placement.objectId);
        current.onHandling(true);
      }
      gesture.moved = true;
      if (!current.clean) canvas.style.cursor = "grabbing";

      if (gesture.piece) {
        const {piece,start,origin,slot}=gesture;
        if (current.arranging || !start || !origin || slot===undefined) return;
        // Lock the intent for this drag, including reversals and pointer capture.
        if (gesture.lastRotationX !== undefined) {
          const delta = event.clientX - gesture.lastRotationX;
          gesture.lastRotationX = event.clientX;
          if (delta) transform(event, 1, delta * 1.4);
          return;
        }
        aim(event,gesture.grabOffset);
        // Project onto a vertical plane so moving up and down changes rows
        // even when the camera is nearly level with a board.
        board.constant=-start.z;
        if(!raycaster.ray.intersectPlane(board,point)) return;
        const row=Math.abs(point.y-surfaceOf(slot))<.99 ? rowOf(slot)
          : MathUtils.clamp(Math.round((surfaceOf(0)-point.y)/1.8),0,2);
        const neighbors=[...registry.values()].filter(o=>o.placement.objectId!==piece.placement.objectId && rowOf(o.placement.slot)===row);
        const obstacles=neighbors.map(o=>({position:center(o),extent:o.extent}));
        let contact=false;
        let hit: ShelfPiece|undefined;
        if(row!==rowOf(slot)){
          const free=freeSlot(row,current.placements.map(p=>p.slot));
          const target=row===rowOf(piece.placement.slot)?piece.placement.slot:free;
          const position=nearestClearPosition({x:point.x,z:start.z},piece.extent,obstacles);
          if(target===undefined || !position) contact=true;
          else {
            gesture.slot=target;
            put(piece,position,target);
          }
        } else {
          // Small vertical motions slide the model in depth within the row.
          const depth=(surfaceOf(slot)-point.y)*.7;
          const desired={x:point.x,z:start.z+depth};
          const result=nudge(center(piece),desired,piece.extent,obstacles,
            neighbors.map(o=>origin.get(o.placement.objectId)??center(o)));
          if(result.neighbor){
            hit=neighbors[result.pushed];
            put(hit,result.neighbor);
          }
          put(piece,result.position,slot);
          contact=result.contact;
        }
        if(contact && !gesture.sounded){
          gesture.sounded=true;
          current.onContact();
          if(hit && !motion.current.reduced){
            if(bump.current) bump.current.root.rotation.z=0;
            bump.current={root:hit.root,time:0};
          }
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
      if (ended.pointer!==-1 && canvas.hasPointerCapture(ended.pointer)) canvas.releasePointerCapture(ended.pointer);
      canvas.style.cursor = "";
      const current = latest.current;
      const {piece, start, moved} = ended;
      if (!piece || !start) return;
      if (moved && !current.arranging) current.onHandling(false);
      if (!released) {
        piece.setLive(undefined);
        restore(ended);
      } else if (moved && !current.arranging) {
        const next=current.placements.map(p=>{
          const object=registry.get(p.objectId);
          const before=ended.origin?.get(p.objectId);
          if(!object || !before) return p;
          const position=center(object);
          const dragging=p.objectId===piece.placement.objectId;
          const slot=dragging ? ended.slot??p.slot : p.slot;
          if(dragging && ended.pose) return {...p,slot,position,pose:ended.pose};
          if(slot===p.slot && Math.hypot(position.x-before.x,position.z-before.z)<.00001) return p;
          return {...p,slot,position};
        });
        if(next.some((p,i)=>p!==current.placements[i])) {
          void current.onCommit(next).then(saved=>{
            if(!saved) restore(ended);
            piece.setLive(undefined);
          });
        }
      } else if (!moved) {
        if (current.arranging) current.onSlot(piece.placement.slot);
        else current.onOpen(piece.placement.objectId);
      }
    }

    const up = (event: PointerEvent) => {
      touches.delete(event.pointerId);
      if(pinch){
        latest.current.onPinch(pinch.id,0,"save");
        latest.current.onHandling(false);
        pinch=undefined;
        touches.clear();
        return;
      }
      if (event.pointerId === gesture?.pointer) {
        move(event);
        finish(true);
      }
    };
    const cancel = () => {
      safariScale=0;
      touches.clear();
      if(pinch){
        latest.current.onPinch(pinch.id,0,"cancel");
        latest.current.onHandling(false);
        pinch=undefined;
      }
      finish(false);
    };
    const cancelPointer = (event: PointerEvent) => {
      if (event.pointerId === gesture?.pointer || touches.has(event.pointerId)) cancel();
    };
    canvas.addEventListener("wheel",wheel,{passive:false,capture:true});
    const safariEvents=["gesturestart","gesturechange","gestureend"];
    safariEvents.forEach(type=>canvas.addEventListener(type,safari,{passive:false}));
    canvas.addEventListener("pointerleave",clearHover);
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", cancelPointer);
    canvas.addEventListener("lostpointercapture", cancelPointer);
    window.addEventListener("blur", cancel);
    return () => {
      cancel();
      window.clearTimeout(wheelTimer);
      canvas.removeEventListener("wheel",wheel,true);
      safariEvents.forEach(type=>canvas.removeEventListener(type,safari));
      canvas.removeEventListener("pointerleave",clearHover);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", cancelPointer);
      canvas.removeEventListener("lostpointercapture", cancelPointer);
      window.removeEventListener("blur", cancel);
    };
  }, [get, registry]);

  useFrame(({camera, size, invalidate, gl}, delta) => {
    if (!(camera instanceof PerspectiveCamera)) return;
    const frame = motion.current;
    const pulse=bump.current;
    if(pulse){
      pulse.time+=delta;
      const t=Math.min(1,pulse.time/.24);
      pulse.root.rotation.z=.028*Math.sin(2*Math.PI*t)*(1-t);
      if(t===1) bump.current=null;
      else invalidate();
    }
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
    const focus=registry.get(props.focusId);
    if(focus){
      camera.updateMatrixWorld();
      const screen=focus.root.position.clone();
      screen.y+=focus.extent.y/2;
      screen.project(camera);
      const style=gl.domElement.closest<HTMLElement>(".gallery")?.style;
      const x=(screen.x+1)*size.width/2;
      const gap=Math.max(48,focus.extent.x*size.width/19+12);
      style?.setProperty("--piece-x",(screen.x>0?x-gap-246:x+gap)+"px");
      style?.setProperty("--piece-y",((1-screen.y)*size.height/2)+"px");
    }
    if (stillMoving && blend < 1) invalidate();
  });

  return null;
}

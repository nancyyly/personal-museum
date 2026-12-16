import type { ShelfPosition } from "./shelfPlacement";

export type Details = {
  name: string;
  date: string;
  location: string;
  tags: string;
  story: string;
  gratitude: string;
};
export type SaveDetails = (id: string, details: Details) => Promise<boolean>;
export type Exhibit = Details & { id: string; model: Blob | string; photo?: Blob; collectedAt?: string };
export type Pose = { yaw: number; tilt: number; size: number; tint?: string };
export const upright: Pose = { yaw: 0, tilt: 0, size: 100 };
export type Placement = { objectId: string; slot: number; pose?: Pose; position?: ShelfPosition };
export type Museum = { curatedVersion?: number; title: string; items: Exhibit[]; placements: Placement[]; bookOrder?: string[]; storedPoses?: Record<string,Pose> };
export const initial: Museum = { title: "My Museum", items: [], placements: [] };

export function poseFor(museum: Museum, id: string): Pose {
  return museum.placements.find(p=>p.objectId===id)?.pose ?? museum.storedPoses?.[id] ?? upright;
}

export function updatePose(museum: Museum, id: string, pose: Pose): Museum {
  if (!museum.placements.some(p=>p.objectId===id)) {
    return {...museum, storedPoses:{...museum.storedPoses,[id]:pose}};
  }
  return {...museum, placements:museum.placements.map(p=>p.objectId===id?{...p,pose}:p)};
}

export function remove(museum: Museum, id: string, permanently=false): Museum {
  const storedPoses = {...museum.storedPoses};
  if (permanently) delete storedPoses[id];
  else storedPoses[id]=poseFor(museum,id);
  return {...museum, storedPoses, placements:museum.placements.filter(p=>p.objectId!==id),
    items:permanently?museum.items.filter(o=>o.id!==id):museum.items,
    bookOrder:permanently?museum.bookOrder?.filter(objectId=>objectId!==id):museum.bookOrder};
}

export function place(museum: Museum, id: string, pose=poseFor(museum,id), firstSlot=0): Museum {
  if (museum.placements.some(p=>p.objectId===id)) return museum;
  const taken=new Set(museum.placements.map(p=>p.slot));
  let slot=firstSlot;
  while(taken.has(slot)) slot++;
  const storedPoses = {...museum.storedPoses};
  delete storedPoses[id];
  return {...museum,storedPoses,placements:[...museum.placements,{objectId:id,slot,pose}]};
}

export function move(slots: Placement[], from: number, to: number): Placement[] {
  if (from === to || !Number.isInteger(to) || to<0 || to>=12 || !slots.some(p=>p.slot===from)) return slots;
  return slots.map(p=>p.slot===from?{...p,slot:to,position:undefined}:p.slot===to?{...p,slot:from,position:undefined}:p);
}

// Keep imports as binary blobs and bundled exhibits as static URLs.
type CollectionKey = "museum" | "space:curated" | "space:empty" | `space:custom-${string}`;

export function storage(key: CollectionKey, next?: Museum | null, fallback = initial): Promise<Museum> {
  return new Promise((resolve,reject)=>{
    const request = indexedDB.open("personal-museum",1);
    request.onupgradeneeded = ()=>request.result.createObjectStore("collection");
    request.onerror = ()=>reject(request.error);
    request.onsuccess = ()=>{
      const db = request.result;
      const transaction = db.transaction("collection",next === undefined ? "readonly" : "readwrite");
      const store = transaction.objectStore("collection");
      const op = next === null ? store.delete(key) : next ? store.put(next,key) : store.get(key);
      transaction.oncomplete = ()=>{ db.close(); resolve(next ?? op.result ?? fallback); };
      transaction.onabort = ()=>{ db.close(); reject(transaction.error); };
    };
  });
}

export type Details = {
  name: string;
  date: string;
  location: string;
  tags: string;
  story: string;
  gratitude: string;
};
export type Exhibit = Details & { id: string; model: Blob; photo?: Blob };
export type Pose = { yaw: number; tilt: number; size: number };
export const upright: Pose = { yaw: 0, tilt: 0, size: 100 };
export type Placement = { objectId: string; slot: number; pose?: Pose };
export type Museum = { title: string; items: Exhibit[]; placements: Placement[]; storedPoses?: Record<string,Pose> };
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
    items:permanently?museum.items.filter(o=>o.id!==id):museum.items};
}

export function place(museum: Museum, id: string, pose=poseFor(museum,id)): Museum {
  if (museum.placements.some(p=>p.objectId===id)) return museum;
  const slot = Array.from({length:12},(_,i)=>i).find(i=>!museum.placements.some(p=>p.slot===i));
  if (slot === undefined) return updatePose(museum,id,pose);
  const storedPoses = {...museum.storedPoses};
  delete storedPoses[id];
  return {...museum,storedPoses,placements:[...museum.placements,{objectId:id,slot,pose}]};
}

export function move(slots: Placement[], from: number, to: number): Placement[] {
  if (!Number.isInteger(to) || to<0 || to>=12 || !slots.some(p=>p.slot===from)) return slots;
  return slots.map(p=>p.slot===from?{...p,slot:to}:p.slot===to?{...p,slot:from}:p);
}

// Keep blobs as IndexedDB binary values. Never serialize a temporary object URL.
export function storage(next?: Museum): Promise<Museum> {
  return new Promise((resolve,reject)=>{
    const request = indexedDB.open("personal-museum",1);
    request.onupgradeneeded = ()=>request.result.createObjectStore("collection");
    request.onerror = ()=>reject(request.error);
    request.onsuccess = ()=>{
      const db = request.result;
      const transaction = db.transaction("collection",next?"readwrite":"readonly");
      const store = transaction.objectStore("collection");
      const op = next ? store.put(next,"museum") : store.get("museum");
      transaction.oncomplete = ()=>{ db.close(); resolve(next ?? op.result ?? initial); };
      transaction.onabort = ()=>{ db.close(); reject(transaction.error); };
    };
  });
}

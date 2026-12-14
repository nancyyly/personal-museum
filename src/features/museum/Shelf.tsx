import { Canvas } from "@react-three/fiber";
import { Html, OrbitControls, RoundedBox } from "@react-three/drei";
import { Suspense, useState } from "react";
import PlacedModel from "./PlacedModel";
import type { Museum, Pose } from "./store";

function Piece({url,pose,open}:{url:string;pose?:Pose;open:()=>void}) {

  const [hover,setHover] = useState(false);
  return <group position-y={hover?.08:0} onPointerOver={e=>{e.stopPropagation();setHover(true)}}
    onPointerOut={()=>setHover(false)} onClick={e=>{e.stopPropagation();if(e.delta<6) open()}}>
    <PlacedModel url={url} pose={pose}/>
  </group>;
}

function Board({x,y,side=false}:{x:number;y:number;side?:boolean}) {
  return <RoundedBox args={side?[.16,5.5,1.8]:[8.4,.16,1.8]} position={[x,y,0]} radius={.035} smoothness={2} castShadow receiveShadow>
    <meshStandardMaterial color="#dba56c" roughness={.8}/>
  </RoundedBox>;
}

export default function Shelf({museum,urls,open,pick,source}:{pick?:(slot:number)=>void;source:number|null;museum:Museum;urls:Record<string,string>;open:(id:string)=>void}) {
  return <Canvas shadows frameloop="demand" dpr={[1,1.5]} camera={{position:[0,1,12],fov:32}}>
    <hemisphereLight intensity={1.6} groundColor="#dfba94"/>
    <directionalLight castShadow position={[-4,6,7]} intensity={2.1} shadow-mapSize={[1024,1024]}
      shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} shadow-bias={-.0003}/>
    <mesh position={[0,0,-.89]} receiveShadow>
      <boxGeometry args={[8.4,5.5,.08]}/><meshStandardMaterial color="#e9c595"/>
    </mesh>
    {[-4.28,4.28].map(x=><Board key={x} x={x} y={0} side/>)}
    {[-2.7,-.9,.9,2.7].map(y=><Board key={y} x={0} y={y}/>)}
    {museum.placements.map(({objectId,slot,pose})=>{
      const item=museum.items.find(o=>o.id===objectId);
      if(!item || !urls[objectId]) return null;
      return <group key={objectId} position={[(slot%4-1.5)*2.05,.98-Math.floor(slot/4)*1.8,0]}>
        <mesh rotation-x={-Math.PI/2} position-y={.005}>
          <circleGeometry args={[.48,48]}/><meshBasicMaterial transparent opacity={.14} color="#4d2b15"/>
        </mesh>
        <Suspense fallback={null}>
          <Piece url={urls[objectId]} pose={pose} open={()=>pick?pick(slot):open(objectId)}/>
        </Suspense>
      </group>;
    })}
    {pick && Array.from({length:12},(_,slot)=>{
      const current=museum.placements.find(p=>p.slot===slot);
      const title=museum.items.find(o=>o.id===current?.objectId)?.name;
      return <Html center key={slot} position={[(slot%4-1.5)*2.05,.9-Math.floor(slot/4)*1.8,.95]}>
        <button aria-label={`Slot ${slot+1} · ${title || "Empty"}`} disabled={!current && source===null}
          aria-pressed={source===slot} onClick={()=>pick(slot)}
          className="min-w-8 rounded-full border border-white bg-[#fffdf7] px-2 py-1 text-sm shadow disabled:opacity-50 aria-pressed:bg-[#25392f] aria-pressed:text-white">
          {source===slot?"✓":!current && source!==null?"+":slot+1}
        </button>
      </Html>;
    })}
    <OrbitControls enablePan={false} minDistance={7} maxDistance={15} minAzimuthAngle={-.48} maxAzimuthAngle={.48}
      minPolarAngle={1.23} maxPolarAngle={1.65}/>
  </Canvas>;
}

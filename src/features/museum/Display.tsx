import { useRef } from "react";
import { upright, type Pose } from "./store";

export function DisplayControls({pose,change}:{pose:Pose;change:(p:Pose)=>void}) {
  return <fieldset className="grid gap-4 rounded-2xl border border-black/10 bg-[#fffdf7] p-5">
    <div className="flex items-center justify-between">
      <h2 className="font-serif text-2xl">Display angle</h2>
      <button type="button" className="text-sm underline" onClick={()=>change(upright)}>Reset</button>
    </div>
    {(["yaw","tilt","size"] as const).map(key=>{
      const [min,max] = key==="yaw"?[0,360]:key==="tilt"?[-45,45]:[1,Math.max(150,pose.size+10)];
      return <label key={key} className="grid gap-1 text-sm">
        <span className="flex justify-between">
          {{yaw:"Rotation",tilt:"Tilt",size:"Size"}[key]}
          <span className="tabular-nums">{Math.round(pose[key])}{key==="size"?"%":"°"}</span>
        </span>
        <input type="range" className="w-full accent-[#25392f]" min={min} max={max}
          value={Math.round(pose[key])} onChange={e=>change({...pose,[key]:e.target.valueAsNumber})}/>
      </label>;
    })}
    <div className="flex gap-3">
      {[-90,90].map(step=><button type="button" key={step} className="flex-1 rounded-full border border-black/20 py-2"
        onClick={()=>change({...pose,yaw:(pose.yaw+step+360)%360})}>{step<0?"↶ Left":"↷ Right"} 90°</button>)}
    </div>
  </fieldset>;
}

export function DragAngle({pose,change}:{pose:Pose;change:(p:Pose)=>void}) {
  const start=useRef({x:0,y:0,pose});
  return <div className="absolute inset-0 touch-none cursor-grab select-none active:cursor-grabbing"
    onPointerDown={e=>{
      if(!e.isPrimary) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      start.current={x:e.clientX,y:e.clientY,pose};
    }}
    onPointerMove={e=>{
      if(!e.currentTarget.hasPointerCapture(e.pointerId)) return;
      const initial=start.current;
      const yaw=initial.pose.yaw+Math.round((e.clientX-initial.x)*360/e.currentTarget.clientWidth);
      const tilt=initial.pose.tilt+Math.round((e.clientY-initial.y)*.35);
      change({...initial.pose,yaw:((yaw%360)+360)%360,tilt:Math.max(-45,Math.min(45,tilt))});
    }}>
    <p className="absolute inset-x-0 bottom-4 text-center text-sm">Drag to turn or tilt</p>
  </div>;
}

import {useRef, type PointerEvent} from "react";
import type {Exhibit,Pose} from "./store";

type Props = {
  item: Exhibit; expanded:boolean; pose:Pose; disabled:boolean;
  close:()=>void; read:()=>void;
  adjust:(pose:Pose)=>void; finish:(save:boolean)=>void;
};

export function ShelfNote({item,expanded,pose,disabled,close,read,adjust,finish}:Props){
  const drag=useRef<{pointer:number;x:number;y:number;pose:Pose}|null>(null);
  const slid=useRef(false);

  function handle(key:"yaw"|"size",symbol:string,label:string) {
    const clamp=(n:number)=>key==="yaw" ? (n%360+360)%360 : Math.max(50,Math.min(130,n));
    function end(e:PointerEvent,save:boolean){
      if(drag.current?.pointer!==e.pointerId) return;
      drag.current=null;
      finish(save);
    }
    return <button type="button" disabled={disabled} aria-label={label} title={label}
      className="piece-handle" data-axis={key}
      onPointerDown={e=>{
        if(e.button!==0 || drag.current) return;
        slid.current=false;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current={pointer:e.pointerId,x:e.clientX,y:e.clientY,pose};
      }}
      onPointerMove={e=>{
        const start=drag.current;
        if(!start || start.pointer!==e.pointerId) return;
        const delta=key==="yaw"?(e.clientX-start.x)*1.6:(start.y-e.clientY)*.65;
        if(Math.abs(delta)<2 && !slid.current) return;
        slid.current=true;
        adjust({...start.pose,[key]:clamp(Math.round(start.pose[key]+delta))});
      }}
      onPointerUp={e=>end(e,true)} onPointerCancel={e=>end(e,false)}
      onLostPointerCapture={e=>end(e,false)}
      onClick={e=>{
        if(!slid.current || e.detail===0){
          const value=key==="size" && pose.size>=130?120:pose[key]+(key==="yaw"?15:10);
          adjust({...pose,[key]:clamp(value)});
          finish(true);
        }
        slid.current=false;
      }}
      onKeyDown={e=>{
        if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)) return;
        e.preventDefault();
        const sign=e.key==="ArrowLeft"||e.key==="ArrowDown"?-1:1;
        adjust({...pose,[key]:clamp(pose[key]+sign*5)});
        finish(true);
      }}>
      <span aria-hidden>{symbol}</span> {pose[key]}{key==="yaw"?"°":"%"}
    </button>;
  }

  return <aside className="shelf-note" data-expanded={expanded} aria-label={item.name}>
    <strong>{item.name}</strong>
    {expanded && <>
      <button className="note-close" aria-label="Close note" onClick={close}>×</button>
      {(item.story||item.gratitude) && <p>{item.story||item.gratitude}</p>}
      <button className="note-read" onClick={read}>Read more →</button>
      <div className="note-tools">
        {handle("yaw","↻","Rotate · drag sideways")}
        {handle("size","↗","Resize · drag up or down")}
      </div>
    </>}
  </aside>;
}

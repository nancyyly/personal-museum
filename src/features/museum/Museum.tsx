"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import Studio, { PreviewBoundary } from "../studio/Studio";
import { DisplayControls, DragAngle } from "./Display";
import { move, remove, poseFor, updatePose, type Placement, type Pose, initial, place, storage, type Exhibit, type Museum as Collection } from "./store";
import StoryForm from "./StoryForm";

const Shelf = dynamic(()=>import("./Shelf"),{ssr:false});
const Viewer = dynamic(()=>import("../studio/Viewer"),{ssr:false});
type Tab = "Shelf" | "Object Library" | "Add an object";

export default function Museum({enabled}:{enabled:boolean}) {
  const [museum,setMuseum] = useState(initial);
  const [tab,setTab] = useState<Tab>("Shelf");
  const [selected,select] = useState("");
  const [edit,setEdit] = useState(false);
  const [draft,setDraft] = useState<Pose|null>(null);
  const [layout,setLayout] = useState<Placement[]|null>(null);
  const [source,setSource] = useState<number|null>(null);
  const [saving,setSaving] = useState(false);
  const [ready,setReady] = useState(false);
  const [error,setError] = useState("");
  const [urls,setUrls] = useState<Record<string,string>>({});
  const item = museum.items.find(o=>o.id===selected);
  const displayed = museum.placements.some(p=>p.objectId===selected);
  const full = museum.placements.length===12;

  const links = useRef<Record<string,string>>({});
  function display(value:Collection) {
    const current=links.current;
    const next:Record<string,string>={};
    for (const obj of value.items) {
      next[obj.id]=current[obj.id] ?? URL.createObjectURL(obj.model);
      const key=obj.id+"-photo";
      if(obj.photo) next[key]=current[key] ?? URL.createObjectURL(obj.photo);
    }
    for(const [key,url] of Object.entries(current)) if(!next[key]) URL.revokeObjectURL(url);
    links.current=next;
    setUrls(next);
    setMuseum(value);
  }
  useEffect(()=>{
    let active=true;
    storage().then(value=>{
      if(!active) return;
      display(value);setReady(true);
      if(sessionStorage.getItem("museum.task") && !value.items.length) setTab("Add an object");
    }).catch(()=>setError("Cannot access browser storage. Allow site data and reload."));
    return ()=>{
      active=false;
      Object.values(links.current).forEach(link=>URL.revokeObjectURL(link));
      links.current={};
    };
  },[]);

  function navigate(to:Tab,id=""){
    setDraft(null);setLayout(null);setSource(null);
    setTab(to);select(id);setEdit(false);
    window.scrollTo({top:0,behavior:"smooth"});
  }
  async function save(next:Collection,after?:()=>void){
    if(saving || !ready) return;
    setSaving(true);setError("");
    try {
      await storage(next);display(next);after?.();
    } catch {setError("Could not save. Check free space and browser storage permissions.");}
    finally {setSaving(false);}
  }
  function pick(slot:number) {
    if(!layout||saving) return;
    if(source===null){
      if(layout.some(p=>p.slot===slot)) setSource(slot);
      return;
    }
    setLayout(move(layout,source,slot));
    setSource(null);
  }
  function collect(obj:Exhibit,pose:Pose){
    const next=place({...museum,items:[...museum.items,obj]},obj.id,pose);
    return save(next,()=>{
      sessionStorage.removeItem("museum.task");
      navigate(full?"Object Library":"Shelf");
    });
  }

  return <>
    <nav className="my-5 flex flex-wrap gap-2 text-sm">
      {(["Shelf","Object Library","Add an object"] as const).map(t=>
        <button key={t} disabled={!ready||saving} onClick={()=>navigate(t)} aria-pressed={tab===t}
          className="rounded-full border border-black/15 px-4 py-2 aria-pressed:bg-[#25392f] aria-pressed:text-white">
          {t==="Add an object"?"+ ":null}{t}
        </button>)}
      <span className="my-auto ml-auto text-xs">Saved in this browser only</span>
    </nav>
    {error && <p role="alert" className="p-4 text-red-800">{error}</p>}
    {!ready ? <p>Opening museum…</p> : item ? <>
      <button onClick={()=>navigate(tab)}>← Back to {tab}</button>
      <div className="my-6 grid gap-6 lg:grid-cols-2">
        <section className="relative h-[460px] rounded-3xl bg-[#eadac3]">
          {urls[item.id] && <PreviewBoundary key={urls[item.id]}><Viewer url={urls[item.id]} pose={draft??poseFor(museum,selected)} locked={!!draft}/></PreviewBoundary>}
          {draft && <DragAngle pose={draft} change={setDraft}/>}
        </section>
        {draft ? <div className="grid content-start gap-4">
          <DisplayControls pose={draft} change={setDraft}/>
          <button className="primary" disabled={saving} onClick={()=>save(updatePose(museum,selected,draft),()=>setDraft(null))}>Save display</button>
          <button disabled={saving} onClick={()=>setDraft(null)}>Cancel</button>
        </div> : edit ? <StoryForm item={item} saving={saving} cancel={()=>setEdit(false)}
          onSave={details=>save({...museum,items:museum.items.map(o=>o.id===selected?{...o,...details}:o)},()=>setEdit(false))}/> :
          <article className="space-y-5 rounded-3xl bg-[#fffdf7] p-7 wrap-anywhere">
            <p className="label">Museum object · {museum.items.indexOf(item)+1}</p>
            <h1 className="font-serif text-4xl">{item.name}</h1>
            <p>{[item.date,item.location,item.tags].filter(Boolean).join(" · ")}</p>
            <p className="whitespace-pre-wrap">{item.story}</p>
            {item.gratitude && <blockquote className="whitespace-pre-wrap border-l-2 pl-4 italic">{item.gratitude}</blockquote>}
            <div className="flex flex-wrap gap-4 text-sm underline">
              <button onClick={()=>setDraft(poseFor(museum,selected))}>Adjust Display</button>
              <button onClick={()=>setEdit(true)}>Edit story</button>
              <a href={urls[item.id]} download={item.name+".glb"}>Download GLB</a>
              {item.photo && <a href={urls[item.id+"-photo"]} target="_blank" rel="noreferrer">Original photo</a>}
              <button disabled={saving||(!displayed&&full)} onClick={()=>save(displayed?
                remove(museum,selected):place(museum,selected))}>
                {displayed?"Remove from shelf":full?"Shelf full":"Place on shelf"}</button>
              <button className="text-red-800" disabled={saving} onClick={()=>{
                if(confirm("Delete this object, its saved model and story from this browser?"))
                  save(remove(museum,selected,true),()=>navigate(tab));
              }}>Delete object</button>
            </div>
          </article>}
      </div>
    </> : tab==="Add an object" ? <>
      <h1 className="my-5 font-serif text-5xl">Object studio</h1>
      <Studio enabled={enabled} collect={collect} saving={saving}/>
    </> : <>
      <div className="my-6 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-serif text-5xl wrap-anywhere">{tab==="Shelf"?museum.title:tab}</h1>
        {tab==="Shelf" && <button className="text-sm underline" onClick={()=>{
          const title=prompt("Museum name",museum.title)?.trim();
          if(title) save({...museum,title:title.slice(0,80)});
        }}>Rename museum</button>}
      </div>
      {tab==="Shelf" && <>
        <div className="mb-4 flex flex-wrap items-center gap-4 text-sm">
          {layout ? <>
            <button className="rounded-full bg-[#25392f] px-5 py-2 text-white" disabled={saving}
              onClick={()=>save({...museum,placements:layout},()=>{setLayout(null);setSource(null)})}>Save layout</button>
            <button disabled={saving} onClick={()=>{setLayout(null);setSource(null)}}>Cancel</button>
            <span role="status">{source===null?"Select an object or its slot number.":"Choose + to move, another object to swap, or ✓ to deselect."}</span>
          </> : <button disabled={!museum.placements.length || saving} className="rounded-full border px-5 py-2 disabled:opacity-40"
              onClick={()=>setLayout(museum.placements)}>Edit Shelf</button>}
        </div>
        <section className="aspect-[1.45] max-h-[620px] overflow-hidden rounded-3xl bg-[radial-gradient(ellipse_at_top,#fff9e9,#dec3a4)]">
          <PreviewBoundary><Shelf source={source} pick={layout?pick:undefined} museum={layout?{...museum,placements:layout}:museum} urls={urls} open={id=>navigate("Shelf",id)}/></PreviewBoundary>
        </section>
        <p className="my-4 text-center text-sm">{museum.placements.length} / 12 on display · Drag to rotate · Scroll to zoom{!layout && " · Select an object to read its story"}</p>
      </>}
      <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {museum.items.map((obj,i)=>{
          const spot=(layout??museum.placements).find(p=>p.objectId===obj.id);
          if(tab==="Shelf"&&!spot) return null;
          return <button key={obj.id} onClick={()=>layout&&spot?pick(spot.slot):navigate(tab,obj.id)}
            className="rounded-2xl border border-black/10 bg-[#fffdf7] p-5 text-left wrap-anywhere hover:border-current">
            <span className="label">{i+1} · {spot?"Slot "+(spot.slot+1):"In library"}</span>
            <span className="mt-2 block font-serif text-2xl">{obj.name}</span>
            <span className="line-clamp-2 text-sm">{obj.story}</span>
          </button>;
        })}
        {(!museum.items.length || (tab==="Shelf"&&!museum.placements.length)) &&
          <button className="primary col-span-full" onClick={()=>navigate(museum.items.length?"Object Library":"Add an object")}>
            {museum.items.length?"Choose from your library":"Add your first object"}</button>}
      </div>
    </>}
  </>;
}

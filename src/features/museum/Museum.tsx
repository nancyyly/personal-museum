"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Studio, { PreviewBoundary } from "../studio/Studio";
import { DisplayControls, DragAngle } from "./Display";
import { move, remove, poseFor, updatePose, type Placement, type Pose, place, storage, type Exhibit, type Museum as Collection } from "./store";
import StoryForm from "./StoryForm";
import { Gallery } from "./Gallery";
import { useButtonSound } from "./gallerySound";
import { expandCurated, curatedCollection, emptyCollection, spaceKey, type SpaceId } from "./demo";
import { rowOf } from "./shelfPlacement";
import { SpacePicker } from "./SpacePicker";
import { readSpaces } from "./spaceDirectory";

const Viewer = dynamic(()=>import("../studio/Viewer"),{ssr:false});
type Tab = "Shelf" | "Object Library" | "Add an object";

function subscribeToSpace(change: () => void) {
  window.addEventListener("hashchange", change);
  return () => window.removeEventListener("hashchange", change);
}

function selectedSpace() {
  const hash = window.location.hash.slice(1);
  return readSpaces().find(space => space.id === hash)?.id ?? null;
}

export default function Museum({enabled}:{enabled:boolean}) {
  useButtonSound();
  const space = useSyncExternalStore(subscribeToSpace, selectedSpace, () => null);
  return space ? <Space key={space} id={space} enabled={enabled}/> : <SpacePicker/>;
}

function Space({id, enabled}: {id: SpaceId; enabled: boolean}) {
  const seed = id === "curated" ? curatedCollection : emptyCollection;
  const title = readSpaces().find(space => space.id === id)?.title ?? seed.title;
  const key = spaceKey(id);
  const taskKey = id === "previous" ? "museum.task" : `museum.task.${id}`;
  const [museum,setMuseum] = useState(seed);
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
  const [history,setHistory]=useState<Collection[]>([]);
  const [revision,setRevision]=useState(0);
  const [notice,setNotice]=useState("");

  const links = useRef<Record<string,string>>({});
  const active = useRef(false);
  const savingNow = useRef(false);
  function display(value:Collection) {
    const current=links.current;
    const next:Record<string,string>={};
    for (const obj of value.items) {
      next[obj.id]=current[obj.id] ?? (typeof obj.model === "string" ? obj.model : URL.createObjectURL(obj.model));
      const key=obj.id+"-photo";
      if(obj.photo) next[key]=current[key] ?? URL.createObjectURL(obj.photo);
    }
    for(const [key,url] of Object.entries(current)) if(!next[key] && url.startsWith("blob:")) URL.revokeObjectURL(url);
    links.current=next;
    setUrls(next);
    setMuseum(value);
  }
  useEffect(()=>{
    let mounted=true;
    active.current=true;
    window.scrollTo({top:0});
    storage(key, undefined, seed).then(async value=>{
      if(!mounted) return;
      const updated = id === "curated" ? expandCurated(value) : value;
      if (updated !== value) await storage(key, updated);
      if(!mounted) return;
      display(updated);
      setReady(true);
    }).catch(()=>{
      if(mounted) setError("Cannot access browser storage. Allow site data and reload.");
    });
    return ()=>{
      mounted=false;
      active.current=false;
      Object.values(links.current).forEach(link=>{
        if(link.startsWith("blob:")) URL.revokeObjectURL(link);
      });
      links.current={};
    };
  },[id, key, seed]);

  function navigate(to:Tab,id=""){
    setDraft(null);setLayout(null);setSource(null);
    setTab(to);select(id);setEdit(false);
    window.scrollTo({top:0,behavior:"smooth"});
  }
  async function save(next:Collection,after?:()=>void,record=true){
    if(savingNow.current || !ready) return false;
    savingNow.current=true;
    setSaving(true);setError("");
    try {
      await storage(key, next);
      if(active.current) {
        if(record){
          setHistory(old=>[...old.slice(-15),museum]);
        }
        display(next);after?.();
      }
      return true;
    } catch {
      if(active.current) setError("Could not save. Check free space and browser storage permissions.");
      return false;
    } finally {
      savingNow.current=false;
      if(active.current) setSaving(false);
    }
  }
  function undo(){
    const previous=history.at(-1);
    if(!previous || savingNow.current) return;
    void save(previous,()=>{
      setHistory(old=>old.slice(0,-1));
      setNotice("");
      setRevision(n=>n+1);
    },false);
  }
  function reset(){
    if(!confirm("Restore the original display? Added objects will stay in the library. Custom edits to the built-in pieces will reset.")) return;
    const extras=museum.items.filter(item=>!seed.items.some(o=>o.id===item.id));
    const storedPoses=Object.fromEntries(extras.map(item=>[item.id,poseFor(museum,item.id)]));
    void save({...seed,items:[...seed.items,...extras],storedPoses},()=>{
      setNotice("");
      setRevision(n=>n+1);
    });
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
    const next=place({...museum,items:[...museum.items,{...obj,collectedAt:obj.collectedAt ?? new Date().toISOString()}]},obj.id,pose,id === "curated" ? 0 : 5);
    return save(next,()=>{
      sessionStorage.removeItem(taskKey);
      navigate("Shelf");
    }).then(() => {});
  }

  return <>
    {tab !== "Shelf" && <header className="museum-header space-header">
      <nav className="gallery-breadcrumb" aria-label="Breadcrumb">
        <a href="#">My Museum</a><span aria-hidden="true">/</span>
        <h1><button onClick={() => navigate("Shelf")} disabled={saving}>{title}</button></h1>
      </nav>
      <nav aria-label="Space">
        <button disabled={!ready || saving} onClick={() => navigate("Object Library")}
          aria-current={tab === "Object Library" ? "page" : undefined}>Object Library</button>
        {tab === "Object Library" && <button disabled={!ready || saving}
          onClick={() => navigate("Add an object")}>+ Add an object</button>}
      </nav>
    </header>}
    {notice && <button className="fixed top-20 left-1/2 z-20 -translate-x-1/2 rounded-xl bg-white p-3" onClick={()=>setNotice("")}>{notice} ×</button>}
    {error && <p role="alert" className="mx-auto max-w-7xl p-4 text-red-800">{error}</p>}
    {tab === "Shelf" ? !ready && !error ? <p role="status" className="space-opening">Opening space…</p> :
      <Gallery key={revision} reset={reset} undo={undo} canUndo={history.length>0}
      onOverflow={ids=>{
        setNotice("No room left. Unplaced items are in Object Library.");
        void save(ids.reduce((value,id)=>remove(value,id),museum),undefined,false);
      }}
      title={title} ready={ready} saving={saving}
      notes={museum.items} placements={layout ?? museum.placements}
      urls={urls}
      bookOrder={museum.bookOrder}
      saveDetails={(objectId, details) => save({...museum,
        items: museum.items.map(obj => obj.id === objectId ? {...obj, ...details} : obj),
      })}
      saveBookOrder={bookOrder => save({...museum, bookOrder})}
      storedPoses={museum.storedPoses}
      manage={objectId => navigate("Object Library", objectId)}
      library={() => navigate("Object Library")}
      add={() => navigate("Add an object")}
      editLayout={() => {select(""); setDraft(null); setLayout(museum.placements);}}
      layoutEditing={!!layout}
      saveLayout={() => layout && save({...museum, placements: layout}, () => {setLayout(null); setSource(null);})}
      cancelLayout={() => {setLayout(null); setSource(null);}}
      source={source} pick={pick}
      commit={(placements,automatic) => save({...museum, placements},undefined,!automatic)}
    /> : <div className="museum-workspace">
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
          onSave={async details=>{await save({...museum,items:museum.items.map(o=>o.id===selected?{...o,...details}:o)},()=>setEdit(false));}}/> :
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
              <button disabled={saving} onClick={()=>save(displayed?
                remove(museum,selected):place(museum,selected))}>
                {displayed?"Remove from shelf":"Place on shelf"}</button>
              <button className="text-red-800" disabled={saving} onClick={()=>{
                if(confirm("Delete this object, its saved model and story from this browser?"))
                  save(remove(museum,selected,true),()=>navigate(tab));
              }}>Delete object</button>
            </div>
          </article>}
      </div>
    </> : tab==="Add an object" ? <>
      <h1 className="my-5 font-serif text-5xl">Object studio</h1>
      <Studio enabled={enabled} collect={collect} saving={saving} taskKey={taskKey}/>
    </> : <>
      <div className="my-6 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-serif text-5xl">Object Library</h1>
        <button className="text-sm underline" onClick={() => navigate("Shelf")}>View shelf</button>
      </div>
      <p className="mb-5 text-sm">Saved in this browser.</p>
      <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {museum.items.map(obj => {
          const spot = museum.placements.find(p => p.objectId === obj.id);
          return <button key={obj.id} onClick={() => navigate(tab, obj.id)}
            className="rounded-2xl border border-black/10 bg-[#fffdf7] p-5 text-left wrap-anywhere hover:border-current">
            <span className="label">{spot ? "Shelf " + (rowOf(spot.slot) + 1) : "In library"}</span>
            <span className="mt-2 block font-serif text-2xl">{obj.name}</span>
            <span className="line-clamp-2 text-sm">{obj.story}</span>
          </button>;
        })}
        {!museum.items.length && <button className="primary col-span-full" onClick={() => navigate("Add an object")}>Add your first object</button>}
      </div>
    </>}
    </div>}
  </>;
}

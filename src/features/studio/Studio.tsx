"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useState, type ReactNode } from "react";
import { DisplayControls, DragAngle } from "../museum/Display";
import { upright, type Pose } from "../museum/store";
import StoryForm from "../museum/StoryForm";
import type { Exhibit } from "../museum/store";
import Image from "next/image";

const angles = ["front", "left", "back", "right"] as const;
type Angle = typeof angles[number];

const Viewer = dynamic(() => import("./Viewer"), { ssr: false });

export class PreviewBoundary extends Component<{children:ReactNode}> {
  state = {failed:false};
  static getDerivedStateFromError() { return {failed:true}; }
  render() {
    return this.state.failed ? <p className="p-16">Could not render this model. Try another GLB or check WebGL.</p> : this.props.children;
  }
}

export default function Studio({enabled,collect,saving,taskKey}:{enabled:boolean;collect:(item:Exhibit,pose:Pose)=>Promise<void>;saving:boolean;taskKey:string}) {
  const pendingKey = taskKey === "museum.task" ? "museum.pending" : `${taskKey}.pending`;
  const [modelBlob,setModelBlob] = useState<Blob>();
  const [pose,setPose] = useState(upright);
  const [confirmed,setConfirmed] = useState(false);
  const [writing,setWriting] = useState(false);
  const [photos, setPhotos] = useState<Partial<Record<Angle, File>>>({});
  const file = photos.front;
  const [texture, setTexture] = useState(true);
  const [pbr, setPbr] = useState(true);
  const photoCount = Object.values(photos).filter(Boolean).length;
  const [photo,setPhoto] = useState("");
  const [url,setUrl] = useState("");
  const [localModel,setLocalModel] = useState<File>();
  const [preview,setPreview] = useState("");
  const [previewNote,setPreviewNote] = useState("");
  const [ticket,setTicket] = useState("");
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);
  const [paused,setPaused] = useState(false);
  const [uncertain,setUncertain] = useState(false);
  const [existing,setExisting] = useState("");
  const [checking,setChecking] = useState(false);
  const [diagnostic,setDiagnostic] = useState("");
  const [view,setView] = useState(0);

  useEffect(()=>{
    const saved = sessionStorage.getItem(taskKey);
    if (!saved && sessionStorage.getItem(pendingKey)) queueMicrotask(()=>setUncertain(true));
    if (saved) queueMicrotask(()=>setTicket(saved));
  },[taskKey,pendingKey]);
  useEffect(()=>()=>{if(photo) URL.revokeObjectURL(photo);},[photo]);

  useEffect(() => {
    const controller = new AbortController();
    let objectUrl = "";
    async function load() {
      setPreview("");
      setModelBlob(undefined);
      setPreviewNote("");
      if (!localModel && !(url && ticket)) return;
      setPreviewNote(localModel ? "Opening GLB…" : "Downloading preview…");
      try {
        let blob: Blob;
        if (localModel) {
          blob = localModel;
        } else {
          const response = await fetch("/api/generation", {
            method: "POST", headers: {"x-task": ticket, "x-preview":"glb"},
            signal: controller.signal,
          });
          if (!response.ok) throw new Error();
          blob = await response.blob();
        }
        const header = new DataView(await blob.slice(0,12).arrayBuffer());
        if (header.getUint32(0,true) !== 0x46546c67 || header.getUint32(4,true) !== 2 ||
            header.getUint32(8,true) !== blob.size) throw new Error();
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setPreview(objectUrl);
        setModelBlob(blob);
        setPreviewNote("");
      } catch {
        if (!controller.signal.aborted) setPreviewNote(localModel ?
          "Cannot open this file. Choose a complete GLB 2.0 file." :
          "Automatic preview failed. Choose Open local GLB and select the downloaded file.");
      }
    }
    load();
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [localModel, ticket, url]);

  useEffect(()=>{
    if (!ticket || paused) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function check(){
      try {
        const res = await fetch("/api/generation",{method:"POST",headers:{"x-task":ticket},signal:controller.signal});
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        if(data.url){
          setUrl(data.url);
          setMessage("Your model is ready. Download it before the link expires.");
          return;
        }
        setMessage("Tripo · " + data.status + (typeof data.progress==="number" ? " · "+data.progress+"%" : ""));
        timer=setTimeout(check,5000);
      } catch(e) {
        if(controller.signal.aborted) return;
        setPaused(true);
        setMessage(e instanceof Error ? e.message : "Unable to check task.");
      }
    }
    check();
    return ()=>{controller.abort(); clearTimeout(timer);};
  },[ticket,paused]);

  async function checkConnection(button: HTMLButtonElement) {
    const code = String(new FormData(button.form!).get("code")).trim();
    if (!/^[!-~]{16,}$/.test(code)) {
      setDiagnostic("Enter the studio access code first.");
      return;
    }
    setChecking(true);
    setDiagnostic("Checking Tripo balance…");
    try {
      const res = await fetch("/api/generation", {
        method:"POST", headers:{"x-studio-code":code,"x-check":"balance"},
        signal:AbortSignal.timeout(25000),
      });
      const data = await res.json();
      setDiagnostic(res.ok ? "Connected · " + data.balance + " credits available" +
        (data.frozen ? " · " + data.frozen + " reserved" : "") : data.error || "HTTP " + res.status);
    } catch {
      setDiagnostic("No response from the local server. Check Terminal.");
    } finally {
      setChecking(false);
    }
  }

  async function submit(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();
    const id = existing.trim();
    if(checking || busy || ticket || !enabled || (!id && (!file || uncertain))) return;
    const code = String(new FormData(event.currentTarget).get("code")).trim();
    if(!/^[!-~]{16,}$/.test(code)) {
      setMessage("Check the studio code. Paste only the value after the equals sign.");
      return;
    }
    if(!id && !window.confirm(`Send ${photoCount} photo(s) to Tripo to generate one 3D model? This uses Tripo credits.`)) return;
    setBusy(true);
    setMessage(id ? "Restoring task…" : "Submitting your photo…");
    let received = false;
    try {
      if (!id) sessionStorage.setItem(pendingKey,"1");
      const headers = new Headers({"x-studio-code":code});
      if(id) headers.set("x-resume-id",id);
      else headers.set("x-confirm","generate");
      const body = new FormData();
      for (const angle of angles) {
        const image = photos[angle];
        if (image) body.set(angle, image);
      }
      body.set("texture", String(texture));
      body.set("pbr", String(texture && pbr));
      const res = await fetch("/api/generation",{method:"POST",body:id ? undefined : body, headers});
      const data = await res.json().catch(()=>null);
      if(!res.ok || !data?.ticket){
        if(!id && (!data?.error || data.uncertain)) setUncertain(true);
        else if(!id) sessionStorage.removeItem(pendingKey);
        setMessage(data?.error || "Unexpected server response (HTTP "+res.status+").");
        return;
      }
      received = true;
      setLocalModel(undefined);
      setTicket(data.ticket);
      setUncertain(false);
      sessionStorage.setItem(taskKey,data.ticket);
      sessionStorage.removeItem(pendingKey);
      setMessage("Checking generation status…");
    } catch {
      if (received) setMessage("Task received. Keep this tab open because local storage is unavailable.");
      else if (id) setMessage("Could not restore task. Check the local server and task ID.");
      else {
        setUncertain(true);
        setMessage("Lost connection or browser storage unavailable. Submission unconfirmed.");
      }
    } finally {setBusy(false);}
  }

  return <div className={`grid gap-6 pb-10 lg:grid-cols-[2fr_3fr] ${writing ? "studio-editing" : ""}`}>
    {writing && modelBlob ? <StoryForm saving={saving} cancel={()=>setWriting(false)}
      onSave={details=>collect({...details,id:crypto.randomUUID(),model:modelBlob,photo:localModel?undefined:file},pose)}/> :
    <form onSubmit={submit} className="flex flex-col gap-5 rounded-3xl border border-black/10 bg-[#fffdf7] p-6 sm:p-8">
      <h2 className="font-serif text-3xl">Source photos</h2>
      <p className="text-sm">Start with a front photo. Add up to three angles of the same object for more complete geometry. PNG or JPG, up to 4 MB each.</p>
      <div className="grid grid-cols-2 gap-3">
        {angles.map(angle => <div key={angle} className="min-w-0">
          <label className="relative flex min-h-24 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-[#998574] bg-[#f3ecdf] p-2 text-center focus-within:ring-2 focus-within:ring-[#806850]">
            {angle === "front" && photo && <Image src={photo} alt="" width={72} height={62} unoptimized className="mb-1 max-h-14 object-contain"/>}
            <strong className="capitalize">{angle}{angle === "front" ? " *" : ""}</strong>
            <span className="max-w-full truncate text-xs">{photos[angle]?.name ?? "Choose photo"}</span>
            <input aria-label={`Choose ${angle} photo`} type="file" accept="image/png,image/jpeg" disabled={busy||!!ticket}
              className="absolute inset-0 w-full cursor-pointer opacity-0" onChange={event => {
                const selected = event.target.files?.[0];
                event.target.value = "";
                if (!selected) return;
                if (!["image/png","image/jpeg"].includes(selected.type) || selected.size > 4194304 || !selected.size) {
                  setMessage("Choose a PNG or JPEG up to 4 MB."); return;
                }
                setPhotos(previous => ({...previous, [angle]: selected}));
                if (angle === "front") setPhoto(URL.createObjectURL(selected));
                setMessage("");
              }}/>
          </label>
          {photos[angle] && <button type="button" disabled={busy||!!ticket} className="mt-1 text-xs underline"
            onClick={() => {
              setPhotos(previous => ({...previous,[angle]:undefined}));
              if (angle === "front") setPhoto("");
            }}>Remove {angle} photo</button>}
        </div>)}
      </div>
      <fieldset disabled={busy || !!ticket} className="grid gap-2 rounded-lg border border-[#99857466] p-3 text-sm">
        <legend className="px-1 font-semibold">Tripo capabilities</legend>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          <span className={photoCount <= 1 ? "font-bold" : ""}>Image to 3D</span>
          <span className={photoCount > 1 ? "font-bold" : ""}>Multi-view to 3D</span>
        </div>
        <label><input type="checkbox" checked={texture} onChange={event => setTexture(event.target.checked)}/> Texture generation</label>
        <label><input type="checkbox" checked={texture && pbr} disabled={!texture} onChange={event => setPbr(event.target.checked)}/> PBR materials</label>
      </fieldset>
      {!ticket && (enabled ? <input required type="password" name="code" placeholder="Studio access code" aria-label="Studio access code" className="rounded-xl border border-black/20 p-3"/> :
        <p className="text-sm text-[#8e482b]">Preview only. Tripo generation is disabled. Selected photos stay on this device.</p>)}
      {!ticket && enabled && <div>
        <button type="button" className="underline disabled:opacity-50" disabled={busy || checking}
          onClick={e=>checkConnection(e.currentTarget)}>Check Tripo connection</button>
        <p className="mt-1 text-xs">Balance only · No photo upload or generation</p>
        <p role="status" className="mt-2 text-sm font-semibold empty:hidden">{diagnostic}</p>
      </div>}
      {!ticket && enabled && <>
        {uncertain && <div className="text-sm text-[#8e482b]">
          Check your Tripo history before submitting again. If a task exists, use its ID below.
          <button type="button" className="mt-2 underline" onClick={()=>{
            sessionStorage.removeItem(pendingKey);setUncertain(false);setMessage("");
          }}>I checked Tripo and found no task</button>
        </div>}
        <input aria-label="Existing Tripo task ID" placeholder="Existing Tripo task ID (optional)"
          className="rounded-xl border border-black/20 p-3" value={existing} disabled={busy}
          pattern="[a-zA-Z0-9_\-]{1,128}" onChange={e=>setExisting(e.target.value.trim())}/>
      </>}
      {!ticket && <button className="primary" disabled={checking||busy||!enabled||(!existing && (!file||uncertain))}>
        {busy?"Working…":existing?"Resume task · No new generation":"Generate 3D model"}
      </button>}
      <div role="status" className="rounded-xl bg-[#f9ead4] p-4 text-sm font-semibold text-[#653d20] empty:hidden">{message}</div>
      {paused && <button type="button" className="primary" onClick={()=>setPaused(false)}>Check again</button>}
      {url && <a href={url} target="_blank" rel="noreferrer" className="primary">Download GLB ↗</a>}
      {(paused||url) && <button type="button" onClick={()=>{
        sessionStorage.removeItem(taskKey);setLocalModel(undefined);setTicket("");setExisting("");setUrl("");setMessage("");setPaused(false);setPhoto("");setPhotos({});
      }}>Clear preview and start over</button>}
    </form>}
    <section>
      {!writing && <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
        <label className="relative cursor-pointer rounded-full border px-4 py-2 focus-within:ring-2">
          Open local GLB
          <input aria-label="Open local GLB" type="file" accept=".glb" className="absolute inset-0 w-full cursor-pointer opacity-0"
            onChange={event=>{
              const model = event.target.files?.[0];
              if (model) setLocalModel(model);
              event.target.value = "";
            }}/>
        </label>
        {localModel ? <button className="underline" onClick={()=>setLocalModel(undefined)}>Close local model</button>
          : <span>Preview a download without generating again.</span>}
      </div>}
      {modelBlob && !writing && <button className="primary mb-4 w-full" disabled={busy} onClick={()=>{setWriting(true);setPose(upright);setConfirmed(false)}}>Add a story &amp; collect</button>}
      <div className="studio-preview relative h-[440px] overflow-hidden rounded-3xl sm:h-[560px]">
      {previewNote ? <p role="status" className="grid h-full place-items-center px-10 text-center">{previewNote}</p> :
        <PreviewBoundary key={preview+view}><Viewer url={preview} locked={writing} pose={writing?pose:undefined}/></PreviewBoundary>}
      {writing ? (!confirmed && <DragAngle pose={pose} change={setPose}/>) : <>
      <div className="pointer-events-none absolute inset-x-6 top-6 flex items-center justify-between">
        <span className="label rounded-full bg-white/65 px-4 py-2">{localModel?"Local GLB":url?"Generated model":"Sample · Blue vase"}</span>
        <button className="pointer-events-auto rounded-full bg-white/65 px-4 py-2 text-sm" onClick={()=>setView(view+1)}>↺ Reset view</button>
      </div>
      <p className="pointer-events-none absolute inset-x-0 bottom-6 text-center text-sm">Drag to rotate · Scroll or pinch to zoom</p></>}
      </div>
      {writing && <div className="mt-3 grid gap-3">
        <fieldset className="studio-palette">
          <legend>Object color</legend>
          <button type="button" aria-pressed={!pose.tint} onClick={() => setPose(current => ({...current, tint: undefined}))}>Original</button>
          {([["Rose", "#f3b9bb"], ["Amber", "#efc48c"], ["Sage", "#b7c9a5"], ["Slate", "#aebed7"]] as const).map(([name, color]) =>
            <button type="button" key={color} className="studio-swatch" style={{backgroundColor: color}}
              aria-label={name} title={name} aria-pressed={pose.tint === color}
              onClick={() => setPose(current => ({...current, tint: color}))}/>)}
          <label className="studio-custom-color">Custom <input aria-label="Custom object color" type="color" value={pose.tint ?? "#ffffff"}
            onChange={event => setPose({...pose, tint: event.target.value})}/></label>
        </fieldset>
        {!confirmed && <DisplayControls pose={pose} change={next => setPose({...next, tint: pose.tint})}/>}
        <button type="button" className="primary" onClick={()=>setConfirmed(!confirmed)}>
          {confirmed?"✓ Display angle set · Edit angle":"Set as display angle"}
        </button>
      </div>}
    </section>
  </div>;
}

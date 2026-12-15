import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { PreviewBoundary } from "../studio/Studio";
import { useGallerySound } from "./gallerySound";
import type { ShelfControls } from "./ShelfInteraction";
import { ObjectBook, orderedExhibits } from "./ObjectBook";
import { ShelfNote } from "./ShelfNote";
import { upright, type SaveDetails, type Exhibit, type Placement, type Pose } from "./store";

const Shelf = dynamic(() => import("./Shelf"), {ssr: false});

type Props = {
  title: string;
  undo:()=>void;
  reset:()=>void;
  canUndo:boolean;
  onOverflow:(ids:string[])=>void;
  ready: boolean;
  saving: boolean;
  notes: Exhibit[];
  placements: Placement[];
  urls: Record<string, string>;
  bookOrder?: string[];
  saveBookOrder: (order: string[]) => Promise<boolean>;
  storedPoses?: Record<string, Pose>;
  saveDetails: SaveDetails;
  manage: (id: string) => void;
  library: () => void;
  add: () => void;
  rename?: () => void;
  editLayout: () => void;
  layoutEditing: boolean;
  saveLayout: () => void;
  cancelLayout: () => void;
  source: number | null;
  pick: (slot: number) => void;
  commit: (placements: Placement[],automatic?:boolean) => Promise<boolean>;
};

export function Gallery({
  title, undo, reset, canUndo, onOverflow, ready, saving, notes, placements, urls, bookOrder, saveBookOrder, storedPoses, saveDetails, manage, library, add,
  rename, editLayout, layoutEditing, saveLayout, cancelLayout, source, pick, commit,
}: Props) {
  const [view, setView] = useState({angle: .17});
  const [target, setTarget] = useState("");
  const [hover,setHover]=useState("");
  const [draft,setDraft]=useState<Placement|null>(null);
  const pending=useRef<Placement|null>(null);
  const lastTap=useRef({id:"",time:0});
  const hoverTimer=useRef(0);
  const [leaf, setLeaf] = useState("");
  const [panel, setPanel] = useState<"settings" | "objects" | null>(null);
  const [clean, setClean] = useState(false);
  const [contact, setContact] = useState(false);
  const [handling, setHandling] = useState(false);
  const commands = useRef<ShelfControls | null>(null);
  const contactTimer = useRef<number>(0);
  const objectButton = useRef<HTMLButtonElement>(null);
  const settingsButton = useRef<HTMLButtonElement>(null);
  const objectsButton = useRef<HTMLButtonElement>(null);
  const toolbar = useRef<HTMLDivElement>(null);
  const {muted, mute, play} = useGallerySound();
  const names = Object.fromEntries(notes.map(note => [note.id, note.name]));
  const shown = placements.flatMap(spot => {
    const note = notes.find(item => item.id === spot.objectId);
    return note ? [note] : [];
  });
  const active = shown.find(note => note.id === (target||hover));
  const pose = draft?.pose ?? placements.find(p=>p.objectId===target)?.pose ?? upright;
  function hoverPiece(id:string) {
    window.clearTimeout(hoverTimer.current);
    if(!id) setHover("");
    else hoverTimer.current=window.setTimeout(()=>setHover(id),220);
  }
  function closeNote(){
    setTarget("");hoverPiece("");
    lastTap.current={id:"",time:0};
  }
  function selectPiece(id:string){
    const time=performance.now();
    if(lastTap.current.id===id && time-lastTap.current.time<380) openBook(id);
    else {setTarget(id);play("note");}
    lastTap.current={id,time};
  }
  function previewPose(id:string,value:Pose) {
    const next=commands.current?.adjust(id,value);
    if(!next) {
      if(!contact) showContact();
      return;
    }
    pending.current=next;
    setDraft(next);
  }
  function finishPose(save:boolean) {
    const next=pending.current;
    pending.current=null;
    if(next && save) {
      void commit(placements.map(p=>p.objectId===next.objectId?next:p)).finally(()=>setDraft(null));
    } else setDraft(null);
  }
  const bookItems = orderedExhibits(notes, bookOrder);
  const current = bookItems.find(item => item.id === leaf);

  function openBook(id: string) {
    setTarget(id);
    setPanel(null);
    setLeaf(id);
    play("note");
  }

  function closeBook() {
    setLeaf("");
    requestAnimationFrame(() => objectButton.current?.focus({preventScroll:true}));
  }

  function showContact() {
    setContact(true);
    play("contact");
    window.clearTimeout(contactTimer.current);
    contactTimer.current = window.setTimeout(() => setContact(false), 650);
  }

  useEffect(() => () => {window.clearTimeout(contactTimer.current);window.clearTimeout(hoverTimer.current);}, []);

  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (current) return;
      if ((event.metaKey||event.ctrlKey) && !event.shiftKey && event.key.toLowerCase()==="z" &&
          !(event.target instanceof HTMLElement && event.target.closest("textarea,input,[contenteditable]"))) {
        event.preventDefault();
        if(canUndo && !saving && !handling && !layoutEditing && !draft) undo();
        return;
      }
      if(event.key !== "Escape") return;
      if (clean) setClean(false);
      else if (panel) {
        setPanel(null);
        (panel === "settings" ? settingsButton : objectsButton).current?.focus();
      } else if (layoutEditing && !saving) cancelLayout();
      else {setTarget("");setHover("");}
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [cancelLayout, clean, current, layoutEditing, panel, saving, undo, canUndo, handling, draft]);

  useEffect(() => {
    if (!panel) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !toolbar.current?.contains(event.target)) setPanel(null);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [panel]);

  return <section className="gallery" data-clean={clean} data-contact={contact} aria-label={`${title} gallery`}>
    <div className="gallery-stage" data-testid="shelf-stage">
      <PreviewBoundary>
        <Shelf onOverflow={onOverflow} focusId={active?.id??""} onHover={hoverPiece}
          onPinch={(id,size,stage)=>{
            if(stage==="move") previewPose(id,{...(placements.find(p=>p.objectId===id)?.pose??upright),size:Math.max(1,size)});
            else finishPose(stage==="save");
          }}
          placements={draft?placements.map(p=>p.objectId===draft.objectId?draft:p):placements} urls={urls} names={names} view={view} commands={commands}
          clean={clean} busy={!ready || saving} arranging={layoutEditing} source={source}
          onOpen={selectPiece} onEdit={id => id?setTarget(id):closeNote()} onContact={showContact}
          onSlot={pick} onCommit={commit} onHandling={setHandling}/>
      </PreviewBoundary>
    </div>

    {active && !handling && !panel && !layoutEditing && !clean && !current &&
      <ShelfNote key={active.id} item={active} expanded={!!target} disabled={saving}
        pose={pose} close={closeNote} read={()=>openBook(active.id)}
        adjust={value=>previewPose(active.id,value)} finish={finishPose}/>}
    <div className="gallery-header" ref={toolbar}>
      <div className="space-breadcrumb">
        <a className="space-back" href="#"><span aria-hidden="true">←</span> My Museum</a>
        <span className="space-divider" aria-hidden="true"/>
        <h1>{title}</h1>
      </div>
      <div className="gallery-header-actions">
        {shown.length > 0 && <button className="gallery-small-button" ref={objectsButton} type="button"
          aria-expanded={panel === "objects"} aria-controls={panel === "objects" ? "gallery-objects" : undefined}
          onClick={() => setPanel(panel === "objects" ? null : "objects")}>Objects</button>}
        <button className="gallery-icon-button" ref={settingsButton} type="button" aria-label="Settings"
          aria-expanded={panel === "settings"} aria-controls={panel === "settings" ? "gallery-settings" : undefined}
          onClick={() => setPanel(panel === "settings" ? null : "settings")}><span aria-hidden="true">⚙</span></button>
      </div>
      {panel === "settings" && <section id="gallery-settings" className="gallery-popover" aria-label="Settings">
        <label className="gallery-mute"><input type="checkbox" checked={muted} onChange={event => mute(event.target.checked)}/> Mute sounds</label>
        <button onClick={() => {setView({angle: 0}); setPanel(null);}}>Front view</button>
        <button onClick={() => {setClean(true); setPanel(null);}} disabled={layoutEditing}>Clean view</button>
        <button onClick={library} disabled={!ready || saving}>Object Library</button>
        {shown.length > 0 && <button disabled={!ready || saving || layoutEditing} onClick={() => {setPanel(null); closeNote(); editLayout();}}>Move between shelves</button>}
        <button disabled={!canUndo||saving||handling||layoutEditing} onClick={undo}>Undo ⌘Z</button>
        <button disabled={saving||handling||layoutEditing} onClick={reset}>Reset Museum</button>
        {rename && <button onClick={rename} disabled={!ready || saving}>Rename museum</button>}
      </section>}
      {panel === "objects" && <section id="gallery-objects" className="gallery-popover" aria-label="Objects on display">
        {shown.map(note => <button key={note.id} onClick={() => openBook(note.id)}>
          {note.name}<span aria-hidden="true">↗</span>
        </button>)}
      </section>}
    </div>

    {!shown.length && !layoutEditing && ready && <button className="gallery-first" onClick={add}>
      Add your first object <span aria-hidden="true">→</span>
    </button>}

    <div className="gallery-footer">
      {layoutEditing ? <div className="gallery-layout">
        <p role="status">{source === null ? "Select an object or slot." : "Choose a slot to move or swap."}</p>
        <button disabled={saving} onClick={saveLayout}>Save layout</button>
        <button disabled={saving} onClick={cancelLayout}>Cancel</button>
      </div> : <>
        {contact && <div role="status" className="sr-only">Shelf boundary reached</div>}
        <div className="gallery-views" role="group" aria-label="Gallery view">
          <button type="button" aria-pressed={!current} onClick={closeBook}>Shelf view</button>
          <button type="button" ref={objectButton} aria-pressed={!!current} disabled={!bookItems.length}
            onClick={() => {if (bookItems.length) openBook(target||bookItems[0].id);}}>
            Object view
          </button>
        </div>
      </>}
      <button className="gallery-add" onClick={add} disabled={!ready || saving || handling}><span aria-hidden="true">+</span> Add object</button>
    </div>
    {current && <ObjectBook title={title} items={bookItems} current={current} urls={urls}
      poseFor={id => placements.find(item => item.objectId === id)?.pose ?? storedPoses?.[id]}
      saving={saving} close={closeBook} saveDetails={saveDetails} manage={manage} saveOrder={saveBookOrder}
      select={setLeaf} onPageTurn={() => play("page")}/>}
    {clean && <button className="gallery-clean-exit" onClick={() => setClean(false)}>Exit clean view</button>}
  </section>;
}

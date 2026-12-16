import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from "react";
import type { SpaceId } from "./demo";
import { deleteSpace, initialSpaces, readSpaces, saveSpace } from "./spaceDirectory";

import { isPaperStyle, paperStyleKey, paperStyles, readPaperStyle, type PaperStyle } from "./paperStyle";

export function SpacePicker() {
  const [paperStyle, setPaperStyle] = useState<PaperStyle>("default");

  const [paperMenuOpen, setPaperMenuOpen] = useState(false);
  const paperControl = useRef<HTMLDivElement>(null);
  const paperButton = useRef<HTMLButtonElement>(null);
  const glow = useRef<HTMLDivElement>(null);

  function moveGlow(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== "mouse" || !glow.current) return;
    glow.current.style.setProperty("--glow-x", `${event.clientX}px`);
    glow.current.style.setProperty("--glow-y", `${event.clientY}px`);
    glow.current.dataset.active = "true";
  }

  function closePaperMenu() {
    setPaperMenuOpen(false);
    paperButton.current?.focus();
  }

  useEffect(() => {
    if (!paperMenuOpen) return;
    function dismiss(event: globalThis.PointerEvent) {
      if (event.target instanceof Node && !paperControl.current?.contains(event.target)) {
        setPaperMenuOpen(false);
      }
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") closePaperMenu();
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [paperMenuOpen]);

  function changePaperStyle(value: string) {
    if (!isPaperStyle(value)) return;
    setPaperStyle(value);
    closePaperMenu();
    try { localStorage.setItem(paperStyleKey, value); } catch { /* Session choice remains available. */ }
  }

  const [spaces, setSpaces] = useState(initialSpaces);
  const [editing, setEditing] = useState<SpaceId | "new" | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [managing, setManaging] = useState(false);
  const [deleting, setDeleting] = useState<SpaceId | null>(null);
  const [busy, setBusy] = useState(false);
  async function remove(id: SpaceId) {
    setBusy(true);
    setError("");
    try {
      setSpaces(await deleteSpace(id));
      setDeleting(null);
    } catch {
      setError("Could not delete the space. Check your browser’s site data settings.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    const refresh = () => {
      setSpaces(readSpaces());
      setPaperStyle(readPaperStyle());
    };
    refresh();
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);

  function edit(id: SpaceId | "new", title = "") {
    setError("");
    setDeleting(null);
    setName(title);
    setEditing(id);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = name.trim();
    if (!editing || !title) {
      setError("Enter a space name.");
      return;
    }
    try {
      setSpaces(saveSpace(title, editing === "new" ? undefined : editing));
      setEditing(null);
      setError("");
    } catch {
      setError("Could not save the space. Check your browser’s site data settings.");
    }
  }

  const editor = <form className="space-name-form" onSubmit={submit}>
    <label htmlFor="space-name">{editing === "new" ? "New space name" : "Space name"}</label>
    <input id="space-name" autoFocus required maxLength={80} value={name}
      onChange={event => setName(event.target.value)}
      onKeyDown={event => { if (event.key === "Escape") setEditing(null); }} />
    <div>
      <button type="submit">{editing === "new" ? "Create space" : "Save name"}</button>
      <button type="button" onClick={() => setEditing(null)}>Cancel</button>
    </div>
    {error && <p role="alert">{error}</p>}
  </form>;

  return <section className="space-picker museum-paper-surface" data-paper={paperStyle} aria-labelledby="museum-title"
    onPointerMove={moveGlow} onPointerLeave={() => { glow.current?.removeAttribute("data-active"); }}>
    <div ref={glow} className="space-pointer-glow" aria-hidden="true"/>
    <div className="space-picker-inner">
      <h1 id="museum-title">My Museum</h1>
      <nav className="space-directory" aria-label="Spaces">
        <ul>
          {spaces.map(space => <li key={space.id}>
            {editing === space.id ? editor : deleting === space.id ? <div className="space-name-form">
              <p>Delete “{space.title}” and its collection from this browser?</p>
              <div>
                <button type="button" disabled={busy} onClick={() => void remove(space.id)}>Delete space</button>
                <button type="button" disabled={busy} onClick={() => { setDeleting(null); setError(""); }}>Cancel</button>
              </div>
              {error && <p role="alert">{error}</p>}
            </div> : <div className="space-entry">
              <a className="space-link" href={`#${space.id}`}>
                <span>{space.title}</span><span className="space-arrow" aria-hidden="true">→</span>
              </a>
              {managing && <div className="space-entry-actions">
                <button type="button" disabled={busy} onClick={() => edit(space.id, space.title)}
                  aria-label={`Rename ${space.title}`}>Rename</button>
                <button type="button" disabled={busy} onClick={() => {
                  setError("");
                  setEditing(null);
                  setDeleting(space.id);
                }} aria-label={`Delete ${space.title}`}>Delete</button>
              </div>}
            </div>}
          </li>)}
        </ul>
      </nav>
      <div className="space-directory-actions">
        <button type="button" className="space-add" disabled={busy} onClick={() => edit("new")}>+ Add a space</button>
        {spaces.length > 0 && <button type="button" className="space-add" disabled={busy} onClick={() => {
          setManaging(!managing);
          setEditing(null);
          setDeleting(null);
          setError("");
        }}>{managing ? "Done" : "Edit"}</button>}
      </div>
      {editing === "new" && editor}
    </div>
    <div className="paper-style-control" ref={paperControl}>
      <button ref={paperButton} type="button" className="paper-style-trigger"
        aria-expanded={paperMenuOpen} aria-controls={paperMenuOpen ? "museum-paper-options" : undefined}
        onClick={() => setPaperMenuOpen(open => !open)}>
        Paper style <span aria-hidden="true">{paperMenuOpen ? "−" : "+"}</span>
      </button>
      {paperMenuOpen && <div className="paper-style-options" id="museum-paper-options" aria-label="Paper styles" role="group">
        {Object.entries(paperStyles).map(([id, label]) =>
          <button key={id} type="button" aria-pressed={id === paperStyle} onClick={() => changePaperStyle(id)}>
            {label}{id === paperStyle && <span aria-hidden="true">✓</span>}
          </button>)}
      </div>}
    </div>
  </section>;
}

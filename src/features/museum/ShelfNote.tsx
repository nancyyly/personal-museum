import type { Exhibit } from "./store";

type Props = {
  item: Exhibit;
  expanded: boolean;
  close: () => void;
  read: () => void;
};

const exhibitCaptions: Record<string, string> = {
  dinosaur: "A little dinosaur folded from paper.",
  plush: "A soft yellow plush charm with floppy ears and a tiny hanging loop.",
  train: "A miniature CRH-380A high-speed train.",
  cupcake: "A piggy bank shaped like a cupcake.",
};

export function ShelfNote({item, expanded, close, read}: Props) {
  const intro = item.story.trim() || item.gratitude.trim() ||
    [item.date, item.location].filter(Boolean).join(" · ") ||
    exhibitCaptions[item.id];

  return <aside className="shelf-note" data-expanded={expanded} aria-label={item.name}>
    <strong>{item.name}</strong>
    {expanded && <>
      <button type="button" className="note-close" aria-label="Close note" onClick={close}>×</button>
      {intro && <p>{intro}</p>}
      <button type="button" className="note-read" onClick={read}>Read more <span aria-hidden="true">→</span></button>
    </>}
  </aside>;
}

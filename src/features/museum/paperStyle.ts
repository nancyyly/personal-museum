export const paperStyles = {
  default: "Default",
  speckled: "Speckled white",
  ribbed: "Ribbed paper",
  fiber: "Plant fiber",
  handmade: "Handmade pulp",
} as const;
export type PaperStyle = keyof typeof paperStyles;
export const paperStyleKey = "personal-museum.paper-style";

export function isPaperStyle(value: string | null): value is PaperStyle {
  return value !== null && Object.hasOwn(paperStyles, value);
}

export function readPaperStyle(): PaperStyle {
  try {
    const saved = localStorage.getItem(paperStyleKey);
    return isPaperStyle(saved) ? saved : "default";
  } catch {
    return "default";
  }
}

import { storage } from "./store";
import { curatedCollection, spaceKey, type SpaceId } from "./demo";

type SpaceEntry = {id: SpaceId; title: string};
const directoryKey = "personal-museum.spaces";
const defaultSpace: SpaceEntry = {id: "curated", title: curatedCollection.title};
const customId = /^custom-[\da-f-]{36}$/i;

export function readSpaces(): SpaceEntry[] {
  try {
    const entries: unknown = JSON.parse(localStorage.getItem(directoryKey) ?? "null");
    if (!Array.isArray(entries)) return [defaultSpace];
    const valid = entries.filter((entry): entry is SpaceEntry =>
      entry && typeof entry.title === "string" && entry.title.trim().length > 0 &&
      (entry.id === "curated" || (typeof entry.id === "string" && customId.test(entry.id))));
    return valid;
  } catch {
    return [defaultSpace];
  }
}

export function saveSpace(title: string, id?: SpaceId) {
  const spaces = readSpaces();
  const next: SpaceEntry[] = id
    ? spaces.map(space => space.id === id ? {...space, title} : space)
    : [...spaces, {id: `custom-${crypto.randomUUID()}`, title}];
  localStorage.setItem(directoryKey, JSON.stringify(next));
  return next;
}

export function initialSpaces() {
  return [defaultSpace];
}

export async function deleteSpace(id: SpaceId) {
  await storage(spaceKey(id), null);
  const next = readSpaces().filter(space => space.id !== id);
  localStorage.setItem(directoryKey, JSON.stringify(next));
  return next;
}

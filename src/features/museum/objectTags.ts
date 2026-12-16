export function tagKey(tag: string) {
  return tag.normalize("NFC").toLowerCase();
}

export function readObjectTags(value = "") {
  const unique = new Map<string, string>();
  for (const part of value.split(/[,，、]/)) {
    const tag = part.trim();
    const key = tagKey(tag);
    if (tag && !unique.has(key)) unique.set(key, tag);
  }
  return [...unique.values()];
}

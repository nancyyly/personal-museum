import type { Details, Museum } from "./store";

const letter: Details = {
  name: "The Letter B",
  date: "June 2024",
  location: "Guangzhou",
  tags: "Home, Leaving",
  story: "I found this little B while packing up my room. I was trying to fit everything into two suitcases, and somehow this made the cut. It had been on my windowsill so long that my new desk felt a little more like mine once I put it there.",
  gratitude: "I’m grateful I had a room that felt so much like mine.",
};

const tree: Details = {
  name: "The Money Tree",
  date: "September 2026",
  location: "Los Angeles",
  tags: "Friendship, New beginnings",
  story: "A friend gave me this when we were both figuring out college and how much everything cost. She shook it before handing it to me and told me to try my luck. It still sits on my desk, and I still shake it sometimes.",
  gratitude: "Thanks for making a stressful week funny.",
};

const oldSamples = {
  "letter-b": {
    name: "The letter B",
    story: "A small wooden B with pale edges. In the original photo, sunlight comes through both openings and gives the letter a much longer shadow than you might expect.",
  },
  "money-plant": {
    name: "The money tree",
    story: "Three gold dollar signs are stitched down the soft green stalk. This little money tree sits in a fuzzy pot stitched with the word “Shake.” A small good-luck charm with a sense of humor.",
  },
};

export function refreshCuratedDetails(collection: Museum): Museum {
  return {...collection, items: collection.items.map(item => {
    if (item.id !== "letter-b" && item.id !== "money-plant") return item;
    const old = oldSamples[item.id];
    if (item.name !== old.name && item.story !== old.story) return item;
    const entry = item.id === "letter-b" ? letter : tree;
    return {
      ...item,
      name: item.name === old.name ? entry.name : item.name,
      story: item.story === old.story ? entry.story : item.story,
      date: item.date || entry.date,
      location: item.location || entry.location,
      tags: item.tags || entry.tags,
      gratitude: item.gratitude || entry.gratitude,
    };
  })};
}

export const curatedCollection: Museum = {
  title: "Curated Space",
  items: [
    {id: "letter-b", model: "/exhibits/letter-b.glb", ...letter},
    {id: "money-plant", model: "/exhibits/plush-money-plant.glb", ...tree},
  ],
  placements: [
    {objectId: "letter-b", slot: 5, pose: {yaw: 273, tilt: 0, size: 116}},
    {objectId: "money-plant", slot: 6, pose: {yaw: 277, tilt: 0, size: 119}},
  ],
};

export type SpaceId = "curated" | "empty" | "previous";
export const emptyCollection: Museum = {title: "Empty Space", items: [], placements: []};

export function spaceKey(space: SpaceId) {
  if (space === "previous") return "museum";
  return `space:${space}` as const;
}

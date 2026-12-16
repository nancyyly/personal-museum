import type { Details, Museum, Placement } from "./store";

const curatedStories: Record<string, Pick<Details, "name" | "date" | "story" | "gratitude">> = {
  dinosaur: {
    name: "The VIPKid Dragon",
    date: "August 15, 2020",
    story: "I got this paper dragon by redeeming rewards on VIPKid, an online English learning platform that was incredibly popular when I was in elementary school. I remember sitting in front of my computer, talking to teachers from the other side of the world, collecting stars, and looking forward to redeeming little gifts. Some of those teachers made learning English something I genuinely enjoyed rather than another school assignment. After China's Double Reduction policy in 2021, those lessons became a thing of the past. The dragon takes up quite a bit of space in my room, and I've considered throwing it away more than once, but somehow I never do. It reminds me of a little chapter of my childhood that I can no longer return to.",
    gratitude: "I'm grateful for the teachers who made the world feel a little bigger when I was a child, and for the curiosity and excitement I felt every time I logged into a lesson. This little paper dragon holds memories of a time I didn't realize I would miss.",
  },
  "money-plant": {
    name: "The Money Tree",
    date: "September 20, 2025",
    story: "This money tree was a birthday gift from a friend. We had been through some disagreements before my birthday, and things between us had become a little complicated. After receiving this gift, we finally had an honest conversation, cleared up our misunderstandings, and found our way back to each other. Although a money tree traditionally symbolizes wealth and good fortune, to me, this one represents something more personal: a friendship that was worth repairing and a second chance to understand each other.",
    gratitude: "I'm grateful that we were both willing to communicate rather than let our friendship fade away. I'm happy that we became friends again, and this little tree reminds me that meaningful relationships don't have to be perfect to be worth keeping.",
  },
  "letter-b": {
    name: "A Piece of My Middle School",
    date: "June 25, 2023",
    story: "This is a three-dimensional letter B that I somehow managed to pry off the main wall of my middle school, where the school's name and logo were displayed. It's probably one of the most ridiculous souvenirs I own. There wasn't any particularly profound reason behind taking it—I just thought it was funny. But over time, this random letter became a surprisingly personal keepsake. Every time I look at it, I'm reminded of my middle school years, the silly things we did, and the little moments that made school life memorable.",
    gratitude: "I'm grateful for those carefree years when something as insignificant as a letter B could bring me so much amusement. Not every meaningful object needs a meaningful origin. Sometimes, a little absurdity is worth preserving, too.",
  },
  train: {
    name: "The Fuxing Bullet Train",
    date: "August 12, 2017",
    story: "I bought this miniature Fuxing high-speed train while traveling by train during elementary school. Back then, I didn't quite understand that I could simply say no when someone came around selling things on the train. So somehow, I ended up bringing this little model home. Looking back, I find the whole experience quite funny. It reminds me of how innocent and clueless I was as a child, when even an ordinary train journey could turn into a small adventure.",
    gratitude: "I'm grateful for the innocence and curiosity of my childhood, and for these seemingly insignificant experiences that have become amusing memories over time. I'm glad this little impulsive purchase has stayed with me for so many years.",
  },
  cupcake: {
    name: "My Little Cupcake Bank",
    date: "July 20, 2015",
    story: "My older cousin brought this cupcake-shaped piggy bank back from Switzerland when I was in elementary school. I immediately fell in love with its colorful sprinkles, strawberries, and adorable design. It made saving money feel less like something adults told me to do and more like a fun little ritual. I enjoyed putting my spare coins into it and watching my savings gradually grow. What started as a cute souvenir from another country ended up helping me develop a habit that has stayed with me as I grew older.",
    gratitude: "I'm grateful that my cousin thought of me while traveling abroad. This little cupcake reminds me that even a simple gift can have a lasting influence on someone's life, in ways the person giving it might never have imagined.",
  },
  plush: {
    name: "A Little Sunshine from Afar",
    date: "September 20, 2024",
    story: "This little yellow plush keychain was a birthday gift mailed to me by one of my middle school friends after we had started high school in different places. Although we no longer saw each other every day and had begun living quite different lives, she still remembered my birthday and took the time to send me something. Receiving this gift made me realize that I still had a place in her life, even when I was no longer physically there. Its cheerful little face always reminds me of the warmth of our friendship.",
    gratitude: "I'm grateful for the friends who continue to think of me even when our lives take us in different directions. Growing apart geographically doesn't necessarily mean growing apart emotionally. I'm grateful that she still made an effort to keep our friendship alive.",
  },
  crane: {
    name: "A Paper Crane",
    date: "Feb 22, 2025",
    story: "I found this little origami crane at a restaurant in Tokyo Tower during my trip to Japan. It was attached to the menu with a small message inviting customers to take it home. I found this gesture unexpectedly charming. Someone had taken the time to fold a beautiful piece of patterned paper simply to brighten a stranger's day. It wasn't something I had planned to collect, but it ended up becoming one of my favorite little souvenirs from the trip.",
    gratitude: "I'm grateful for the thoughtfulness of strangers and the small, unexpected moments of joy that make traveling so memorable. This paper crane reminds me that kindness doesn't have to be grand or expensive. Sometimes, a simple piece of folded paper is enough to make someone smile.",
  },
};

const additions = [
  {id:"dinosaur", slot:1, yaw:288, size:114},
  {id:"plush", slot:2, yaw:0, size:116},
  {id:"train", slot:9, yaw:12, size:145},
  {id:"cupcake", slot:10, yaw:0, size:108},
  {id:"crane", slot:3, yaw:0, size:85},
];

// Merge once into older curated displays. Subsequent removals stay removed.
export function expandCurated(collection: Museum): Museum {
  if ((collection.curatedVersion ?? 0) >= 2) return collection;
  const items = collection.items.map(item => curatedStories[item.id] ? {...item, ...curatedStories[item.id]} : item);
  const placements = [...collection.placements];
  for (const {id, slot, yaw, size} of collection.curatedVersion ? additions.filter(item => item.id === "crane") : additions) {
    if (items.some(item => item.id === id)) continue;
    items.push({id, model: `/exhibits/${id}.glb`, location:"", tags:"", ...curatedStories[id]});
    const pose = {yaw, tilt:0, size};
    const available = (candidate: number) => !placements.some((p: Placement) =>
      p.slot === candidate || (Math.floor((p.slot % 12)/4) === Math.floor(candidate/4) &&
        Math.abs((p.position?.x ?? (p.slot % 4 - 1.5)*2.05) - (candidate % 4 - 1.5)*2.05) < 1.85));
    const target = [slot, ...Array.from({length:12}, (_, i) => i)].find(available);
    if (target !== undefined) placements.push({objectId:id, slot:target, pose});
  }
  return {...collection, curatedVersion:2, items, placements};
}

export const curatedCollection: Museum = expandCurated({
  title: "Curated Space",
  items: [
    {id: "letter-b", model: "/exhibits/letter-b.glb", location: "", tags: "", ...curatedStories["letter-b"]},
    {id: "money-plant", model: "/exhibits/plush-money-plant.glb", location: "", tags: "", ...curatedStories["money-plant"]},
  ],
  placements: [
    {objectId: "letter-b", slot: 5, pose: {yaw: 273, tilt: 0, size: 116}},
    {objectId: "money-plant", slot: 6, pose: {yaw: 277, tilt: 0, size: 119}},
  ],
});

export type SpaceId = "curated" | "empty" | "previous" | `custom-${string}`;
export const emptyCollection: Museum = {title: "Empty Space", items: [], placements: []};

export function spaceKey(space: SpaceId) {
  if (space === "previous") return "museum";
  return `space:${space}` as const;
}

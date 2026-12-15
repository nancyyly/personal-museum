# Personal Museum

People keep objects because of the memories attached to them. Personal Museum will let someone photograph a keepsake, preserve its story alongside a textured 3D model, and revisit it in a personal virtual space.

## P0 experience and acceptance criteria

1. A signed-in owner selects a photograph of one object. Invalid files produce an actionable error before submission.
2. The server submits the image to Tripo after user confirmation. Show real pending, success and failure states. Avoid duplicate submissions on refresh.
3. The owner can inspect the textured model from multiple angles and enter a title and story.
4. Saving stores the model in durable Supabase Storage and records its owner, asset reference and metadata in the Object Library. The entry survives reload and is private by default.
5. A predefined shelf displays saved models. Selecting one opens its saved story. Revisiting the shelf makes no generation requests.

## Data ownership

An Object owns the model reference and story. A Placement references an Object and a destination, with a slot or position, rotation and scale. Moving or removing a Placement leaves the Object intact. Collections and shares reference Objects directly. A shared gratitude message belongs to the share.

## Boundaries

Only a static landing page is in the foundation. P0 excludes social sharing, room-wide placement, generated rooms and rewards. See [the roadmap](ROADMAP.md) for later priorities.

## Studio milestone

Before accounts are integrated, private testers use a shared studio code for paid submissions. The public preview uses a labeled procedural vase. Photo selection alone never submits a task. A confirmed task replaces the sample only when Tripo returns a model URL. The temporary download is separate from future library persistence.

## Museum preview

My Museum opens on a space picker. Curated Space starts with two bundled pieces, the letter B and the plush money tree, and object notes. Empty Space starts without any pieces and opens the existing studio from Add your first object. Both use the three-row shelf and save their own stories and placements in separate IndexedDB records. A pre-existing browser collection stays at its original storage key and is accessible under Open previous collection. The picker exposes Add a space as an entry to the import space. Connect to friends is marked Coming soon.

Shelf view shows the full cabinet. Drag the space around a piece to turn the bounded camera. Object view opens the space's collection book. Tap a piece to open its spread directly. Each page holds one record with a horizontal 360-degree GLB viewer, details and story. Each spread holds up to two objects. Drag a paper edge or lower corner to curl it toward the spine. Releasing before the midpoint returns the paper to its starting position. Previous and Next spread, index tabs, and left and right arrow keys use the same turn. A committed turn is the only turn that plays paper sound. Dragging the model only rotates that object. Contents saves each space's book order independently from placements. Close the book or press Escape to return to the same shelf camera. A compact settings panel contains the sound preference, front view, Object Library, and clean recording view.

Each collected object requires a name. Acquired date, location, tags, story and gratitude are optional. New imports record when they were added to the collection. Existing records display the added date when available. The library retains off-shelf objects. A saved model can be downloaded without submitting a new task. The curated objects use simplified copies of the supplied GLBs and their original textures. Local imports keep the full GLB.

The local preview stores binary models and metadata in IndexedDB, scoped to a browser profile and origin. It provides no account isolation or sync. Do not use it as the only copy of an asset.

## Display and placement

During collection, drag the preview or use rotation (0–360°), tilt (±45°) and size (50–130%) controls. Set as display angle locks the preview until edited. Saving the story stores the current settings. Adjust Display previews updates on the shelf and saves them independently of the original GLB. The fitted model rests on the board at the lowest point of its rotated geometry, with a contact shadow in the slot. Removing an exhibit from the shelf preserves the last pose for its next placement. Existing exhibits default to upright at 100%.

Drag a piece within a board or move it vertically to another board with a free slot. Neighboring objects slide slightly when space permits. Full boards reject the move. Save all affected positions together on release. Pointer cancellation restores the original positions. The separate Move between shelves panel still supports explicit swaps.

Hover shows the object title. Select the object for a short note, drag the rotation or size handle, or use arrow keys with a focused handle. Pinch from the object to resize. Double-click or choose Read more for the original book. Close with ×, Escape or empty space. The gallery keeps the mute and clean recording controls.

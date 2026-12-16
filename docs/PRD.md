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

My Museum opens on a space picker. Curated Space starts with six bundled pieces and object notes. The original letter B and plush money tree retain their middle shelf positions. Paper Dinosaur and Yellow Plush sit above them, with the CRH-380A Train and Cupcake Piggy Bank below. The demo keeps the other spaces hidden. Connect to friends is marked Coming soon.

Shelf view shows the full cabinet. Drag the space around a piece to turn the bounded camera. Object archive presents overlapping exhibit cards in a horizontal rail. Each card carries its own object information. Tap a piece to open its record directly. The selected record contains a rotatable GLB, details, Story and Gratitude. Previous, Next and the left or right arrow keys select adjacent objects. The visible Object index opens any card and supports drag and keyboard reordering. It saves each space's record order independently from placements. Select a tag to filter the cards and index. Reordering filtered objects preserves the positions of objects outside the filter. Close the archive or press Escape to return to the same shelf camera. A compact settings panel contains the sound preference, front view, Object Library, and clean recording view.

Each collected object requires a name. Acquired date, location, tags, story and gratitude are optional. New imports record when they were added to the collection. Existing records display the added date when available. The library retains off-shelf objects. A saved model can be downloaded without submitting a new task. The curated objects use simplified copies of the supplied GLBs and their original textures. Local imports keep the full GLB.

The local preview stores binary models and metadata in IndexedDB, scoped to a browser profile and origin. It provides no account isolation or sync. Do not use it as the only copy of an asset.

## Display and placement

During collection, drag the preview or use rotation (0–360°), tilt (±45°) and size (limited by the shelf geometry) controls. Set as display angle locks the preview until edited. Saving the story stores the current settings. Adjust Display previews updates on the shelf and saves them independently of the original GLB. The fitted model rests on the board at the lowest point of its rotated geometry, with a contact shadow in the slot. Removing an exhibit from the shelf preserves the last pose for its next placement. Existing exhibits default to upright at 100%.

Drag a piece within a board or move vertically to another board with enough physical space. Neighboring objects slide slightly when space permits. Full boards reject the move. Save all affected positions together on release. Pointer cancellation restores the original positions. The separate Move between shelves panel still supports explicit swaps.

Hover shows the object title. Select the object for a short note, drag the rotation or size handle, or use arrow keys with a focused handle. Pinch from the object to resize. Double-click or choose Read more to open its archive record. Close with ×, Escape or empty space. The gallery keeps the mute and clean recording controls.

## Single-space demo

The My Museum directory links directly to #curated. This edition exposes only one curated space, with local imports and the object archive. The empty-space and legacy data remain untouched. Hover and pinch to scale, or scroll horizontally to rotate, including during a drag. Vertical scrolling alone does not adjust objects. Touch limits use the measured geometry. Positions are continuous within each board. Legacy slot labels retain their original meaning for loading old layouts.

Undo uses the last 16 saved states in the current visit. Reset Museum restores built-in objects and moves added objects to the library. It never requests generation. User accounts and additional GLBs are deferred.

## Shelf rotation and archive editing

Horizontal primary mouse drags rotate a piece. Shift-drag moves it, and a vertical start preserves cross-row dragging. The gesture locks after the drag threshold. Each selected record has Edit details. The form supports adding and removing custom tags. Saving updates the stored exhibit and keeps the record open. Cancel discards the draft. Arrow keys inside the editor stay within the form.

### Museum directory

The homepage lists the curated gallery and named spaces created in this browser. A new space opens with an empty shelf and its own local object library. Renaming changes the directory label and gallery heading while the space URL and collection stay linked to the same ID.

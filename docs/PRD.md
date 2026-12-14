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

Only a static landing page is in the foundation. P0 excludes social sharing, free placement, generated rooms and rewards. See [the roadmap](ROADMAP.md) for later priorities.

## Studio milestone

Before accounts are integrated, private testers use a shared studio code for paid submissions. The public preview uses a labeled procedural vase. Photo selection alone never submits a task. A confirmed task replaces the sample only when Tripo returns a model URL. The temporary download is separate from future library persistence.

## Museum preview

The warm wooden shelf has three rows of four slots. The visitor can rotate it within a small arc, zoom, or select an exhibit to read the story. Each object requires a name. Date, location, tags, story and gratitude are optional. The library retains off-shelf objects. A saved model can be downloaded without submitting a new task.

The local preview stores binary models and metadata in IndexedDB, scoped to a browser profile and origin. It provides no account isolation or sync. Do not use it as the only copy of an asset.

## Display and placement

During collection, drag the preview or use rotation (0–360°), tilt (±45°) and size (50–130%) controls. Set as display angle locks the preview until edited. Saving the story stores the current settings. Adjust Display edits them later, independently of the original GLB. Removing an exhibit from the shelf preserves the last pose for its next placement. Existing exhibits default to upright at 100%.

Edit Shelf uses two selections. Pick an occupied slot, then an empty slot to move or another occupied slot to swap. Save layout commits the draft, and Cancel discards it. No generation call is involved.

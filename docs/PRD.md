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

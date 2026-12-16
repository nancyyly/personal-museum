# Personal Museum roadmap

## Phase 1 · Foundation

Set up Next.js App Router, strict TypeScript, Tailwind, ESLint, Three.js, React Three Fiber and Drei. Confirm a static homepage runs without credentials. Exit when installation, lint, type checking, production build and homepage smoke test pass.

## Phase 2 · P0 (in progress)

First increment implemented locally: photo selection, code-gated submission, status polling, GLB preview and download. Live Tripo generation and GLB download succeeded. Three.js parsed the downloaded model and its embedded textures. Local GLB preview confirmed. Browser-local library, optional gratitude, editable stories and a 12-slot 3D shelf are implemented. Browser interaction checks and Supabase persistence remain pending.

- Establish Supabase authentication, private storage and owner access rules. Validate photo uploads.
- Add server-side Tripo generation, task status and textured preview. Obtain separate approval before paid calls.
- Persist Objects and stories in the library. Verify retrieval after refresh.
- Render a predefined shelf using separate Placements. Verify story selection and asset reuse. Prepare for Vercel deployment.

## P1 · Organization and sharing

Plan conversational AI refinement with version comparison, preservation of the original model and explicit confirmation before paid changes. Verify provider capabilities first.

Add themed collection books, individual object shares with personalized gratitude messages, and a predefined explorable room with move, rotate and scale controls.

## P2 · Generated spaces

Generate explorable rooms from real room photos or text descriptions. Reuse existing Objects.

## Future

Explore shelf customization, coins, milestone rewards and unlockable decorations, wall art, colors and furniture.

### Phase 2 display controls

Implemented browser-local pose editing at collection and in details, plus draft shelf moves and swaps. Geometry fit tested on the dinosaur in the handoff build.

### Hackathon gallery

The My Museum picker opens Curated Space or Empty Space. The curated shelf uses the letter B and plush money tree with notes. The separate import space starts empty and saves imports and layout locally. Existing browser collections are available through their own entry. Both spaces support board-constrained drag, yaw adjustments, an open collection book with a 360-degree model viewer and per-space page order, shelf camera restoration, and clean recording. The book uses two object records per spread and supports reversible edge and corner drag with animated paper curl. The book cover remains future work. Gallery action sounds have a mute setting. Account, cloud and friends features remain queued after the hackathon demo.

### Lyra shelf interaction pass

Based on Winnie’s winnie/handoff at 4cf22b7. The lyra/shelf-studio branch adds shelf notes, gesture controls and bounded pushes. Free movement between boards coexists with the existing slot swap panel. Test touch gestures and desktop pointer behavior on actual devices before recording. No change to paid generation or account configuration.

### Single-space demo pass

The original My Museum directory shows one curated shelf for the demo. Gesture changes, continuous placement, undo and reset are implemented. Test trackpad input on the presentation Mac. Return to empty personal spaces for the production version.

### Six-object Curated Space

The Object View demo uses a fixed book with two GLB records per spread. Buttons and arrow keys switch directly. Dragging a page edge previews the turn and switches on release. Inline edits retain the current spread. The experimental paper curl is kept in the source for a later pass. Check all three spreads and the six models on the presentation device. Add owner-approved stories for the four new pieces, then test adding a seventh GLB, saving, refreshing and undoing a reset. Follow with private cloud persistence and revocable single-object gratitude links.

### Hackathon submission visuals

The gallery uses a serif room title with the original warm wood cabinet and framing. The book pairs a borderless model plate with compact details, then sets Story and Gratitude in reading order. Page actions sit in the footer, and the paper darkens in the inner margins.

The shelf backdrop uses a warm gray-lilac distance, amber light across the foreground, and shadows on the same floor plane as the cabinet feet. The cabinet and objects continue to render live.

### Object archive prototype

The archive uses overlapping exhibit cards. The selected card contains the live GLB and the full exhibit text. A white index stays visible to the right on desktop and stacks below the cards on narrow displays. Drag a grip or press Up or Down on it to reorder the objects. Object order and edits use the collection's existing storage.

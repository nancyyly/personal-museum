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

Implemented browser-local pose editing at collection and in details, plus draft shelf moves and swaps. Geometry fit tested on the dinosaur. Browser interaction verification and cloud sync remain open.

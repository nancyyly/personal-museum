# Personal Museum engineering guide

- Read docs/PRD.md and docs/ROADMAP.md before changes. Work in small increments, preserve existing behavior and update documentation after each major feature. Wait for explicit user authorization before starting Phase 2.
- Use Next.js App Router, strict TypeScript and Tailwind. Keep routes in src/app. Add src/features/<domain> for feature code, src/components for reused UI and src/lib/server for private integrations as needed. Use @/ imports for src.
- Default to Server Components. Isolate interactive React Three Fiber and Drei scenes in client components. Keep Objects independent of Placements and reuse existing assets.
- Use npm. Minimize dependencies and include the generated package-lock.json with dependency changes. Run npm run check and smoke-test affected routes. Report blocked checks accurately.
- Never commit credentials. Keep local values in .env.local and only blank placeholders in .env.example. Never expose secrets through client code, public variables, logs or responses. Keep Tripo and privileged Supabase access server-side.
- Never call paid APIs without explicit permission. Never fabricate successful responses. Clearly label and isolate any mock functionality.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

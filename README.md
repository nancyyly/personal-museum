# Personal Museum

Use Node.js 24 LTS (recommended) and npm. Run these commands from the project root for initial setup.

```sh
npm install
npm run check
npm run dev
```

Open http://localhost:3000 and confirm the Personal Museum heading and exhibition notice appear. No environment variables are required. Keep the generated package-lock.json in Git and use npm ci for subsequent clean installs.

The check script runs lint, typecheck and production build in order. After a successful build, npm start serves the production app.

See [product requirements](docs/PRD.md), [roadmap](docs/ROADMAP.md) and [development instructions](AGENTS.md).

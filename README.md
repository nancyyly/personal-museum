# Personal Museum

**A little museum for the things we keep.**

Built by Winnie and Lyra for the UCLA Tripo AI Hackathon, **Gratitude in Every Dimension**, in the **Tripo API Challenge** track.

Personal Museum turns a photograph of a keepsake into a textured 3D object that can sit on a virtual shelf alongside its story. The Curated Space includes seven keepsakes and their original stories and gratitude notes.

![Personal Museum experience architecture](docs/architecture.png)

## Run the demo

Use Node.js 24 LTS or later and npm.

```sh
npm ci
npm run build
npm start -- --hostname 127.0.0.1 --port 3117
```

Open [Curated Space](http://127.0.0.1:3117/#curated) or start at [My Museum](http://127.0.0.1:3117/). The repository includes the display assets. Browsing and local GLB import work without credentials.

- **My Museum** lets you create, rename and open spaces. Choose **Curated Space** for the seven-piece exhibit, or create a space to try the import flow on an empty shelf.
- **Shelf View** lets you explore the display, move objects and open their notes.
- **Object Archive** provides a rotatable 3D view, acquired date, story and gratitude note for each keepsake.
- **Object Studio** imports local GLBs and supports single-photo or multi-angle Tripo generation when configured. Preview the model, adjust its color and orientation, and add its story before saving it to your museum.

Collections and edits use browser-local storage. Use the same browser profile, host and port to revisit them. **Settings → Mute sounds** controls the interaction audio. The button click uses Kenney's CC0 Glass 006 from [Interface Sounds](https://kenney.nl/assets/interface-sounds).

## Configure Tripo generation

Copy `.env.example` to `.env.local` if needed and set `TRIPO_API_KEY` and `STUDIO_ACCESS_CODE`. Choose a Studio code at least 16 characters long, then restart the app. Enter the Studio code in Object Studio. **Check Tripo connection** reads available credits.

Upload one front photo for Image to 3D, or add left, back and right views for Multi-view to 3D. Each image may be a PNG or JPEG up to 4 MB. Texture and PBR options are available before confirming generation. The server handles credentials, file uploads and task status. Confirmed generation uses Tripo credits. Download the completed GLB while its signed URL is valid.

## Verify and continue development

```sh
npm run check
node --test tests/*.test.mjs
```

See [product notes](docs/PRD.md), [roadmap](docs/ROADMAP.md) and [handoff history](HANDOFF.md).

# RatioCAD API Demo

English | [简体中文](README.zh-CN.md)

A zero-dependency integration demo for the [RatioCAD](https://demo.ratiocad.com/) API — **upload CAD models, parse geometry, run DFM (Design for Manufacturability) checks, and embed an interactive 3D viewer** on your own website.

**What you can build with it:** 3D-printing quoting systems, CAD file upload & analysis pipelines, web-based 3D preview for e-commerce / PLM / PDM, manufacturability feedback for part designers — anything that needs to **read CAD geometry in the browser without a local CAD kernel**.

Supported formats: **STEP (.stp/.step) · IGES (.igs/.iges) · STL · 3MF · OBJ · PLY · GLB/glTF**

## Screenshots

| Upload & parse (live progress + 3D viewer) | Thumbnail gallery |
|---|---|
| ![Upload and parse](docs/screenshots/upload-result.png) | ![Thumbnail gallery](docs/screenshots/gallery.png) |
| **Parse results** (geometry metrics + DFM checks) | **Gallery preview dialog** (interactive 3D) |
| ![Parse results](docs/screenshots/dfm-detail.png) | ![Gallery preview dialog](docs/screenshots/gallery-preview.png) |

**Slice estimate** (FDM print weight for quoting — print parameters in, estimated weight out):

![Slice estimate](docs/screenshots/slice.png)

**iframe embed configuration** (URL params + locale + live preview):

![iframe embed configuration](docs/screenshots/embed.png)

## Features

| Capability | Details |
|---|---|
| **CAD file parsing** | Upload STEP/IGES/STL/3MF/OBJ/PLY/GLB → volume, bounding box, surface area, triangle count, watertightness, flat-bottom area, and more |
| **DFM checks** | Rule sets per manufacturing process — FDM / SLA / SLS 3D printing, CNC machining, injection molding, sheet metal — with wall-thickness, hole-diameter, overhang, enclosed-cavity, draft-angle, undercut rules and compatible-material thresholds |
| **Real-time progress** | Lightweight polling endpoint: per-stage labels (tessellation → GLB export → DFM → thumbnail), ETA, parallel multi-task tracking |
| **Thumbnails** | Server-rendered PNG of any parsed model |
| **Embeddable 3D viewer** | One `<iframe>` — orbit, measure, section, thickness heatmap, exploded meshes, orthographic view, screenshot; `postMessage` ready/error events; UI slimming via URL params; CDN-cached GLB for instant repeat previews |
| **Secure by design** | API key stays in your backend; the demo's Node proxy mirrors the recommended production architecture |
| **Zero dependencies** | Node ≥ 20 built-ins only — one `server.mjs`, no `npm install` |

Four pages simulate a realistic third-party integration (e.g. a 3D-printing quoting system):

| Page | What it demonstrates |
|---|---|
| **Upload & Parse** (`/`) | Multipart upload → **real-time progress** (1 s polling, per-stage labels, ETA) → geometry metrics, DFM check summary, thumbnail, unified 3D preview. Submit several files back-to-back and track them in parallel. |
| **Slice Estimate** (`/slice.html`) | FDM print weight estimation for weight-based quoting: upload a model with print parameters (material, infill, walls, layer height) → estimated weight (shell + infill + support × material density). Repeat files reuse the cached result via file hash. |
| **iframe Embed Config** (`/embed.html`) | Embedding the RatioCAD viewer on a third-party site with one iframe: URL params (`hide_meta`, `hide_toolbar`, `hide_tools`, `locale`), height control, and the `postMessage` events (`viewer:ready` / `viewer:error`). |
| **Thumbnail Gallery** (`/gallery.html`) | An order/model list built from your own parsed tasks: PNG thumbnails, click-to-preview dialog with poster pre-paint, iframe pool + serial preloading + LRU eviction. |

## Quick start

Requirements: **Node.js >= 20** (uses built-in `fetch`, no npm packages — no `npm install` needed).

<details>
<summary>Don't have Node.js yet?</summary>

1. Download the **LTS** installer (≥ 20) from [nodejs.org](https://nodejs.org/) and install it (the default options are fine).
2. Verify in a terminal:

   ```bash
   node -v    # should print v20.x or newer
   ```
</details>

```bash
git clone https://github.com/RatioCAD/ratiocad-api-demo.git
cd ratiocad-api-demo
cp .env.example .env      # then edit .env and paste your API key
node server.mjs           # or: npm start
```

Open http://localhost:8123 and upload a STEP / IGES / STL / 3MF / OBJ / PLY / GLB file — a small `sample-cube.stl` is bundled in the repo for a quick test.

## Configuration

| Variable | Default | Description |
|---|---|---|
| `PORT` | `8123` | Port the demo server listens on (loopback only) |
| `UPSTREAM` | `https://ratiocad.com` | RatioCAD API base URL (hosted API or your own deployment) |
| `API_KEY` | — | **Required.** Your RatioCAD API key. Kept server-side only — the Node proxy injects it, the browser never sees it |
| `VIEWER_ORIGIN` | `https://ratiocad.com` | Origin of the 3D viewer loaded inside preview iframes |

> The demo server mirrors the recommended production architecture: **your backend holds the API key** and proxies requests, so keys are never exposed in browser code and CORS is a non-issue.

## API endpoints used

| Endpoint | Purpose |
|---|---|
| `POST /api/v1/upload?process=…&material=…&with_glb=true` | Upload a model and create a parse task |
| `GET /api/v1/task/{id}/progress` | Lightweight real-time progress: `{progress, stage, message, eta_seconds, done}` — poll every ~1 s |
| `GET /api/v1/task/{id}` | Full task result (geometry metrics + DFM checks) once `done=true` |
| `GET /api/v1/task/{id}/thumbnail` | PNG thumbnail of the model |
| `POST /api/v1/task/{id}/share` | Create (idempotently) an anonymous share **token** for embedding the viewer |
| `GET /api/v1/tasks` | Paginated list of your tasks (drives the gallery page) |
| `GET /api/v1/rules` | Available DFM processes and compatible materials |
| `POST /api/v1/slice` | FDM slice estimate: multipart upload (or `file_hash` to skip re-upload) + print parameters → estimated print weight; cached results return instantly |
| `GET /api/v1/slice/{id}` | Poll a slice estimate until `status` is `success` / `failed`, then read the result |
| `DELETE /api/v1/task/{id}` | Delete a task |

Progress `stage` codes, in order: `queued → started → file_ready → geometry_load → tessellate → glb_export → dfm_check → thickness_map → thumbnail → done`.

## Embedding the 3D viewer on your site

```html
<iframe
  src="https://ratiocad.com/embed.html?token={token}&embed=1&locale=en-US"
  allow="fullscreen"
  width="100%" height="720" style="border:0;border-radius:10px;">
</iframe>
```

- Get `{token}` from your backend via `POST /api/v1/task/{task_id}/share` (idempotent with sliding expiry — the same task always yields the same token).
- `allow="fullscreen"` is required for the in-viewer fullscreen button to work.
- Slim down the UI with `hide_meta=1`, `hide_toolbar=1`, or `hide_tools=fullscreen,measure,…` (tool keys: `material/clay/heatmap/wireframe/edges/section/measure/meshes/ortho/view/reset/settings/screenshot/fullscreen`).
- Listen for `viewer:ready` / `viewer:error` `postMessage` events to know when the model has rendered (see `/embed.html` for a live example).
- In production the embed GLB is served from a CDN edge cache — repeat previews of the same token open instantly.

## Project layout

```
demo/
├── server.mjs          # zero-dependency Node server: static files + API proxy (injects X-API-Key)
├── public/
│   ├── index.html      # upload → real-time progress → results → 3D preview
│   ├── slice.html      # FDM slice estimate (weight for quoting)
│   ├── embed.html      # iframe embed config + postMessage events
│   └── gallery.html    # thumbnail grid + preview dialog (iframe pool, preloading, LRU)
├── .env.example        # configuration template
└── package.json        # `npm start` convenience; no dependencies
```

## Links

- Website: **https://ratiocad.com**
- API docs: **https://docs.ratiocad.com**
- Support & feedback: questions or suggestions? Contact **info@ratiocad.com**
- Get an API key: sign up at https://ratiocad.com and create one in your dashboard

## License

[MIT](LICENSE) © RatioCAD

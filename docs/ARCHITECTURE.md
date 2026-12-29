# Architecture

NexaMap is plain JavaScript (no framework or bundler for the app code) built
on Leaflet, Turf, proj4js, Esri Leaflet and shpjs. One frontend runs in two
hosts: an Electron desktop app and a browser web app.

```text
electron-app/
  main.js            Electron main process: window, menus, file dialogs and
                     file access (IPC handlers), map assistant calls
  preload.js         The only bridge from the page to the main process
                     (window.electronAPI)
  path-grants.js     Tracks which files and folders the user has chosen
  renderer/          The app page: index.html, renderer.js (UI and most app
                     logic), styles.css
shared/
  core/              Code shared by both hosts: app state, map setup and
                     basemaps, file import (GeoJSON, shapefile, ArcGIS REST),
                     coordinate systems (crs.js), project serialization
  platform/          Platform adapters with one interface (platform-types.js):
                     desktop-platform.js (wraps electronAPI) and
                     web-platform.js (browser downloads/uploads, HTTP API)
  ui/                Shared dialog helpers
web-app/
  index.html         The web page; loads the same renderer and shared code
  auth.js            Sign-in UI
  build.js           Copies the page and its files into dist/web
server-api/
  server.js          HTTP API for the web app: accounts and sessions,
                     OAuth (Google, LinkedIn), map assistant proxy
  auth.js            Account rules and password hashing
  store.js           SQLite database for accounts and sessions
  connectors/        Experimental cloud data connector library (not wired in)
tests/               Unit tests, run with `npm test`
e2e/                 End-to-end tests of the release checklist, run with
                     `npm run e2e`
```

## How the pieces fit

- **Host selection**: `renderer.js` asks for the desktop adapter when
  `window.electronAPI` exists and the web adapter otherwise. Everything that
  touches files, dialogs or the network goes through the adapter.
- **Scripts**: the page loads classic `<script>` files in a fixed order; the
  shared modules attach themselves to `window.NexaMapCore` (and
  `window.NexaMapPlatforms`). Modules covered by tests also export through
  `module.exports`.
- **Data model**: each layer holds its GeoJSON in EPSG:4326. Files are
  reprojected on load (`shared/core/crs.js`), and Leaflet draws the
  longitude/latitude directly. ArcGIS REST layers are drawn by Esri Leaflet;
  their features are also fetched as GeoJSON for selection.
- **Projects** are JSON files that embed each layer's GeoJSON, symbology and
  labels (`shared/core/project-io.js`).

## Security boundaries

- Desktop: the page runs sandboxed with context isolation, no Node.js access
  and a strict Content-Security-Policy. Map libraries are bundled. The main
  process answers IPC only from the app's own page and only touches files the
  user chose in a native dialog (or confirms in a native prompt).
- Web: the API requires JSON request bodies (CSRF protection), limits their
  size, rate-limits sign-in and the assistant, and restricts CORS to
  configured origins.

## Build and release

- Desktop installers are built by electron-builder (configuration in
  `electron-app/package.json`); `shared/` is shipped next to the app archive.
- The web build copies the page and every file it references into `dist/web`
  (`web-app/build.js`).
- GitHub Actions run the tests, a packaging check and a web build on every
  pull request (`.github/workflows/ci.yml`) and build installers for tags
  (`.github/workflows/release.yml`).

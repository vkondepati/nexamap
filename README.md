# NexaMap

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![CI](https://github.com/vkondepati/nexamap/actions/workflows/ci.yml/badge.svg)](https://github.com/vkondepati/nexamap/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/vkondepati/nexamap?include_prereleases)](https://github.com/vkondepati/nexamap/releases)

NexaMap is an open-source GIS viewer for the desktop (Windows, macOS, Linux)
and the browser. Open GeoJSON files, shapefiles and ArcGIS REST layers, style
and label them, edit features and attributes, run buffer and select-by-location
analysis, and save the whole workspace as a project.

> **Status: 1.0 release candidate.** NexaMap is usable but young. Please
> report problems before the final release. See [CHANGELOG.md](CHANGELOG.md) for what
> the current release includes and its known limitations.

![NexaMap showing a map with a layer of cities](docs/images/map.png)

New here? Start with the [getting-started guide](docs/GETTING_STARTED.md).

## Features

- **Data sources**: GeoJSON; shapefiles (zipped, or `.shp` with sidecar files);
  ArcGIS REST MapServer and FeatureServer layers (read-only).
- **Coordinate systems**: EPSG:4326, EPSG:3857, EPSG:2154, EPSG:25832 and
  EPSG:32633 source data, reprojected on load. A CRS declared in a GeoJSON
  file is picked up automatically.
- **Map**: basemaps, layer list with visibility and draw order, symbology for
  points, lines and polygons, labels.
- **Attributes**: attribute table with editing, charts, CSV export.
- **Editing**: draw points, lines and polygons, move points, delete, snapping,
  undo/redo, save to GeoJSON.
- **Selection and analysis**: select by click, rectangle, polygon or line;
  buffer; select by location (intersects, contains, within, touches, shared
  boundary).
- **Projects and export**: save and reopen workspaces; export the map to PDF.
- **Map assistant** (optional): ask questions about the loaded layers using
  your own OpenAI API key.

Not supported yet: KML, GeoPackage, CSV point import, WMS/WFS/WMTS, raster
data, overlay tools (intersection/union) and data warehouse connections. See
the [roadmap](docs/ROADMAP.md).

## Download

Installers for Windows, macOS and Linux are attached to each
[GitHub release](https://github.com/vkondepati/nexamap/releases). They are not
code-signed yet; the [installation guide](docs/INSTALLATION.md) explains how
to open them.

### Code signing policy

NexaMap plans to sign its Windows installers through the SignPath Foundation.
The policy, the people responsible and the current status are in
[docs/CODE_SIGNING.md](docs/CODE_SIGNING.md). What NexaMap sends to other
systems is in [docs/PRIVACY.md](docs/PRIVACY.md).

## Run from source

Requires [Node.js](https://nodejs.org/) 22.13 or later and npm.

```bash
git clone https://github.com/vkondepati/nexamap.git
cd nexamap
```

### Desktop app

```bash
npm install --prefix electron-app
npm start
```

### Web app

```bash
npm install --prefix web-app
npm run api      # API server for sign-in and the map assistant
npm run web      # in a second terminal; opens http://localhost:5173/web-app/
```

To enable Google or LinkedIn sign-in or the map assistant, copy
[server-api/.env.example](server-api/.env.example) to `server-api/.env` and
fill in the values. To deploy the web app, see
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

### Tests

```bash
npm install
npm test        # unit tests
npm run lint
npm run e2e     # runs the desktop and web apps; first: npx playwright install chromium
```

## Documentation

| Document | Purpose |
| --- | --- |
| [GETTING_STARTED.md](docs/GETTING_STARTED.md) | A first map in a few minutes |
| [INSTALLATION.md](docs/INSTALLATION.md) | Install, run from source, build installers |
| [USAGE.md](docs/USAGE.md) | Using the app |
| [EDITING.md](docs/EDITING.md) | Editing features and attributes |
| [SUPPORTED_FORMATS.md](docs/SUPPORTED_FORMATS.md) | Data formats and coordinate systems |
| [DEPLOYMENT.md](docs/DEPLOYMENT.md) | Deploying the web app and API |
| [PERFORMANCE_BASELINE.md](docs/PERFORMANCE_BASELINE.md) | Speed with large layers |
| [PRIVACY.md](docs/PRIVACY.md) | What NexaMap sends to other systems |
| [CODE_SIGNING.md](docs/CODE_SIGNING.md) | Code signing policy and setup |
| [RELEASE_PIPELINE.md](docs/RELEASE_PIPELINE.md) | How releases are built |
| [RELEASE_CHECKLIST.md](docs/RELEASE_CHECKLIST.md) | Testing a release candidate before tagging |
| [ROADMAP.md](docs/ROADMAP.md) | What is planned |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to contribute |

## Project layout

```text
electron-app/   Desktop app (Electron main process, preload, renderer)
web-app/        Web app page and build script
shared/         Map code shared by the desktop and web apps
server-api/     Node.js API for the web app (accounts, map assistant)
tests/          Unit tests (node --test)
e2e/            End-to-end tests of the release checklist (Playwright)
samples/        Small GeoJSON and shapefile samples for trying the app
```

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) and the
[Code of Conduct](CODE_OF_CONDUCT.md), and look at the
[starter issues](docs/OPEN_SOURCE_ISSUES.md) if you want a place to begin.
Report bugs and request features in
[GitHub Issues](https://github.com/vkondepati/nexamap/issues). Report security
problems privately as described in [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)

## Acknowledgments

NexaMap is built on [Leaflet](https://leafletjs.com/),
[Esri Leaflet](https://developers.arcgis.com/esri-leaflet/),
[Turf](https://turfjs.org/), [proj4js](http://proj4js.org/),
[Proj4Leaflet](https://github.com/kartena/Proj4Leaflet),
[shpjs](https://github.com/calvinmetcalf/shapefile-js),
[Electron](https://www.electronjs.org/) and [Vite](https://vite.dev/).
Basemap tiles are provided by OpenStreetMap contributors, CARTO and Esri under
their respective terms.

# Changelog

All notable changes to NexaMap are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/). Versions below 1.0 may change
behaviour and file formats between releases.

## [Unreleased]

## [1.0.0-rc.1] - 2026-12-30

Release candidate for 1.0. Please try it and
[report problems](https://github.com/vkondepati/nexamap/issues).

**The Windows and macOS installers are not signed**, so both systems show a
warning the first time. The
[installation guide](https://github.com/vkondepati/nexamap/blob/main/docs/INSTALLATION.md)
explains how to open them.

Not covered by the automated tests: the Linux AppImage, Google and LinkedIn
sign-in, and the map assistant.

### Added

- A [getting-started guide](docs/GETTING_STARTED.md) with screenshots, a
  [performance baseline](docs/PERFORMANCE_BASELINE.md) and a
  [privacy statement](docs/PRIVACY.md).
- The release build can sign the Windows and macOS installers; see
  [docs/CODE_SIGNING.md](docs/CODE_SIGNING.md).

### Fixed

- The map's attribution was hidden behind the attribute panel and missing from
  PDF exports. The map assistant button no longer covers the panel's buttons.

### Known limitations

- Not supported yet: KML/KMZ, GeoPackage, CSV point import, WMS/WFS/WMTS,
  raster data, intersection/union overlays, data warehouse connections in the
  app.
- Only GeoJSON layers can be saved in place; edits to shapefile layers are
  saved as a new GeoJSON file.

## [0.9.0-beta.2] - 2026-12-29

### Changed

- **Project files now use the `.nexamap` extension** instead of `.prj`, which
  shapefiles use for their coordinate system. `.prj` projects still open;
  saving one creates a new `.nexamap` file and leaves the original unchanged.
  The installers register the extension, so double-clicking a project opens it.
- **API server**: accounts and sessions are stored in a SQLite database, so
  users stay signed in across restarts. Accounts in the JSON file of earlier
  versions are imported on the first start. The database location is set with
  `AUTH_DB_FILE`; see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
- The API server now needs Node.js 22.13 or later, and building the desktop
  app needs 22.12 or later.

### Fixed

- Saving changes made in the attribute table failed with an error, so the
  edits were lost. They are now applied and saved.
- ArcGIS REST line and polygon layers could stop drawing features after the
  map was moved.
- Layers with thousands of features open and move much faster. Moving a map
  with 10,000 points took about 9 seconds and now takes about 0.2 seconds.
- macOS reported the app as damaged because its packaged signature was
  invalid. The app is still not notarized, so macOS asks for confirmation the
  first time it is opened.
- Opening a file that is not a project, or a project from a newer version,
  now explains the problem.

### Security

- Session tokens are stored hashed.
- Updated the build tools to versions without known vulnerabilities.

## [0.9.0-beta.1] - 2026-12-24

First public preview of NexaMap, an open-source GIS viewer for the desktop
(Windows, macOS, Linux) and the browser.

### Included

- **Data**: GeoJSON files and shapefiles (zipped, or `.shp` with its
  `.dbf`/`.prj`/`.shx` sidecars); ArcGIS REST MapServer and FeatureServer
  layers (read-only).
- **Coordinate systems**: source data in EPSG:4326, EPSG:3857, EPSG:2154
  (Lambert 93), EPSG:25832 and EPSG:32633 (UTM), with an option for
  latitude/longitude axis order. A CRS declared in a GeoJSON file is used
  automatically. Layers are stored and saved as EPSG:4326.
- **Map**: several basemaps, layer list with visibility and draw order,
  point/line/polygon symbology, labels.
- **Attributes**: attribute table with editing, bar/line/pie charts, CSV
  export.
- **Editing**: add points, lines and polygons, move points, delete features,
  snapping, undo/redo, save back to GeoJSON.
- **Selection and analysis**: select by click, rectangle, polygon or line;
  buffer; select by location (intersects, contains, within, touches, shared
  boundary).
- **Projects**: save and reopen the whole workspace, including layer data,
  symbology and labels.
- **Export**: map to PDF.
- **Workspace explorer** (desktop): browse a chosen folder, create folders
  and empty GeoJSON or CSV files, delete items.
- **Map assistant** (optional): ask questions about the loaded layers. Needs
  your own OpenAI API key; in the web app it is available to signed-in users.
- **Web app** (preview): the same map in the browser, with local accounts and
  optional Google or LinkedIn sign-in through the bundled API server. See
  [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
- **Developer preview**: a Node.js library for Snowflake, Databricks and
  Apache Iceberg REST catalogs in `server-api/connectors/cloud-data/`. It is
  not connected to the app yet.
- **Sample data**: small GeoJSON and shapefile files in `samples/` for
  trying the app.

### Security

- Feature properties and names from data files are escaped before display.
- The desktop app runs its interface sandboxed under a strict
  Content-Security-Policy, bundles its map libraries instead of loading them
  from a CDN, and only reads or writes files you chose in a dialog.
- The API server limits request sizes, rate-limits sign-in and the map
  assistant, uses `Secure` cookies over HTTPS, restricts CORS to configured
  origins, and never links a Google or LinkedIn sign-in to an existing account
  by email.

### Known limitations

- Installers are not code-signed: Windows SmartScreen and macOS Gatekeeper
  show a warning on first launch (see [docs/INSTALLATION.md](docs/INSTALLATION.md)).
- Not supported yet: KML/KMZ, GeoPackage, CSV point import, WMS/WFS/WMTS,
  raster data, intersection/union overlays, data warehouse connections in the
  app.
- Only GeoJSON layers can be saved in place; edits to shapefile layers are
  saved as a new GeoJSON file.
- Project files use the `.prj` extension, which is also used by shapefile
  projection files.
- Web app: sessions are kept in server memory (sign in again after a
  restart) and accounts are stored in a JSON file.

[Unreleased]: https://github.com/vkondepati/nexamap/compare/v1.0.0-rc.1...HEAD
[1.0.0-rc.1]: https://github.com/vkondepati/nexamap/compare/v0.9.0-beta.2...v1.0.0-rc.1
[0.9.0-beta.2]: https://github.com/vkondepati/nexamap/compare/v0.9.0-beta.1...v0.9.0-beta.2
[0.9.0-beta.1]: https://github.com/vkondepati/nexamap/releases/tag/v0.9.0-beta.1

# Roadmap

This roadmap describes direction, not commitments, and has no fixed dates.
Priorities follow community feedback: open or upvote an issue in
[GitHub Issues](https://github.com/vkondepati/nexamap/issues) to influence
them. What each release actually contains is recorded in
[CHANGELOG.md](../CHANGELOG.md).

## Current: 0.9 beta

The first public preview. It covers viewing, styling, editing and basic
analysis of GeoJSON, shapefile and ArcGIS REST data on the desktop and in the
browser. See the [changelog](../CHANGELOG.md) for the
full list and known limitations.

## Toward 1.0: stabilize

- Fix issues reported against the beta.
- Code-sign the Windows and macOS installers.
- Give project files their own extension instead of `.prj`, with migration of
  existing projects.
- Save edited shapefile layers back to shapefiles.
- Persistent web sessions and a database-backed account store for the API.
- Performance baseline for large datasets (see
  [starter issues](OPEN_SOURCE_ISSUES.md)).
- User guide screenshots and a short getting-started walkthrough.

## After 1.0: more data

- KML/KMZ and GeoPackage import.
- CSV import with latitude/longitude columns.
- WMS and WMTS layers; WFS feature layers.
- More coordinate systems (any EPSG code via a definition lookup).
- Snowflake, Databricks and Apache Iceberg in the app, building on the
  connector library in `server-api/connectors/cloud-data/`.

## Later: more analysis and extensibility

- Overlay tools: intersection, union, difference, clip.
- Measurement tools.
- Data-driven styling (graduated and categorized symbology).
- Lazy loading and spatial indexing for large layers.
- A plugin interface.

## Ideas under discussion

Raster data, 3D views, time-series animation, real-time collaboration and
offline/mobile use have all been suggested. They need design discussion
before they are scheduled; start one in GitHub Issues.

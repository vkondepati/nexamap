# Supported Formats

What NexaMap 0.9 (beta) can read and write. Formats not listed here are not
supported yet; see the [roadmap](ROADMAP.md).

## Data

| Format | Read | Write | Notes |
| --- | --- | --- | --- |
| GeoJSON (`.geojson`, `.json`) | Yes | Yes | Saved files use EPSG:4326. A `crs` member in the file is honoured on load. |
| Shapefile, zipped (`.zip`) | Yes | No | Converted to EPSG:4326 using the `.prj` inside the archive. Edits are saved as a new GeoJSON file. |
| Shapefile (`.shp` with `.dbf`, `.shx`, `.prj`) | Yes | No | The sidecar files must sit next to the `.shp`. |
| ArcGIS REST MapServer / FeatureServer layer | Yes | No | Read-only; needs network access to the service. |

## Coordinate systems

When opening a file you choose its source coordinate system. NexaMap converts
the data to longitude/latitude (EPSG:4326) for display, editing and saving.

| Code | Name |
| --- | --- |
| EPSG:4326 | WGS 84, longitude/latitude (GeoJSON default) |
| EPSG:4326 (lat/lon) | WGS 84 with latitude first |
| EPSG:3857 | Web Mercator, metres |
| EPSG:2154 | RGF93 / Lambert 93 (France) |
| EPSG:25832 | ETRS89 / UTM zone 32N |
| EPSG:32633 | WGS 84 / UTM zone 33N |

A coordinate system declared in a GeoJSON file (for example
`urn:ogc:def:crs:EPSG::2154`) takes precedence over the dialog choice. If the
converted coordinates are not valid longitude/latitude, the file is not added
and NexaMap asks you to choose another system.

## Basemaps

OpenStreetMap, Carto Positron, Carto Dark Matter and Esri World Imagery
(online tile services).

## Other files

| File | Read | Write | Notes |
| --- | --- | --- | --- |
| Project (`.nexamap`, JSON) | Yes | Yes | Layers with their data, symbology, labels, basemap and map position. |
| Project from 0.9.0-beta.1 (`.prj`, JSON) | Yes | No | Saved as a new `.nexamap` file. Not to be confused with a shapefile's `.prj`. |
| CSV | No | Yes | Attribute table export. Empty CSV attribute files can be created in the workspace explorer. |
| PDF | No | Yes | Map export from **Print**. |

# Sample data

Small files for trying NexaMap and for release testing. Each holds the same
three points, Paris, Lyon and Marseille, with a `NAME` attribute.

| File | Format | Coordinate system |
| --- | --- | --- |
| `cities-wgs84.geojson` | GeoJSON | WGS 84 longitude/latitude (EPSG:4326) |
| `cities-lambert93.geojson` | GeoJSON with a `crs` member | RGF93 / Lambert-93 (EPSG:2154), metres |
| `cities-lambert93-shapefile.zip` | Zipped shapefile (`.shp`, `.shx`, `.dbf`, `.prj`) | RGF93 / Lambert-93 (EPSG:2154), metres |

All three should open with **Connect → Open File** and show the points in France,
leaving the dialog's coordinate system set to its default. NexaMap uses the
`crs` member or the `.prj` file and ignores the dialog choice.

Expected positions after loading (longitude, latitude):

- Paris: 2.3522, 48.8566
- Lyon: 4.8357, 45.7640
- Marseille: 5.3698, 43.2965

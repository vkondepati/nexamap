# User Guide

This guide describes NexaMap 0.9 (beta). The desktop and web apps share the
same interface; differences are noted where they apply.

## The window

- **Toolbar** (top): Connect, Navigate, Select, Edit, Analysis, Layers,
  basemap picker and Print.
- **Layers panel** (left): the loaded layers. The highlighted layer is the
  *active layer*, which selection, editing and analysis tools work on.
  Right-click a layer for Open Attributes, labels, Rename and Remove.
- **Workspace explorer** (desktop): browse a folder of your choice and create
  folders, empty GeoJSON files or CSV attribute files in it.
- **Attribute table** (bottom): opens for the active layer.
- **AI** button (bottom right): the map assistant.
- **File menu** (desktop menu bar; Project menu in the web app): Open, Create,
  Close, Save and Save As project.

## Adding data

**Connect → Open File** opens GeoJSON files and shapefiles (a `.zip`, or a
`.shp` next to its `.dbf`, `.shx` and `.prj` files).

- Choose the file's **source coordinate system**. GeoJSON is normally
  EPSG:4326 (the default). If the file declares its coordinate system, that
  declaration is used instead. Shapefiles are converted using their `.prj`.
- Choose **EPSG:4326 Axis Order (Lat/Lon)** or tick **swap coordinates** if
  the file stores latitude before longitude.
- If the converted coordinates are not valid longitude/latitude, NexaMap does
  not add the layer and asks you to pick the right coordinate system.

**Connect → ArcGIS REST Service** adds a layer from a URL ending in
`/MapServer/<n>` or `/FeatureServer/<n>`. ArcGIS layers are read-only; click a
feature to see its attributes.

Supported formats and coordinate systems are listed in
[SUPPORTED_FORMATS.md](SUPPORTED_FORMATS.md).

## Navigating

Drag to pan and scroll to zoom, or use **Navigate**: Zoom In, Zoom Out, Pan
and Zoom to Select (zoom to the selected features). Change the background map
with the basemap picker: OpenStreetMap, Carto Positron, Carto Dark Matter or
Esri World Imagery.

## Layers

- Toggle visibility with the checkbox next to each layer.
- **Layers → Set Draw Order** changes which layers draw on top.
- **Layers → Create Layer** adds an empty point, line or polygon layer.
- **Layers → Save Layers** saves every layer with unsaved edits to its own
  file (asking where to save layers that have no GeoJSON file yet).
- **Layers → Load Layers** loads a GeoJSON file as a layer.

### Symbology and labels

Click a layer's colour swatch in the layers panel to open its symbology
editor: colour, size, marker shape, line width and style, fill colour and
opacity (not available for ArcGIS layers). To label
features, right-click the layer, choose **Set Label Field** and pick an
attribute; you can toggle or clear labels from the same menu.

## Selecting features

**Select** offers By Click, Rectangle, By Polygon and By Line (double-click to
finish a polygon or line), plus Clear Selection. Selected features are
highlighted on the map and in the attribute table, and the status bar shows
how many features are selected in the active layer.

## Attributes

Right-click a layer → **Open Attributes**, or **Edit → Open Attributes**, to
open the attribute table. Viewing is read-only; to change values, start an
editing session (see [EDITING.md](EDITING.md)). From the table you can:

- **Export CSV** the attributes.
- **Print Table**.
- **BI Reports**: draw a bar, line or pie chart of a column (count, or the sum
  of a numeric column, by category).

## Analysis

- **Analysis → Buffer**: create a new layer with buffers around the selected
  features (or all features of the active layer), at a distance in meters,
  kilometers, miles or feet.
- **Analysis → Spatial Relationships**: select features of a target layer
  that intersect, contain, are within, touch, or share a boundary with
  features of a polygon source layer, and copy chosen target attributes into a
  new result layer.

## Projects

A project saves the whole workspace: layers (with their data), symbology,
labels, draw order, basemap and map position. Use the File menu (desktop) or
Project menu (web) to create, open, save or close projects. Desktop projects
are `.nexamap` files; the web app downloads and uploads them. Projects saved by
0.9.0-beta.1 have the extension `.prj`: they still open, and saving one creates
a `.nexamap` file next to it.

## Printing and PDF export

**Print** opens the print settings: title, page size and orientation, and
whether to include a legend, north arrow, scale bar and the attribute table. **Generate PDF** saves a
PDF on the desktop, or opens the browser's print dialog in the web app.

## Map assistant

The **AI** button opens a chat that answers questions about the loaded
layers, selection and map extent. It sends a summary of the map, including
feature attributes, to OpenAI.

- Desktop: set `OPENAI_API_KEY` in your environment or in a `.env` file in
  the repository root or `electron-app/`.
- Web: the server administrator sets `OPENAI_API_KEY` for the API server;
  you must be signed in to use the assistant.

## Signing in (web app)

The web app has local email/password accounts, and Google or LinkedIn sign-in
when the server administrator enables them. Signing in is needed only for the
map assistant.

## Problems

See [TROUBLESHOOTING.md](TROUBLESHOOTING.md).

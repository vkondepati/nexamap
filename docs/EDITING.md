# Editing Guide

NexaMap edits one layer at a time: the active layer in the layers panel.
GeoJSON layers and layers you create in NexaMap can be edited; ArcGIS REST
layers are read-only.

## Editing session

1. Select the layer in the layers panel.
2. **Edit → Start Editing**.
3. Use the tools below.
4. **Edit → Save Edits** to write the changes to the layer's file.
5. **Edit → Stop Editing** when you are done.

While a session is active you cannot switch to another layer; stop editing
first. Layers with unsaved edits are marked in the layers panel.

## Tools

| Tool | How it works |
| --- | --- |
| **Add Feature** | Adds a feature of the layer's geometry type. Points: click once. Lines and polygons: click each vertex and double-click to finish. A dialog then asks for the new feature's attribute values. |
| **Modify Feature** | Moves point features: click a point, then click its new position. Vertex editing of lines and polygons is not available yet. |
| **Delete Feature** | Click a feature to delete it. |
| **Undo / Redo** | Steps back and forward through the edits of the session. |
| **Snapping** | While an edit tool is active, right-click the map to turn snapping to nearby vertices on or off. |

## Attributes

- **Edit → Update Attributes** (or **Open Attributes** during an editing
  session) opens the attribute table with editable cells. Change values, then
  click **Apply Edits**.
- Right-click a row for **Edit Row** or **Delete Row**.

## Saving

- Layers opened from a GeoJSON file are saved back to that file.
- Layers without a GeoJSON file (new layers, and layers opened from a
  shapefile) are saved as a new GeoJSON file: NexaMap asks where to save it.
  Shapefiles themselves are never overwritten.
- Saved files contain longitude/latitude coordinates (EPSG:4326), as the
  GeoJSON standard requires, whatever coordinate system the original file
  used.
- **Layers → Save Layers** saves all layers with unsaved edits at once.
- Saving a project also keeps the layers' current data inside the project
  file, even when individual layers have not been saved.

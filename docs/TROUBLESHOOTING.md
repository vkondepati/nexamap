# Troubleshooting

If your problem is not here, search or open an issue in
[GitHub Issues](https://github.com/vkondepati/nexamap/issues). Include your
operating system, NexaMap version, the steps to reproduce, and (if you can) a
small sample file.

## Installing and starting

**Windows says "Windows protected your PC".** The installer is not
code-signed yet. Choose **More info → Run anyway**.

**macOS says the app cannot be opened.** The app is not notarized
yet. Try to open it once, then choose **Open Anyway** in **System Settings →
Privacy & Security**.

**Running from source opens nothing (VS Code terminal).** VS Code sets
`ELECTRON_RUN_AS_NODE`, which stops Electron from opening a window. Start the
app with `npm start`, which clears it.

**Electron fails to start after an update.** Delete `electron-app/node_modules`
and run `npm install --prefix electron-app` again.

## Data on the map

**The layer appears in the wrong place, or not at all.** The source
coordinate system was probably wrong.

- GeoJSON is normally **EPSG:4326**. Coordinates in the millions are metres:
  try EPSG:3857 or the local projection the data was made in (EPSG:2154,
  25832 or 32633).
- If points land mirrored or far off, the file may store latitude first:
  choose **EPSG:4326 Axis Order (Lat/Lon)**.
- If NexaMap says the coordinates are not valid longitude/latitude, the
  chosen system does not match the data; try another.

**A shapefile will not open.** Open the `.zip`, or make sure the `.dbf`,
`.shx` and `.prj` files sit next to the `.shp` with the same name.

**An ArcGIS REST layer shows nothing.** Use a layer URL ending in
`/MapServer/<n>` or `/FeatureServer/<n>`, check that it opens in a browser,
and note that services requiring sign-in are not supported yet.

**Basemap tiles do not load.** Basemaps are online services; check your
network connection or firewall.

## Editing and saving

**"Stop editing before switching the active layer."** Finish with
**Edit → Stop Editing** (save first if you want to keep the edits).

**Edits to a shapefile layer cannot be saved in place.** Only GeoJSON files
are saved in place. Use **Edit → Save Edits** and choose where to save the
layer as a new GeoJSON file.

**NexaMap asks "Allow NexaMap to overwrite this file?"** The desktop app only
writes files you chose during the current session. This prompt appears when a
layer from an opened project points to a file you have not chosen yet. Allow
it if the path is the file you expect.

**Opening a project shows its layers far from where they were.** Projects
saved by NexaMap before 0.9 stored some layers in Web Mercator metres; 0.9
converts them when the project opens. If a layer is still misplaced, re-add it
from its source file and save the project again.

## Map assistant

**"OPENAI_API_KEY is not configured" (desktop).** Set `OPENAI_API_KEY` in
your environment, or in a `.env` file in the repository root or
`electron-app/`, and restart the app.

**"Sign in to use the map assistant" (web).** Sign in first.

**"The map assistant is not configured on this server" (web).** The server
administrator has not set `OPENAI_API_KEY`.

**"Too many requests" (web).** Each user can ask 30 questions per hour.

## Web app

**The sign-in dialog says the Auth API is unavailable.** Start the API with
`npm run api` (or restart it after updating).

**Google or LinkedIn buttons are disabled.** The server has no client ID and
secret for that provider; see [CONFIGURATION.md](CONFIGURATION.md).

**Signed out after the server restarted.** Sessions are kept in server memory
in this version; sign in again.

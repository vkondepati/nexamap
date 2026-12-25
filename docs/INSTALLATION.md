# Installation Guide

NexaMap currently ships in two local development targets:

- `electron-app/`: desktop Electron application
- `web-app/`: browser application using the shared NexaMap frontend

## System Requirements

- Windows 10+, macOS 12+, or Ubuntu 20.04+
- Node.js 22.x (20.12 or later works)
- npm 10+
- Git

## Run Desktop From Source

1. Clone the repository.

```bash
git clone https://github.com/vkondepati/nexamap.git
cd nexamap
```

2. Install dependencies.

```bash
npm install --prefix electron-app
```

3. Start the app.

```bash
npm run dev
```

Alternative:

```bash
npm start
```

## Run Web App From Source

From repository root:

1. Install root and web dependencies.

```bash
npm install
npm install --prefix web-app
```

2. Start the API server.

```bash
npm run api
```

3. In a second terminal, start the web app.

```bash
npm run web
```

4. Open:

```text
http://localhost:5173/web-app/
```

Notes:

- The web app uses browser upload/download flows instead of native desktop file dialogs.
- Web authentication and the map assistant depend on `server-api/`.
- OAuth providers, the map assistant key and other server settings are listed in `server-api/.env.example`; copy it to `server-api/.env`.
- To build and deploy the web app, see [DEPLOYMENT.md](DEPLOYMENT.md).

## Build Desktop Distributables Locally

From repository root:

```bash
npm install --prefix electron-app
npm run desktop:pack                                  # unpacked app for the current OS (quick check)
npm run desktop:dist                                  # installers for the current OS
npm run dist --prefix electron-app -- --win --x64     # or pick targets explicitly
```

Each OS builds its own installers: build Windows installers on Windows, macOS on macOS and Linux on Linux (the release pipeline does all three).

Build output is generated in:

```text
electron-app/dist/
```

## Install From Release Artifacts

Artifacts are produced by the GitHub release pipeline (see `docs/RELEASE_PIPELINE.md`):

- Windows: `NexaMap-<version>-win-x64.exe` (installer)
- macOS: `NexaMap-<version>-mac-<arch>.dmg` / `.zip`
- Linux: `NexaMap-<version>-linux-x86_64.AppImage` / `NexaMap-<version>-linux-amd64.deb`

Download the artifact for your platform from the GitHub Release and install it normally.

The installers are not code-signed yet:

- Windows SmartScreen may show "Windows protected your PC": choose **More info** → **Run anyway**.
- macOS Gatekeeper blocks unsigned apps: right-click the app → **Open**, or allow it in **System Settings → Privacy & Security**.

## Troubleshooting

- If Electron fails to launch, remove `electron-app/node_modules` and run install again.
- If `npx electron .` opens nothing from a VS Code terminal, `ELECTRON_RUN_AS_NODE` is set there; use `npm start`, which clears it.
- If build tools fail on Linux, install required system libraries for Electron packaging.
- If macOS build is unsigned in CI, this is expected unless signing secrets are configured.
- If the web login dialog returns `Not found`, restart the API server with `npm run api`.

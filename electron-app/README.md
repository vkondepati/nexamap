# NexaMap Desktop (Electron)

The desktop app. It shares its map code with the web app through
`../shared/` and loads its map libraries from this folder's `node_modules`.

## Run from source

```bash
npm install
npm start
```

From the repository root, `npm install --prefix electron-app` and `npm start`
do the same.

## Build

```bash
npm run pack   # unpacked app in dist/ for a quick check
npm run dist   # installers for the current OS
```

Packaging is configured in the `build` section of `package.json`. The
`shared/` folder is copied next to the app as an extra resource, so
`renderer/index.html` finds it at `../../shared/` both from source and when
packaged.

## Security model

- The renderer runs sandboxed with context isolation and a strict
  Content-Security-Policy; it reaches the system only through `preload.js`.
- The main process only reads or writes files the user chose in a native
  dialog during the session (see `path-grants.js`); anything else needs a
  native confirmation.

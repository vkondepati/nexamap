# Release Checklist

Use this list for every release candidate before you push a version tag.
[RELEASE_PIPELINE.md](RELEASE_PIPELINE.md) explains what the build does. This
page covers what to check by hand.

## 1. Before building

- [ ] `main` is green in the CI workflow.
- [ ] The version is the same in `package.json`, `electron-app/package.json` and `web-app/package.json`.
- [ ] `CHANGELOG.md` has a section for the version, dated with the day you will tag.
- [ ] The docs in the README's documentation list describe what the build does, with nothing missing and nothing extra.
- [ ] `npm test` passes locally.

## 2. Build the candidate

- [ ] Run **Actions → Release Build → Run workflow** on `main`. A manual run builds the artifacts but does not publish a release.
- [ ] Download the artifacts from the run summary: Windows `.exe`, macOS `.dmg`/`.zip` and Linux `.AppImage`/`.deb`.
- [ ] Build the web app with `npm run build --prefix web-app` and serve the repository's `dist/web` folder (see [DEPLOYMENT.md](DEPLOYMENT.md)).

## 3. Test on each platform

Copy the files in [`samples/`](../samples) to a scratch folder first, because
saving edits overwrites the GeoJSON file that was opened. Run each check on Windows, macOS,
Linux and the web app, and tick a box only when the check passes there. Leave
a box empty and add a note if a check could not be run.

| Check | Win | macOS | Linux | Web |
| --- | :-: | :-: | :-: | :-: |
| Installs and starts (unsigned-build warning handled as in [INSTALLATION.md](INSTALLATION.md)); the basemap draws | [ ] | [ ] | [ ] | [ ] |
| **Connect → Open File** with `cities-wgs84.geojson`: three points in France | [ ] | [ ] | [ ] | [ ] |
| `cities-lambert93.geojson` (declared CRS) lands on the same points | [ ] | [ ] | [ ] | [ ] |
| `cities-lambert93-shapefile.zip` lands on the same points with the `NAME` attribute | [ ] | [ ] | [ ] | [ ] |
| A `.shp` chosen directly, with its `.dbf`/`.prj` beside it (desktop only; unzip the sample) | [ ] | [ ] | [ ] | n/a |
| Clicking a point shows a popup with its `NAME` | [ ] | [ ] | [ ] | [ ] |
| **Analysis → Buffer**, 10 km: a circle around each point | [ ] | [ ] | [ ] | [ ] |
| Symbology: clicking the layer swatch and changing the colour redraws the layer | [ ] | [ ] | [ ] | [ ] |
| Attribute table opens; after **Start Editing**, changing a value and choosing **Save Edits** updates the opened GeoJSON file (web: downloads it) | [ ] | [ ] | [ ] | [ ] |
| **Connect → ArcGIS REST Service** with a public FeatureServer layer draws its features | [ ] | [ ] | [ ] | [ ] |
| **Save Project** (desktop: File menu; web: Project menu), close, then **Open Project**: layers and styling come back | [ ] | [ ] | [ ] | [ ] |
| **Print** produces a map with the north arrow and scale bar | [ ] | [ ] | [ ] | [ ] |
| Sign-in and the map assistant work when the server is configured (web only; skip if not deployed) | n/a | n/a | n/a | [ ] |
| Uninstalls cleanly | [ ] | [ ] | [ ] | n/a |

## 4. Tag and publish

- [ ] If the date has changed since step 1, update it in `CHANGELOG.md` and merge.
- [ ] Tag the merge commit and push the tag:

  ```bash
  git checkout main && git pull
  git tag v0.9.0-beta.1
  git push origin v0.9.0-beta.1
  ```

- [ ] When **Release Build** finishes, open the release page. Check that it is marked as a pre-release when the version has a suffix, and that every platform's assets are attached. The workflow fills the notes from merged pull requests; edit the release and replace them with the version's `CHANGELOG.md` section.
- [ ] Download one asset from the published release and start it once.

## 5. After publishing

- [ ] Announce the release (Discussions, README badge if any).
- [ ] Triage new issues that mention the version within the first week.
- [ ] Open the next `Unreleased` section in `CHANGELOG.md`.

# Release Pipeline

The project uses GitHub Actions workflow:

- `.github/workflows/release.yml`

## Triggers

- Tag push: `v*` (example: `v0.9.0-beta.1`)
- Manual trigger: `workflow_dispatch`

## What It Does

1. Runs the test suite (`npm test`); the builds only start if it passes.
2. Builds Electron distributables with the pinned electron-builder (`npm run dist` in `electron-app/`) on:
   - Windows (`windows-latest`)
   - macOS (`macos-15-intel`, for Intel and Apple silicon)
   - Linux (`ubuntu-latest`)
3. Signs the installers if signing is configured, and uploads them as artifacts.
4. Installs each installer on its platform, runs the [release checklist](RELEASE_CHECKLIST.md) against the installed app (`npm run e2e`), and uninstalls it. Nothing is published if this fails.
5. On tag builds, publishes a GitHub Release with the installers attached. The release notes are the tag's section of `CHANGELOG.md` (extracted by `scripts/changelog-section.js`); the release fails if that section is missing. Tags with a suffix (for example `v0.9.0-beta.1`) are marked as pre-releases.

## Artifact Types

- Windows: `.exe`
- macOS: `.dmg`, `.zip`
- Linux: `.AppImage`, `.deb`

## How To Create A Release

1. Set the same version in `package.json`, `electron-app/package.json` and `web-app/package.json`, add it to `CHANGELOG.md`, and merge to `main`.
2. Run the workflow manually and test the artifacts with the [release checklist](RELEASE_CHECKLIST.md).
3. Create and push a matching version tag:

```bash
git tag v0.9.0-beta.1
git push origin v0.9.0-beta.1
```

4. Wait for `Release Build` workflow to finish.
5. Open GitHub Releases and verify attached assets.

## Notes

- Windows and macOS installers are signed when the signing settings in [CODE_SIGNING.md](CODE_SIGNING.md) are configured. Final versions (tags without a suffix) are only published if they are signed; pre-releases may be unsigned.
- Packaging settings (app id, icons, targets) live in the `build` section of `electron-app/package.json`. The icon is `electron-app/build/icon.png`; regenerate it from `resources/icons/nexamap-icon.svg` with `npm run icon --prefix electron-app`.
- The workflow currently publishes build artifacts and GitHub Releases; store/distribute installers from Release assets.

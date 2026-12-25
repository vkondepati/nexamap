// Builds the static web app into dist/web.
//
// The page is made of classic <script> tags that share globals and depend on
// load order, which Vite's bundler skips. This script copies every local file
// that web-app/index.html references (plus Leaflet's CSS images) into dist/web
// at the same URL paths, so the output can be served by any static host.
// Vite is still used for `npm run dev` and `npm run preview`.
const fs = require('fs');
const path = require('path');

const repoRoot = path.resolve(__dirname, '..');
const outDir = path.join(repoRoot, 'dist', 'web');
const indexPath = path.join(__dirname, 'index.html');

function toRepoPath(urlPath) {
  const resolved = path.resolve(repoRoot, `.${urlPath}`);
  if (!resolved.startsWith(repoRoot + path.sep)) throw new Error(`Refusing to copy outside the repository: ${urlPath}`);
  return resolved;
}

function copyFile(urlPath) {
  const source = toRepoPath(urlPath);
  if (!fs.existsSync(source)) throw new Error(`Missing file referenced by index.html: ${urlPath}`);
  const target = path.join(outDir, urlPath);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(source, target);
}

function copyDirectory(urlPath) {
  const source = toRepoPath(urlPath);
  fs.cpSync(source, path.join(outDir, urlPath), { recursive: true });
}

function main() {
  const html = fs.readFileSync(indexPath, 'utf8');
  const assets = [...html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="(\/[^"]+)"/g)].map((match) => match[1]);
  if (assets.length === 0) throw new Error('No local assets found in web-app/index.html');

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(path.join(outDir, 'web-app'), { recursive: true });
  fs.copyFileSync(indexPath, path.join(outDir, 'web-app', 'index.html'));
  assets.forEach(copyFile);
  // leaflet.css loads marker and control images relative to itself.
  copyDirectory('/web-app/node_modules/leaflet/dist/images');
  // Send visitors of the site root to the app.
  fs.writeFileSync(
    path.join(outDir, 'index.html'),
    '<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=/web-app/"><a href="/web-app/">Open NexaMap</a>\n',
  );

  console.log(`Built ${assets.length + 1} files into ${path.relative(repoRoot, outDir)}`);
}

main();

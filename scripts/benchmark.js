// Measures how the desktop app handles large layers. Results are recorded in
// docs/PERFORMANCE_BASELINE.md.
//   npm run benchmark
//   npm run benchmark -- 10000 50000     feature counts to test
// Data is generated with a fixed seed, so runs are comparable.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { _electron } = require('@playwright/test');

const ROOT = path.join(__dirname, '..');
const COUNTS = process.argv.slice(2).map(Number).filter(Boolean);
const SIZES = COUNTS.length ? COUNTS : [1000, 10000, 50000];
const RUNS = 3;

function random(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function makeLayer(type, count) {
  const next = random(42);
  const features = Array.from({ length: count }, (_, id) => {
    const lon = -5 + next() * 15;
    const lat = 42 + next() * 9;
    let geometry = { type: 'Point', coordinates: [lon, lat] };
    if (type === 'polygons') {
      const size = 0.01 + next() * 0.02;
      const ring = Array.from({ length: 12 }, (__, i) => [
        lon + size * Math.cos((i * Math.PI) / 6), lat + size * Math.sin((i * Math.PI) / 6),
      ]);
      geometry = { type: 'Polygon', coordinates: [[...ring, ring[0]]] };
    }
    return { type: 'Feature', properties: { id, name: `Feature ${id}`, value: Math.round(next() * 1000) }, geometry };
  });
  return { type: 'FeatureCollection', features };
}

const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

async function measure(file, dir) {
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  const app = await _electron.launch({
    executablePath: process.env.NEXAMAP_EXECUTABLE || require(path.join(ROOT, 'electron-app/node_modules/electron')),
    args: [
      `--user-data-dir=${path.join(dir, `profile-${path.basename(file)}`)}`,
      // Otherwise the system slows down drawing when the window is covered.
      '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling',
      path.join(ROOT, 'electron-app'),
    ],
    env,
  });
  try {
    const page = await app.firstWindow();
    page.setDefaultTimeout(60000);
    await page.waitForFunction(() => Array.isArray(layers) && map && typeof map.getCenter === 'function');
    await app.evaluate(({ dialog }, chosen) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [chosen] });
    }, file);
    const results = [];
    for (let run = 0; run < RUNS; run += 1) results.push(await measureOnce(page));
    return results;
  } finally {
    await app.close();
  }
}

async function measureOnce(page) {
  await page.click('#btn-connect');
  await page.click('[data-conn="file"]');
  await page.click('#dialog-file-browse');
  await page.waitForFunction(() => document.getElementById('dialog-file-path').value);
  const result = await page.evaluate(async () => {
    // Two frames: the work, then the paint that follows it.
    const painted = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const time = async (work) => {
      const start = performance.now();
      await work();
      await painted();
      return performance.now() - start;
    };
    const result = {};
    result.load = await time(async () => {
      document.getElementById('dialog-file-ok').click();
      while (!layers.length) await new Promise((resolve) => setTimeout(resolve, 5));
    });
    await new Promise((resolve) => setTimeout(resolve, 500));
    map.setView([46.5, 2.5], 6, { animate: false });
    await painted();
    result.pan = await time(() => map.panBy([200, 0], { animate: false }));
    result.zoom = await time(() => map.setZoom(7, { animate: false }));
    const checkbox = document.querySelector('#layer-list input[type="checkbox"]');
    result.hide = await time(() => checkbox.click());
    result.show = await time(() => checkbox.click());
    return result;
  });
  await page.locator('#layer-list li').click({ button: 'right' });
  await page.click('#toc-remove');
  await page.waitForFunction(() => layers.length === 0);
  return result;
}

async function main() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nexamap-benchmark-'));
  const steps = ['load', 'pan', 'zoom', 'hide', 'show'];
  console.log(`${os.cpus()[0].model.trim()}, ${Math.round(os.totalmem() / 2 ** 30)} GB, ${os.type()} ${os.release()}; median of ${RUNS} runs, ms\n`);
  console.log(`| Layer | File | ${steps.join(' | ')} |\n| --- | --- |${' ---: |'.repeat(steps.length)}`);
  try {
    for (const type of ['points', 'polygons']) {
      for (const count of SIZES) {
        const file = path.join(dir, `${type}-${count}.geojson`);
        fs.writeFileSync(file, JSON.stringify(makeLayer(type, count)));
        // One at a time: parallel runs would slow each other down.
        const results = await measure(file, dir);
        const cells = steps.map((step) => Math.round(median(results.map((result) => result[step]))));
        console.log(`| ${count.toLocaleString('en-US')} ${type} | ${(fs.statSync(file).size / 1e6).toFixed(1)} MB | ${cells.join(' | ')} |`);
      }
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

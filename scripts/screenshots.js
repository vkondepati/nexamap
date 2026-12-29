// Takes the screenshots in docs/images from the desktop app and the sample
// data:  node scripts/screenshots.js
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { _electron } = require('@playwright/test');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'docs', 'images');

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'nexamap-screenshots-'));
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  const app = await _electron.launch({
    executablePath: require(path.join(ROOT, 'electron-app/node_modules/electron')),
    args: [`--user-data-dir=${profile}`, '--force-device-scale-factor=1', path.join(ROOT, 'electron-app')],
    env,
  });
  try {
    const page = await app.firstWindow();
    page.on('dialog', (dialog) => dialog.accept());
    const settle = async () => {
      await page.waitForTimeout(700);
      await page.waitForFunction(() => document.querySelectorAll('#map img.leaflet-tile:not(.leaflet-tile-loaded)').length === 0);
      await page.waitForTimeout(400);
    };
    const shot = async (name) => { await settle(); await page.screenshot({ path: path.join(OUT, `${name}.png`) }); };
    const menu = async (button, item) => { await page.click(button); await page.click(item); };

    await page.waitForFunction(() => Array.isArray(layers) && map && typeof map.getCenter === 'function');
    await app.evaluate(({ dialog }, file) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [file] });
    }, path.join(ROOT, 'samples', 'cities-wgs84.geojson'));

    await menu('#btn-connect', '[data-conn="file"]');
    await page.click('#dialog-file-browse');
    // The path field would show a folder of the computer this runs on.
    await page.evaluate(() => {
      const input = document.getElementById('dialog-file-path');
      input.value = input.value.split(/[\\/]/).pop();
    });
    await shot('open-file');
    await page.click('#dialog-file-ok');
    await page.waitForFunction(() => layers.length === 1);

    await page.locator('#layer-list li').click({ button: 'right' });
    await page.click('#toc-label-field');
    await page.selectOption('#label-field-select', 'NAME');
    await page.selectOption('#label-placement', 'above');
    await page.click('#label-settings-ok');

    await page.click('#layer-list .sym-swatch');
    await page.locator('[id^="sym-color-"]').fill('#7a1f1f');
    await page.locator('[id^="sym-fill-"]').fill('#d7301f');
    await page.locator('[id^="sym-radius-"]').fill('9');
    await page.locator('[id^="sym-apply-"]').click();
    await shot('symbology');
    await page.locator('[id^="sym-close-"]').click();

    await menu('#btn-analysis', '[data-tool="buffer"]');
    await page.fill('#buffer-distance', '60');
    await page.selectOption('#buffer-units', 'kilometers');
    await page.click('#buffer-ok');
    await page.waitForFunction(() => layers.length === 2);
    await page.locator('#layer-list li').first().click();
    await page.evaluate(() => map.setView([46.2, 3.8], 6, { animate: false }));
    await shot('map');

    await menu('#btn-edit', '[data-tool="open-attributes"]');
    await shot('attributes');
  } finally {
    await app.close();
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

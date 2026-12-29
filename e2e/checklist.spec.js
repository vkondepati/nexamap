// The per-platform checks of docs/RELEASE_CHECKLIST.md.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { test, expect } = require('./app');

const CITIES = { Paris: [2.3522, 48.8566], Lyon: [4.8357, 45.764], Marseille: [5.3698, 43.2965] };

// The colour drawn on the map at a position, or null if nothing is.
function drawnColor(page, lonLat) {
  return page.evaluate(([lon, lat]) => {
    const canvas = document.querySelector('#map .leaflet-overlay-pane canvas');
    if (!canvas) return null;
    const box = canvas.getBoundingClientRect();
    const mapBox = map.getContainer().getBoundingClientRect();
    const point = map.latLngToContainerPoint([lat, lon]);
    const x = ((mapBox.left + point.x - box.left) * canvas.width) / box.width;
    const y = ((mapBox.top + point.y - box.top) * canvas.height) / box.height;
    const [r, g, b, a] = canvas.getContext('2d').getImageData(Math.round(x), Math.round(y), 1, 1).data;
    return a ? [r, g, b] : null;
  }, lonLat);
}

async function expectCities(page) {
  const features = await page.evaluate(() => layers[layers.length - 1].geojson.features);
  expect(features.map((feature) => feature.properties.NAME).sort()).toEqual(Object.keys(CITIES).sort());
  features.forEach((feature) => {
    const [lon, lat] = CITIES[feature.properties.NAME];
    expect(feature.geometry.coordinates[0]).toBeCloseTo(lon, 3);
    expect(feature.geometry.coordinates[1]).toBeCloseTo(lat, 3);
  });
  for (const position of Object.values(CITIES)) await expect.poll(() => drawnColor(page, position)).not.toBeNull();
}

const activeSymbology = (page) => page.evaluate(() => layerSym[activeLayerId]);

test('starts and draws the basemap', async ({ app }) => {
  await expect(app.page.locator('#project-title-name')).toHaveText('(unsaved)');
  // Map providers require this. A click only works if nothing covers it.
  await app.page.locator('#map .leaflet-control-attribution', { hasText: 'OpenStreetMap' }).click({ trial: true });
  await app.page.click('#close-attr-btn', { trial: true });
  await expect.poll(() => app.page.locator('img.leaflet-tile-loaded').evaluateAll(
    (tiles) => tiles.filter((tile) => tile.naturalWidth > 0).length,
  ), { timeout: 20000 }).toBeGreaterThan(0);
});

for (const file of ['cities-wgs84.geojson', 'cities-lambert93.geojson', 'cities-lambert93-shapefile.zip']) {
  test(`opens ${file}`, async ({ app }) => {
    await app.openFile(file);
    await expectCities(app.page);
    expect(app.messages).toEqual([]);
  });
}

test('opens a layer with 10,000 features', async ({ app }) => {
  const features = Array.from({ length: 10000 }, (_, id) => ({
    type: 'Feature',
    properties: { id },
    geometry: { type: 'Point', coordinates: [(id % 100) / 10, 40 + Math.floor(id / 100) / 10] },
  }));
  fs.writeFileSync(app.sample('large.geojson'), JSON.stringify({ type: 'FeatureCollection', features }));
  await app.openFile('large.geojson');
  await expect(app.page.locator('#attr-tbody tr')).toHaveCount(10000);
});

test('opens a .shp with its sidecar files', async ({ app }) => {
  const dir = path.dirname(app.sample('x'));
  // bsdtar (Windows, macOS) reads zip files; GNU tar on Linux does not.
  if (process.platform === 'linux') execFileSync('unzip', ['-q', app.sample('cities-lambert93-shapefile.zip'), '-d', dir]);
  else {
    const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot, 'System32', 'tar.exe') : 'tar';
    execFileSync(tar, ['-xf', app.sample('cities-lambert93-shapefile.zip'), '-C', dir]);
  }
  await app.openFile('cities_l93.shp', 'cities_l93.dbf', 'cities_l93.prj', 'cities_l93.shx');
  await expectCities(app.page);
});

test('clicking a point shows its attributes', async ({ app }) => {
  await app.openFile('cities-wgs84.geojson');
  // Let the zoom to the new layer finish; it would move the point.
  await app.page.waitForTimeout(500);
  const point = await app.page.evaluate(([lon, lat]) => {
    map.setView([lat, lon], 8, { animate: false });
    return map.latLngToContainerPoint([lat, lon]);
  }, CITIES.Lyon);
  await app.page.locator('#map').click({ position: point });
  await expect(app.page.locator('.leaflet-popup-content')).toContainText('Lyon');
});

test('buffers points by 10 km', async ({ app }) => {
  await app.openFile('cities-wgs84.geojson');
  await app.menu('#btn-analysis', '[data-tool="buffer"]');
  await app.page.fill('#buffer-distance', '10');
  await app.page.selectOption('#buffer-units', 'kilometers');
  await app.page.click('#buffer-ok');
  await expect.poll(() => app.page.evaluate(() => layers.length)).toBe(2);
  const radii = await app.page.evaluate(() => {
    const [source, buffer] = layers;
    return buffer.geojson.features.map((feature, i) => turf.distance(
      source.geojson.features[i], turf.point(feature.geometry.coordinates[0][0]), { units: 'kilometers' },
    ));
  });
  expect(radii).toHaveLength(3);
  radii.forEach((radius) => expect(Math.abs(radius - 10)).toBeLessThan(0.1));
});

test('changes the symbol colour, size and shape of a layer', async ({ app }) => {
  const { page } = app;
  await app.openFile('cities-wgs84.geojson');
  await page.click('#layer-list .sym-swatch');
  await page.locator('[id^="sym-color-"]').fill('#112233');
  await page.locator('[id^="sym-fill-"]').fill('#0000ff');
  await page.locator('[id^="sym-fillop-"]').fill('1');
  await page.locator('[id^="sym-radius-"]').fill('14');
  await page.locator('[id^="sym-apply-"]').click();
  await expect.poll(() => drawnColor(page, CITIES.Lyon)).toEqual([0, 0, 255]);
  await page.locator('[id^="sym-marker-"]').selectOption('triangle');
  await page.locator('[id^="sym-apply-"]').click();
  await expect(page.locator('.leaflet-marker-pane .leaflet-marker-icon')).toHaveCount(3);
  expect(await activeSymbology(page)).toMatchObject({ color: '#112233', radius: 14, markerType: 'triangle' });
});

test('turns labels on, off and on again', async ({ app }) => {
  const { page } = app;
  const label = page.locator('.leaflet-marker-pane').getByText('Lyon');
  const choose = async (button) => {
    await page.locator('#layer-list li').click({ button: 'right' });
    await page.click(button);
  };
  await app.openFile('cities-wgs84.geojson');
  await choose('#toc-label-field');
  await page.selectOption('#label-field-select', 'NAME');
  await page.click('#label-settings-ok');
  await expect(label).toHaveCount(1);
  await choose('#toc-toggle-labels');
  await expect(label).toHaveCount(0);
  await choose('#toc-toggle-labels');
  await expect(label).toHaveCount(1);
});

test('edits an attribute and saves it to the GeoJSON file', async ({ app }) => {
  const { page } = app;
  await app.openFile('cities-wgs84.geojson');
  await app.menu('#btn-edit', '[data-tool="edit-start"]');
  await app.menu('#btn-edit', '[data-tool="update-attributes"]');
  await page.locator('#attr-tbody td[data-key="NAME"]').first().fill('Renamed');
  const saved = await app.saveEdits(
    () => app.menu('#btn-edit', '[data-tool="edit-save"]'),
    app.sample('cities-wgs84.geojson'),
  );
  const names = JSON.parse(fs.readFileSync(saved, 'utf8')).features.map((feature) => feature.properties.NAME);
  expect(names).toContain('Renamed');
  await expect.poll(() => app.messages).toContain('Layer edits saved.');
});

test('draws a public ArcGIS REST layer', async ({ app }) => {
  await app.menu('#btn-connect', '[data-conn="arcgis-rest"]');
  await app.page.fill('#dialog-arcgis-rest-url', 'https://sampleserver6.arcgisonline.com/arcgis/rest/services/Census/MapServer/3');
  await app.page.click('#dialog-arcgis-rest-ok');
  await expect(app.page.locator('#layer-list li')).toHaveCount(1, { timeout: 20000 });
  await app.page.evaluate(() => map.setView([39, -98], 4, { animate: false }));
  await expect.poll(() => app.page.locator('img.leaflet-image-layer').evaluateAll(
    (images) => images.filter((image) => image.naturalWidth > 0).length,
  ), { timeout: 20000 }).toBeGreaterThan(0);
  // The features themselves, used for popups and selection.
  await expect.poll(() => app.page.evaluate(() => {
    let count = 0;
    layers[0].interactionLayer.eachFeature(() => { count += 1; });
    return count;
  }), { timeout: 20000 }).toBeGreaterThan(10);
});

test('saves, closes and reopens a project', async ({ app }) => {
  const { page } = app;
  await app.openFile('cities-wgs84.geojson');
  await page.click('#layer-list .sym-swatch');
  await page.locator('[id^="sym-color-"]').fill('#00aa55');
  await page.locator('[id^="sym-apply-"]').click();
  const { filePath, suggestedName } = await app.save('cities.nexamap', () => app.projectMenu('Save Project'));
  expect(suggestedName).toBe('project.nexamap');
  await app.projectMenu('Close Project');
  await expect(page.locator('#layer-list li')).toHaveCount(0);
  await app.chooseFiles([filePath], () => app.projectMenu('Open Project'));
  await expect(page.locator('#layer-list li')).toHaveCount(1);
  await expect(page.locator('#project-title-name')).toHaveText('(cities.nexamap)');
  await expectCities(page);
  expect((await activeSymbology(page)).color).toBe('#00aa55');
});

test('opens a .prj project from 0.9.0-beta.1 and saves it as .nexamap', async ({ app }) => {
  const { page } = app;
  const legacy = app.sample('old.prj');
  fs.copyFileSync(path.join(__dirname, 'fixtures', 'beta1-project.prj'), legacy);
  const original = fs.readFileSync(legacy, 'utf8');
  await app.chooseFiles([legacy], () => app.projectMenu('Open Project'));
  await expect(page.locator('#project-title-name')).toHaveText('(old.prj)');
  await expectCities(page);
  const { filePath, suggestedName } = await app.save('old.nexamap', () => app.projectMenu('Save Project'));
  expect(suggestedName).toBe('old.nexamap');
  expect(JSON.parse(fs.readFileSync(filePath, 'utf8')).layers).toHaveLength(1);
  expect(fs.readFileSync(legacy, 'utf8')).toBe(original);
  await expect(page.locator('#project-title-name')).toHaveText('(old.nexamap)');
});

test('prints the map with a north arrow and scale bar', async ({ app }) => {
  test.slow();
  const { page } = app;
  await app.openFile('cities-wgs84.geojson');
  await page.click('#btn-print');
  await app.print(async () => {
    await page.click('#print-settings-ok');
    await expect(page.locator('#pdf-print-layout .print-north')).toHaveText('N ↑');
    await expect(page.locator('#pdf-print-map .leaflet-control-scale')).toBeVisible();
    await expect(page.locator('#pdf-print-map path.leaflet-interactive')).toHaveCount(3);
    await expect(page.locator('#pdf-print-map .leaflet-control-attribution')).toContainText('OpenStreetMap');
  });
});

test('registers, stays signed in and signs out', async ({ app, target }) => {
  test.skip(target !== 'web', 'web only');
  const { page } = app;
  const name = `tester-${Date.now()}`;
  await page.click('#auth-open-register');
  await page.fill('#auth-name-input', 'Test Person');
  await page.fill('#auth-username-input', name);
  await page.fill('#auth-email-input', `${name}@example.com`);
  await page.fill('#auth-password-input', 'password-123');
  await page.click('#auth-submit-btn');
  await expect(page.locator('#auth-user-name')).toHaveText('Test Person');
  await page.reload();
  await expect(page.locator('#auth-user-name')).toHaveText('Test Person');
  await page.click('#auth-logout-btn');
  await expect(page.locator('#auth-logged-out')).toBeVisible();
});

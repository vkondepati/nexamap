const test = require('node:test');
const assert = require('node:assert/strict');
const proj4 = require('proj4');
const crs = require('../shared/core/crs');

crs.registerProjections(proj4);

function assertClose(actual, expected, tolerance, label) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: expected ${expected} ± ${tolerance}, got ${actual}`);
}

test('registers the projections offered in the file dialog', () => {
  ['EPSG:4326', 'EPSG:3857', 'EPSG:2154', 'EPSG:25832', 'EPSG:32633'].forEach((code) => {
    assert.equal(crs.isKnownCrs(code, proj4), true, code);
  });
  assert.equal(crs.isKnownCrs('EPSG:99999', proj4), false);
});

test('projections convert defining points exactly', () => {
  // Lambert 93 false origin: 3°E 46.5°N is (700000, 6600000) by definition
  const lambertOrigin = proj4('EPSG:4326', 'EPSG:2154', [3, 46.5]);
  assertClose(lambertOrigin[0], 700000, 0.01, 'Lambert 93 x');
  assertClose(lambertOrigin[1], 6600000, 0.01, 'Lambert 93 y');

  // UTM: easting 500000 on the equator is the zone's central meridian
  const utm33 = proj4('EPSG:32633', 'EPSG:4326', [500000, 0]);
  assertClose(utm33[0], 15, 1e-9, 'UTM 33N lon');
  assertClose(utm33[1], 0, 1e-9, 'UTM 33N lat');
  const utm32 = proj4('EPSG:25832', 'EPSG:4326', [500000, 0]);
  assertClose(utm32[0], 9, 1e-9, 'UTM 32N lon');
  assertClose(utm32[1], 0, 1e-9, 'UTM 32N lat');

  // Round trip away from the defining points
  const paris = [2.3522, 48.8566];
  const back = proj4('EPSG:2154', 'EPSG:4326', proj4('EPSG:4326', 'EPSG:2154', paris));
  assertClose(back[0], paris[0], 1e-7, 'round trip lon');
  assertClose(back[1], paris[1], 1e-7, 'round trip lat');
});

test('normalizeCrsName understands common CRS spellings', () => {
  assert.equal(crs.normalizeCrsName('EPSG:2154'), 'EPSG:2154');
  assert.equal(crs.normalizeCrsName('urn:ogc:def:crs:EPSG::2154'), 'EPSG:2154');
  assert.equal(crs.normalizeCrsName('urn:ogc:def:crs:EPSG:6.6:32633'), 'EPSG:32633');
  assert.equal(crs.normalizeCrsName('urn:ogc:def:crs:OGC:1.3:CRS84'), 'EPSG:4326');
  assert.equal(crs.normalizeCrsName('EPSG:900913'), 'EPSG:3857');
  assert.equal(crs.normalizeCrsName('http://www.opengis.net/def/crs/EPSG/0/25832'), 'EPSG:25832');
  assert.equal(crs.normalizeCrsName('not a crs'), null);
  assert.equal(crs.normalizeCrsName(''), null);
});

test('getDeclaredCrs reads the GeoJSON crs member', () => {
  assert.equal(crs.getDeclaredCrs({ type: 'FeatureCollection', crs: { type: 'name', properties: { name: 'urn:ogc:def:crs:EPSG::2154' } } }), 'EPSG:2154');
  assert.equal(crs.getDeclaredCrs({ type: 'FeatureCollection', features: [] }), null);
});

test('hasProjectedCoordinates distinguishes metres from degrees', () => {
  const degrees = {
    type: 'FeatureCollection',
    features: [{ type: 'Feature', geometry: { type: 'Polygon', coordinates: [[[2, 48], [3, 48], [3, 49], [2, 48]]] } }],
  };
  const metres = {
    type: 'FeatureCollection',
    features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: [261845.7, 6250566.7] } }],
  };
  const collection = { type: 'GeometryCollection', geometries: [{ type: 'Point', coordinates: [-20037508, 0] }] };
  assert.equal(crs.hasProjectedCoordinates(degrees), false);
  assert.equal(crs.hasProjectedCoordinates(metres), true);
  assert.equal(crs.hasProjectedCoordinates(collection), true);
  assert.equal(crs.hasProjectedCoordinates({ type: 'FeatureCollection', features: [] }), false);
});

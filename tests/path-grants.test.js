const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createPathGrants } = require('../electron-app/path-grants');

const root = path.resolve('/work/maps');

test('nothing is granted by default', () => {
  const grants = createPathGrants();
  assert.equal(grants.isGranted(path.join(root, 'a.geojson')), false);
  assert.equal(grants.isInGrantedFolder(root), false);
});

test('granted files are allowed, siblings are not', () => {
  const grants = createPathGrants();
  grants.grantFile(path.join(root, 'a.geojson'));
  assert.equal(grants.isGranted(path.join(root, 'a.geojson')), true);
  assert.equal(grants.isGranted(path.join(root, 'b.geojson')), false);
});

test('granted folders cover descendants but not traversal outside', () => {
  const grants = createPathGrants();
  grants.grantFolder(root);
  assert.equal(grants.isGranted(path.join(root, 'sub', 'x.geojson')), true);
  assert.equal(grants.isGranted(path.join(root, '..', 'secrets.txt')), false);
  assert.equal(grants.isGranted(path.join(root, 'sub', '..', '..', 'secrets.txt')), false);
  assert.equal(grants.isGranted(`${root}-other${path.sep}file.txt`), false);
});

test('the granted folder itself can be excluded (for deletion)', () => {
  const grants = createPathGrants();
  grants.grantFolder(root);
  assert.equal(grants.isInGrantedFolder(root), true);
  assert.equal(grants.isInGrantedFolder(root, { allowRoot: false }), false);
  assert.equal(grants.isInGrantedFolder(path.join(root, 'child'), { allowRoot: false }), true);
});

test('invalid paths are rejected', () => {
  const grants = createPathGrants();
  grants.grantFolder(root);
  assert.equal(grants.isGranted(''), false);
  assert.equal(grants.isGranted(null), false);
  assert.equal(grants.isGranted(`${root}${path.sep}a\0b`), false);
});

test('matching is case-insensitive on Windows and macOS only', () => {
  const win = createPathGrants({ platform: 'win32' });
  win.grantFile(path.join(root, 'Layer.GeoJSON'));
  assert.equal(win.isGranted(path.join(root, 'layer.geojson')), true);

  const linux = createPathGrants({ platform: 'linux' });
  linux.grantFile(path.join(root, 'Layer.GeoJSON'));
  assert.equal(linux.isGranted(path.join(root, 'layer.geojson')), false);
});

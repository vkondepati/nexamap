const test = require('node:test');
const assert = require('node:assert/strict');

const {
  serializeProjectLayer, isProjectPath, toProjectPath, parseProject, PROJECT_VERSION,
} = require('../shared/core/project-io');

test('serializeProjectLayer preserves GeoJSON layer fields', () => {
  const layerEntry = {
    id: 'layer-1',
    name: 'Roads',
    visible: true,
    geometryType: 'LineString',
    sourcePath: 'roads.geojson',
    sourceType: 'geojson',
    geojson: { type: 'FeatureCollection', features: [] },
  };
  const serialized = serializeProjectLayer(layerEntry, {
    layerSym: {},
    layerLabels: {},
    getDefaultSymbology: () => ({ color: '#ff7800' }),
    labelStyleDefaults: { fontSize: 12 },
  });
  assert.equal(serialized.sourceType, 'geojson');
  assert.equal(serialized.sourcePath, 'roads.geojson');
  assert.deepEqual(serialized.geojson, { type: 'FeatureCollection', features: [] });
  assert.equal(serialized.crs, 'EPSG:4326');
  assert.equal(serialized.serviceMetadata, null);
});

test('serializeProjectLayer preserves ArcGIS REST metadata', () => {
  const layerEntry = {
    id: 'layer-2',
    name: 'Wildfire',
    visible: false,
    geometryType: 'Polygon',
    sourcePath: 'https://sampleserver6.arcgisonline.com/arcgis/rest/services/Wildfire/FeatureServer/2',
    sourceType: 'arcgis-rest',
    geojson: null,
    serviceMetadata: { id: 2, name: 'Wildfire Response Polygons' },
  };
  const serialized = serializeProjectLayer(layerEntry, {
    layerSym: {},
    layerLabels: {},
    getDefaultSymbology: () => ({ color: '#ff7800' }),
    labelStyleDefaults: { fontSize: 12 },
  });
  assert.equal(serialized.sourceType, 'arcgis-rest');
  assert.equal(serialized.visible, false);
  assert.deepEqual(serialized.serviceMetadata, { id: 2, name: 'Wildfire Response Polygons' });
  assert.equal(serialized.geojson, null);
  assert.equal(serialized.crs, null);
});

test('serializeProjectLayer merges default label options when labels exist', () => {
  const layerEntry = {
    id: 'layer-3',
    name: 'Parcels',
    visible: true,
    geometryType: 'Polygon',
    sourcePath: null,
    sourceType: 'geojson',
    geojson: { type: 'FeatureCollection', features: [] },
  };
  const serialized = serializeProjectLayer(layerEntry, {
    layerSym: {},
    layerLabels: {
      'layer-3': {
        columnName: 'parcel_id',
        enabled: true,
        options: { color: '#112233' },
      },
    },
    getDefaultSymbology: () => ({ color: '#ff7800' }),
    labelStyleDefaults: { fontSize: 12, color: '#000000', placement: 'center' },
  });

  assert.deepEqual(serialized.labels, {
    columnName: 'parcel_id',
    enabled: true,
    options: { fontSize: 12, color: '#112233', placement: 'center' },
  });
});

test('project paths get the .nexamap extension and legacy .prj is replaced', () => {
  assert.equal(toProjectPath('project'), 'project.nexamap');
  assert.equal(toProjectPath('C:\\maps\\Roads.PRJ'), 'C:\\maps\\Roads.nexamap');
  assert.equal(toProjectPath('/maps/roads.nexamap'), '/maps/roads.nexamap');
  assert.equal(isProjectPath('/maps/roads.NEXAMAP'), true);
  assert.equal(isProjectPath('/maps/roads.prj'), false);
  assert.equal(isProjectPath(null), false);
});

test('parseProject accepts existing projects and explains files it cannot open', () => {
  assert.deepEqual(parseProject('{"type":"NexaMapProject","version":1,"layers":[]}').layers, []);
  assert.throws(() => parseProject('PROJCS["RGF93 / Lambert-93",GEOGCS["RGF93"]]'), /not a NexaMap project/);
  assert.throws(() => parseProject('{"type":"FeatureCollection","features":[]}'), /not a NexaMap project/);
  assert.throws(() => parseProject(JSON.stringify({ version: PROJECT_VERSION + 1, layers: [] })), /newer version/);
});

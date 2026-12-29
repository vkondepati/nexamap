(function initProjectIoCore(globalScope) {
  const root = globalScope || window;
  root.NexaMapCore = root.NexaMapCore || {};

  const PROJECT_EXTENSION = '.nexamap';
  // Used up to 0.9.0-beta.1; shapefiles use the same extension for their
  // coordinate system.
  const LEGACY_PROJECT_EXTENSION = '.prj';
  const PROJECT_VERSION = 1;

  function isProjectPath(filePath) {
    return String(filePath || '').toLowerCase().endsWith(PROJECT_EXTENSION);
  }

  // Gives a file name the project extension, replacing a legacy one.
  function toProjectPath(filePath) {
    const value = String(filePath || '') || 'project';
    if (isProjectPath(value)) return value;
    const isLegacy = value.toLowerCase().endsWith(LEGACY_PROJECT_EXTENSION);
    return (isLegacy ? value.slice(0, -LEGACY_PROJECT_EXTENSION.length) : value) + PROJECT_EXTENSION;
  }

  function parseProject(content) {
    let data = null;
    try {
      data = JSON.parse(content);
    } catch (_err) {
      // Reported below: a shapefile's .prj is the usual cause.
    }
    if (!data || !Array.isArray(data.layers)) throw new Error('This is not a NexaMap project file.');
    if (Number(data.version) > PROJECT_VERSION) {
      throw new Error('This project was saved by a newer version of NexaMap. Update NexaMap to open it.');
    }
    return data;
  }

  function serializeProjectLayer(layerEntry, deps) {
    const {
      layerSym,
      layerLabels,
      getDefaultSymbology,
      labelStyleDefaults,
    } = deps;

    return {
      id: layerEntry.id,
      name: layerEntry.name,
      visible: layerEntry.visible !== false,
      geometryType: layerEntry.geometryType,
      sourcePath: layerEntry.sourcePath || null,
      sourceType: layerEntry.sourceType || 'geojson',
      serviceMetadata: layerEntry.sourceType === 'arcgis-rest' ? (layerEntry.serviceMetadata || null) : null,
      geojson: layerEntry.geojson || null,
      // Coordinate system of `geojson`; projects without it predate EPSG:4326 storage.
      crs: layerEntry.geojson ? 'EPSG:4326' : null,
      symbology: layerSym[layerEntry.id] || getDefaultSymbology(layerEntry.geometryType || 'Point'),
      labels: layerLabels[layerEntry.id]
        ? {
            columnName: layerLabels[layerEntry.id].columnName,
            enabled: layerLabels[layerEntry.id].enabled !== false,
            options: Object.assign({}, labelStyleDefaults, layerLabels[layerEntry.id].options || {}),
          }
        : null,
    };
  }

  const api = {
    PROJECT_EXTENSION,
    PROJECT_VERSION,
    isProjectPath,
    toProjectPath,
    parseProject,
    serializeProjectLayer,
  };
  root.NexaMapCore.projectIo = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

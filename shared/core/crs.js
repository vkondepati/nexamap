(function initCrsCore(globalScope) {
  const root = globalScope || window;
  root.NexaMapCore = root.NexaMapCore || {};

  // All layer geometry is kept in EPSG:4326 (longitude, latitude): it is what
  // Leaflet draws, what map clicks and edits produce, what Turf expects, and
  // what the GeoJSON specification requires for saved files.
  const DATA_CRS = 'EPSG:4326';

  // proj4 only ships EPSG:4326 and EPSG:3857. These are the extra systems
  // offered in the file dialog.
  const PROJECTION_DEFINITIONS = {
    'EPSG:2154': '+proj=lcc +lat_0=46.5 +lon_0=3 +lat_1=49 +lat_2=44 +x_0=700000 +y_0=6600000 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs',
    'EPSG:25832': '+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs',
    'EPSG:32633': '+proj=utm +zone=33 +datum=WGS84 +units=m +no_defs',
  };

  function registerProjections(proj4Lib) {
    const lib = proj4Lib || root.proj4;
    if (typeof lib !== 'function' || typeof lib.defs !== 'function') return false;
    Object.entries(PROJECTION_DEFINITIONS).forEach(([code, definition]) => {
      if (!lib.defs(code)) lib.defs(code, definition);
    });
    return true;
  }

  function isKnownCrs(code, proj4Lib) {
    const lib = proj4Lib || root.proj4;
    if (!code || typeof lib !== 'function' || typeof lib.defs !== 'function') return false;
    return !!lib.defs(code);
  }

  // Normalizes the names found in GeoJSON `crs` members and service metadata,
  // e.g. "urn:ogc:def:crs:EPSG::2154", "EPSG:2154", "urn:ogc:def:crs:OGC:1.3:CRS84".
  function normalizeCrsName(name) {
    const value = String(name || '').trim();
    if (!value) return null;
    if (/CRS:?84$/i.test(value)) return 'EPSG:4326';
    const match = value.match(/EPSG(?::+|\/|\s*)(?:[\d.]*[:/])?(\d{4,6})$/i);
    if (!match) return null;
    const code = match[1];
    if (code === '900913' || code === '3785' || code === '102100' || code === '102113') return 'EPSG:3857';
    return `EPSG:${code}`;
  }

  function getDeclaredCrs(geojson) {
    const member = geojson && geojson.crs;
    if (!member || typeof member !== 'object') return null;
    const props = member.properties || {};
    return normalizeCrsName(props.name || props.code || '');
  }

  function collectSampleCoordinates(geojson, limit = 500) {
    const out = [];
    function walk(coords) {
      if (out.length >= limit || !Array.isArray(coords)) return;
      if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
        out.push(coords);
        return;
      }
      coords.forEach(walk);
    }
    function walkGeometry(geometry) {
      if (!geometry || out.length >= limit) return;
      if (geometry.type === 'GeometryCollection') {
        (geometry.geometries || []).forEach(walkGeometry);
        return;
      }
      walk(geometry.coordinates);
    }
    if (!geojson) return out;
    if (geojson.type === 'FeatureCollection') {
      (geojson.features || []).forEach((feature) => walkGeometry(feature && feature.geometry));
    } else if (geojson.type === 'Feature') {
      walkGeometry(geojson.geometry);
    } else {
      walkGeometry(geojson);
    }
    return out;
  }

  // True when coordinates cannot be longitude/latitude degrees, i.e. they are
  // projected metres (older NexaMap projects stored EPSG:3857 coordinates).
  function hasProjectedCoordinates(geojson) {
    return collectSampleCoordinates(geojson).some(([x, y]) => Math.abs(x) > 180 || Math.abs(y) > 90);
  }

  root.NexaMapCore.crs = {
    DATA_CRS,
    PROJECTION_DEFINITIONS,
    registerProjections,
    isKnownCrs,
    normalizeCrsName,
    getDeclaredCrs,
    hasProjectedCoordinates,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = root.NexaMapCore.crs;
  }
})(typeof window !== 'undefined' ? window : globalThis);

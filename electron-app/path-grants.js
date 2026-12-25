const path = require('path');

// Tracks which files and folders the user has explicitly chosen (through a
// native dialog, the OS shell or a confirmation prompt) during this session.
// The main process only touches the filesystem on the renderer's behalf for
// granted paths, so injected page content cannot read, write or delete
// arbitrary files.
function createPathGrants({ platform = process.platform } = {}) {
  const caseInsensitive = platform === 'win32' || platform === 'darwin';
  const files = new Set();
  const folders = new Set();

  function normalize(targetPath) {
    if (typeof targetPath !== 'string' || !targetPath.trim()) return null;
    if (targetPath.includes('\0')) return null;
    return path.resolve(targetPath);
  }

  function toKey(resolved) {
    return caseInsensitive ? resolved.toLowerCase() : resolved;
  }

  function isWithin(childKey, parentKey, allowRoot) {
    const rel = path.relative(parentKey, childKey);
    if (rel === '') return allowRoot;
    return !rel.startsWith('..') && !path.isAbsolute(rel);
  }

  function grantFile(targetPath) {
    const resolved = normalize(targetPath);
    if (resolved) files.add(toKey(resolved));
    return resolved;
  }

  function grantFolder(targetPath) {
    const resolved = normalize(targetPath);
    if (resolved) folders.add(toKey(resolved));
    return resolved;
  }

  function isInGrantedFolder(targetPath, { allowRoot = true } = {}) {
    const resolved = normalize(targetPath);
    if (!resolved) return false;
    const key = toKey(resolved);
    for (const folder of folders) {
      if (isWithin(key, folder, allowRoot)) return true;
    }
    return false;
  }

  function isGranted(targetPath) {
    const resolved = normalize(targetPath);
    if (!resolved) return false;
    return files.has(toKey(resolved)) || isInGrantedFolder(resolved);
  }

  return {
    normalize,
    grantFile,
    grantFolder,
    isGranted,
    isInGrantedFolder,
  };
}

module.exports = { createPathGrants };

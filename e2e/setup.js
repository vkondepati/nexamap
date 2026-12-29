// Electron downloads its binary the first time it is required. Do that once,
// before the parallel workers start.
module.exports = () => {
  if (!process.env.NEXAMAP_EXECUTABLE) require('../electron-app/node_modules/electron');
};

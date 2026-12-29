// Catches mistakes that only show up when the code runs. Not a style guide.
const globals = require('globals');

const rules = {
  'no-undef': 'error', 'no-dupe-keys': 'error', 'no-unreachable': 'error', 'no-const-assign': 'error',
};
const node = { ...globals.node };
// Classic scripts that share one page, with the map libraries as globals.
const browser = {
  ...globals.browser, L: 'readonly', turf: 'readonly', proj4: 'readonly', shp: 'readonly', module: 'readonly',
};

module.exports = [
  { ignores: ['**/node_modules/', '**/dist/', 'archive/', 'examples/', '.claude/'] },
  { files: ['**/*.js'], languageOptions: { sourceType: 'commonjs', globals: node }, rules },
  {
    files: ['electron-app/renderer/**/*.js', 'shared/**/*.js', 'web-app/auth.js', 'web-app/project-menu.js'],
    languageOptions: { sourceType: 'script', globals: browser },
    rules,
  },
  {
    // Test code that runs inside the app's page.
    files: ['e2e/**/*.js', 'scripts/benchmark.js', 'scripts/screenshots.js'],
    languageOptions: {
      globals: { ...node, ...browser, map: 'readonly', layers: 'readonly', layerSym: 'readonly', activeLayerId: 'readonly' },
    },
  },
];

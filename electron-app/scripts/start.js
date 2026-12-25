// Starts the app with Electron. Clears ELECTRON_RUN_AS_NODE, which some
// editors (e.g. VS Code terminals) set and which makes Electron run as plain
// Node.js instead of opening the app.
const { spawn } = require('child_process');
const path = require('path');
const electronPath = require('electron');

const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;

const child = spawn(electronPath, ['.', ...process.argv.slice(2)], {
  cwd: path.join(__dirname, '..'),
  env,
  stdio: 'inherit',
});
child.on('exit', (code, signal) => process.exit(signal ? 1 : (code ?? 0)));

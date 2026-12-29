// electron-builder afterPack hook. Packaging breaks the signature that
// Electron ships with, and macOS then calls the app damaged and offers no way
// to open it. An ad-hoc signature needs no certificate and makes it valid.
// When a certificate is configured, electron-builder replaces this signature.
const { execFileSync } = require('child_process');
const path = require('path');

module.exports = async ({ electronPlatformName, appOutDir, packager }) => {
  if (electronPlatformName !== 'darwin' || process.platform !== 'darwin') return;
  const app = path.join(appOutDir, `${packager.appInfo.productFilename}.app`);
  execFileSync('codesign', ['--force', '--deep', '--sign', '-', app], { stdio: 'inherit' });
  execFileSync('codesign', ['--verify', '--deep', '--strict', app], { stdio: 'inherit' });
};

// Prints the body of one version's section of CHANGELOG.md, for release notes.
// Usage: node scripts/changelog-section.js 0.9.0-beta.1
const fs = require('fs');
const path = require('path');

const version = process.argv[2];
if (!version) {
  console.error('Usage: node scripts/changelog-section.js <version>');
  process.exit(1);
}

const changelog = fs.readFileSync(path.join(__dirname, '..', 'CHANGELOG.md'), 'utf8');
const lines = changelog.split(/\r?\n/);
const start = lines.findIndex((line) => line.startsWith(`## [${version}]`));
if (start === -1) {
  console.error(`CHANGELOG.md has no section for ${version}.`);
  process.exit(1);
}
let end = lines.findIndex((line, i) => i > start && /^## \[/.test(line));
if (end === -1) end = lines.length;
// Link references such as "[0.9.0]: https://..." at the end belong to the whole file.
const section = lines.slice(start + 1, end).filter((line) => !/^\[[^\]]+\]:\s/.test(line));
// Relative links do not work on a release page.
const files = `https://github.com/vkondepati/nexamap/blob/v${version}/`;
const notes = section.join('\n').trim().replace(/\]\((?!https?:|#)/g, `](${files}`);
process.stdout.write(`${notes}\n`);

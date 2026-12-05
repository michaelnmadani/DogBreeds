// Copies the web app into www/, which Capacitor bundles into the iOS and
// Android apps. The site itself is served straight from the repo root.
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const out = path.join(root, 'www');
const include = ['index.html', 'manifest.webmanifest', 'css', 'js', 'icons'];

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);
for (const item of include) {
  fs.cpSync(path.join(root, item), path.join(out, item), { recursive: true });
}
console.log(`Copied ${include.join(', ')} to www/`);

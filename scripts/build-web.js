// Copies the web app into www/. Capacitor bundles www/ into the iOS and
// Android apps, and Vercel publishes it (vercel.json). GitHub Pages serves
// the same files straight from the repo root.
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const out = path.join(root, 'www');
const include = ['index.html', 'manifest.webmanifest', 'sw.js', 'css', 'js', 'fonts', 'icons', 'cats'];

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);
for (const item of include) {
  fs.cpSync(path.join(root, item), path.join(out, item), { recursive: true });
}
console.log(`Copied ${include.join(', ')} to www/`);

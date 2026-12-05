// Renders every image asset from the artwork in js/art.js:
//   - web icons, favicon and the link-preview (Open Graph) image in icons/
//   - Android launcher icons and splash screens (light and dark)
//   - the iOS app icon and splash screens (light and dark)
// Run after changing js/art.js:  node scripts/render-art.js
// Needs Playwright's Chromium (set CHROMIUM_PATH to use a specific binary).
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const art = require('../js/art.js');

const ROOT = path.join(__dirname, '..');
const INK = art.colours.ink;
const LIGHT_BG = '#FBF5EA';
const DARK_BG = '#16131F';

const write = (file, data) => {
  const full = path.join(ROOT, file);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, data);
};

// PNG encoder, so images can be written without an alpha channel
// (the App Store rejects app icons that have one)
function encodePng(width, height, rgba, alpha) {
  const channels = alpha ? 4 : 3;
  const rows = [];
  for (let y = 0; y < height; y++) {
    const row = Buffer.alloc(1 + width * channels);
    for (let x = 0; x < width; x++) for (let c = 0; c < channels; c++) row[1 + x * channels + c] = rgba[(y * width + x) * 4 + c];
    rows.push(row);
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32(body) >>> 0);
    return Buffer.concat([len, body, crc]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = alpha ? 6 : 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', zlib.deflateSync(Buffer.concat(rows), { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// Draws SVG markup at an exact pixel size
async function svgToPng(page, markup, width, height, { alpha = true } = {}) {
  const sized = markup.replace('<svg ', `<svg width="${width}" height="${height}" `);
  const base64 = await page.evaluate(async ({ sized, width, height }) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(sized);
    await img.decode();
    const g = canvas.getContext('2d');
    g.drawImage(img, 0, 0, width, height);
    const data = g.getImageData(0, 0, width, height).data;
    let binary = '';
    for (let i = 0; i < data.length; i += 0x8000) binary += String.fromCharCode.apply(null, data.subarray(i, i + 0x8000));
    return btoa(binary);
  }, { sized, width, height });
  return encodePng(width, height, Buffer.from(base64, 'base64'), alpha);
}

const inner = markup => markup.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
// The icon tile centred on a plain background
function splash(width, height, background) {
  const size = Math.round(Math.min(width, height) * 0.3);
  const icon = art.appIcon({ face: 0.98, radius: 116 });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="${background}"/>` +
    `<svg x="${(width - size) / 2}" y="${(height - size) / 2}" width="${size}" height="${size}" viewBox="0 0 512 512">${inner(icon)}</svg></svg>`;
}

function linkPreviewHtml() {
  const font = name => fs.readFileSync(path.join(ROOT, 'fonts', `${name}.woff2`)).toString('base64');
  const chip = text => `<span style="background:#fff;border:3px solid #EADFCB;border-radius:99px;padding:10px 24px;font:800 26px Nunito">${text}</span>`;
  return `<html><head><style>
    @font-face { font-family: Fredoka; src: url(data:font/woff2;base64,${font('fredoka')}) format('woff2'); font-weight: 300 700; }
    @font-face { font-family: Nunito; src: url(data:font/woff2;base64,${font('nunito')}) format('woff2'); font-weight: 200 1000; }
    body { margin: 0; width: 1200px; height: 630px; color: ${INK}; background: radial-gradient(700px 500px at 105% -10%, #FFE2AD, transparent 65%), radial-gradient(600px 460px at -10% 110%, #DCD4FF, transparent 65%), ${LIGHT_BG}; display: flex; align-items: center; }
  </style></head><body>
    <div style="padding-left:72px;width:600px;flex-shrink:0">
      <div style="display:flex;align-items:center;gap:18px;font:600 44px Fredoka"><div style="width:84px;height:84px">${art.appIcon({ face: 0.98, radius: 116 })}</div>Breed Finder</div>
      <div style="font:600 70px/1.08 Fredoka;letter-spacing:-1px;margin:34px 0 30px">Find your perfect dog or cat breed</div>
      <div style="display:flex;gap:12px;flex-wrap:wrap">${chip('12 questions')}${chip('100+ breeds')}${chip('Honest health notes')}</div>
    </div>
    <div style="width:560px;margin-left:-10px">${art.fixed(art.hero())}</div>
  </body></html>`;
}

(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const page = await browser.newPage();

  // ── Web ────────────────────────────────────────────────────────────────
  const rounded = art.appIcon({ face: 0.98, radius: 116 });
  write('icons/favicon.svg', rounded + '\n');
  write('icons/icon-192.png', await svgToPng(page, rounded, 192, 192));
  write('icons/icon-512.png', await svgToPng(page, rounded, 512, 512));
  // Maskable icons are cropped to a circle or squircle, so the face stays inside the safe zone
  write('icons/icon-maskable-512.png', await svgToPng(page, art.appIcon({ face: 0.76 }), 512, 512, { alpha: false }));
  write('icons/apple-touch-icon.png', await svgToPng(page, art.appIcon({ face: 0.92 }), 180, 180, { alpha: false }));

  const preview = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await preview.setContent(linkPreviewHtml());
  await preview.evaluate(() => document.fonts.ready);
  write('icons/og-image.png', await preview.screenshot());
  await preview.close();

  // ── Android ────────────────────────────────────────────────────────────
  const res = 'android/app/src/main/res/';
  if (fs.existsSync(path.join(ROOT, res))) {
    const densities = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
    for (const [name, k] of Object.entries(densities)) {
      write(`${res}mipmap-${name}/ic_launcher.png`, await svgToPng(page, rounded, 48 * k, 48 * k));
      write(`${res}mipmap-${name}/ic_launcher_round.png`, await svgToPng(page, art.appIcon({ face: 0.84, shape: 'circle' }), 48 * k, 48 * k));
      // Adaptive icon foreground: only the middle 61% is guaranteed to be visible
      write(`${res}mipmap-${name}/ic_launcher_foreground.png`, await svgToPng(page, art.appIcon({ face: 0.7, background: null }), 108 * k, 108 * k));
    }
    write(`${res}drawable/ic_launcher_background.xml`, `<?xml version="1.0" encoding="utf-8"?>\n<!-- Adaptive icon background: the app icon's ink colour -->\n<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">\n    <solid android:color="${INK}" />\n</shape>\n`);
    const colours = bg => `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="splash_background">${bg}</color>\n</resources>\n`;
    write(`${res}values/splash.xml`, colours(LIGHT_BG));
    write(`${res}values-night/splash.xml`, colours(DARK_BG));
    // Splash screens at every size the Capacitor template ships, plus dark (night) versions
    const dirs = fs.readdirSync(path.join(ROOT, res)).filter(d => d.startsWith('drawable') && !d.includes('night') && fs.existsSync(path.join(ROOT, res, d, 'splash.png')));
    for (const dir of dirs) {
      const head = fs.readFileSync(path.join(ROOT, res, dir, 'splash.png'));
      const w = head.readUInt32BE(16), h = head.readUInt32BE(20);
      write(`${res}${dir}/splash.png`, await svgToPng(page, splash(w, h, LIGHT_BG), w, h, { alpha: false }));
      const night = dir === 'drawable' ? 'drawable-night' : dir.replace(/^drawable-(port|land)-/, 'drawable-$1-night-');
      write(`${res}${night}/splash.png`, await svgToPng(page, splash(w, h, DARK_BG), w, h, { alpha: false }));
    }
  }

  // ── iOS ────────────────────────────────────────────────────────────────
  const assets = 'ios/App/App/Assets.xcassets/';
  if (fs.existsSync(path.join(ROOT, assets))) {
    write(`${assets}AppIcon.appiconset/AppIcon-512@2x.png`, await svgToPng(page, art.appIcon({ face: 0.92 }), 1024, 1024, { alpha: false }));
    const light = await svgToPng(page, splash(2732, 2732, LIGHT_BG), 2732, 2732, { alpha: false });
    const dark = await svgToPng(page, splash(2732, 2732, DARK_BG), 2732, 2732, { alpha: false });
    const scales = { '1x': '-2', '2x': '-1', '3x': '' };
    const images = [];
    for (const [scale, suffix] of Object.entries(scales)) {
      write(`${assets}Splash.imageset/splash-2732x2732${suffix}.png`, light);
      write(`${assets}Splash.imageset/splash-dark-2732x2732${suffix}.png`, dark);
      images.push({ idiom: 'universal', filename: `splash-2732x2732${suffix}.png`, scale });
      images.push({ idiom: 'universal', filename: `splash-dark-2732x2732${suffix}.png`, scale, appearances: [{ appearance: 'luminosity', value: 'dark' }] });
    }
    write(`${assets}Splash.imageset/Contents.json`, JSON.stringify({ images, info: { version: 1, author: 'xcode' } }, null, 2) + '\n');
  }

  await browser.close();
  console.log('Rendered web, Android and iOS artwork from js/art.js');
})();

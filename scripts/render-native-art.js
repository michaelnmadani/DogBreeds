// Renders the app icon / splash artwork (from icons/favicon.svg) into the native projects at the
// template's exact sizes. PNGs are encoded here so they can be RGB (no alpha),
// which App Store icons require. Run after `npx cap add`: node scripts/render-native-art.js
const { chromium } = require('playwright');
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const R = require('path').join(__dirname, '..') + '/';
const svg = fs.readFileSync(R + 'icons/favicon.svg', 'utf8');
const paw = svg.match(/<g fill="#fff">[\s\S]*<\/g>/)[0];
const grad = svg.match(/<defs>[\s\S]*<\/defs>/)[0];

function png(width, height, rgba, alpha) {
  const ch = alpha ? 4 : 3, rows = [];
  for (let y = 0; y < height; y++) {
    const row = Buffer.alloc(1 + width * ch);
    for (let x = 0; x < width; x++) for (let c = 0; c < ch; c++) row[1 + x * ch + c] = rgba[(y * width + x) * 4 + c];
    rows.push(row);
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = alpha ? 6 : 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(Buffer.concat(rows), { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// SVG builders (512 viewBox)
const scaled = s => paw.replace('<g fill="#fff">', `<g fill="#fff" transform="translate(256 256) scale(${s}) translate(-256 -256)">`);
const icon = {
  rounded: () => `${grad}<rect width="512" height="512" rx="112" fill="url(#g)"/>${scaled(1)}`,
  square: () => `${grad}<rect width="512" height="512" fill="url(#g)"/>${scaled(0.9)}`,
  round: () => `${grad}<circle cx="256" cy="256" r="256" fill="url(#g)"/>${scaled(0.8)}`,
  foreground: () => scaled(0.72),
};

async function render(page, w, h, bodyHtml, alpha) {
  const b64 = await page.evaluate(async ({ w, h, bodyHtml, alpha }) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(bodyHtml);
    await img.decode();
    g.drawImage(img, 0, 0, w, h);
    const data = g.getImageData(0, 0, w, h).data;
    let s = ''; for (let i = 0; i < data.length; i += 0x8000) s += String.fromCharCode.apply(null, data.subarray(i, i + 0x8000));
    return btoa(s);
  }, { w, h, bodyHtml, alpha });
  return png(w, h, Buffer.from(b64, 'base64'), alpha);
}
const svgDoc = (w, h, inner, bg) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${bg ? `<rect width="${w}" height="${h}" fill="${bg}"/>` : ''}${inner}</svg>`;
const iconSvg = (size, kind) => svgDoc(size, size, `<svg width="${size}" height="${size}" viewBox="0 0 512 512">${icon[kind]()}</svg>`);
function splashSvg(w, h, bg) {
  const s = Math.round(Math.min(w, h) * 0.28);
  return svgDoc(w, h, `<svg x="${(w - s) / 2}" y="${(h - s) / 2}" width="${s}" height="${s}" viewBox="0 0 512 512">${icon.rounded()}</svg>`, bg);
}

(async () => {
  const b = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const p = await b.newPage();
  const write = (file, buf) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, buf); };
  const res = R + 'android/app/src/main/res/';
  const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  for (const [d, k] of Object.entries(dens)) {
    write(`${res}mipmap-${d}/ic_launcher.png`, await render(p, 48 * k, 48 * k, iconSvg(48 * k, 'rounded'), true));
    write(`${res}mipmap-${d}/ic_launcher_round.png`, await render(p, 48 * k, 48 * k, iconSvg(48 * k, 'round'), true));
    write(`${res}mipmap-${d}/ic_launcher_foreground.png`, await render(p, 108 * k, 108 * k, iconSvg(108 * k, 'foreground'), true));
  }
  // Splash screens at every size the template ships, plus dark (night) versions
  const splashFiles = fs.readdirSync(res).filter(d => d.startsWith('drawable') && !d.includes('night')).map(d => res + d + '/splash.png').filter(f => fs.existsSync(f));
  for (const f of splashFiles) {
    const head = fs.readFileSync(f); const w = head.readUInt32BE(16), h = head.readUInt32BE(20);
    write(f, await render(p, w, h, splashSvg(w, h, '#f7f6f3'), false));
    const dir = path.basename(path.dirname(f));
    const night = dir === 'drawable' ? 'drawable-night' : dir.replace(/^drawable-(port|land)-/, 'drawable-$1-night-');
    write(`${res}${night}/splash.png`, await render(p, w, h, splashSvg(w, h, '#141416'), false));
  }
  // iOS: 1024 app icon (opaque RGB) and the universal splash image set
  const ios = R + 'ios/App/App/Assets.xcassets/';
  write(`${ios}AppIcon.appiconset/AppIcon-512@2x.png`, await render(p, 1024, 1024, iconSvg(1024, 'square'), false));
  const splash = await render(p, 2732, 2732, splashSvg(2732, 2732, '#f7f6f3'), false);
  for (const n of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) write(`${ios}Splash.imageset/${n}`, splash);
  await b.close();
  console.log('android splash files:', splashFiles.length);
})();

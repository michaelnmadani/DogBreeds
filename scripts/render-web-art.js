// Renders the web icons (favicon PNGs, maskable, Apple touch) and the
// Open Graph preview image from icons/favicon.svg. Run: node scripts/render-web-art.js
const { chromium } = require('playwright');
const fs = require('fs');
const svg = fs.readFileSync(require('path').join(__dirname, '..', 'icons', 'favicon.svg'), 'utf8');
// Full-bleed variant (no rounded corners) for maskable / iOS / store icons, with the paw scaled into the safe zone
const fullBleed = (scale) => svg.replace('rx="112" ', '').replace('<g fill="#fff">', `<g fill="#fff" transform="translate(256 256) scale(${scale}) translate(-256 -256)">`);
const out = require('path').join(__dirname, '..') + '/';
const jobs = [
  ['icons/icon-192.png', svg, 192], ['icons/icon-512.png', svg, 512],
  ['icons/icon-maskable-512.png', fullBleed(0.78), 512], ['icons/apple-touch-icon.png', fullBleed(0.9), 180],
];
(async () => {
  const b = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  for (const [file, markup, size] of jobs) {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    await p.setContent(`<html><body style="margin:0;background:transparent">${markup.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
    await p.screenshot({ path: out + file, omitBackground: true });
    await p.close();
  }
  // Social preview (Open Graph) 1200×630
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.setContent(`<html><body style="margin:0;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif">
    <div style="width:1200px;height:630px;background:linear-gradient(135deg,#f08a4b,#6b4f99);display:flex;align-items:center;gap:56px;padding:0 80px;box-sizing:border-box;color:#fff">
      ${svg.replace('<svg ', '<svg width="260" height="260" style="flex-shrink:0;filter:drop-shadow(0 12px 30px rgba(0,0,0,.25))" ')}
      <div>
        <div style="font-size:84px;font-weight:800;letter-spacing:-2px;line-height:1">Breed Finder</div>
        <div style="font-size:40px;font-weight:600;margin-top:20px;line-height:1.25">Find your perfect dog or cat breed</div>
        <div style="font-size:30px;margin-top:28px;opacity:.92">🐶 🐱 &nbsp;12 questions · 100+ breeds · health notes</div>
      </div>
    </div></body></html>`);
  await p.screenshot({ path: out + 'icons/og-image.png' });
  await b.close();
})();

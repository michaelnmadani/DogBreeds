/* ============================================================
   BREED FINDER — share.js
   Sharing results: the system share sheet (Capacitor in the native
   apps, the Web Share API in browsers), quick links to messaging,
   social and email apps, copy-link, and a shareable image card.
   ============================================================ */

(function (root) {
  const Art = root.BreedArt;
  const Cap = root.Capacitor;
  const isNative = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
  // Plugin JS isn't bundled, so look the native plugins up by name through
  // Capacitor's runtime (js/vendor/capacitor.js)
  const plugin = name => (typeof Cap.registerPlugin === 'function' ? Cap.registerPlugin(name) : Cap.Plugins && Cap.Plugins[name]) || null;
  const NativeShare = isNative ? plugin('Share') : null;
  const NativeFs = isNative ? plugin('Filesystem') : null;

  const enc = encodeURIComponent;
  const INK = '#2B2440';
  const CARD_THEME = {
    dog: { pale: '#FFE4B0', deco: '#F7A823', shade: '#D98A0B' },
    cat: { pale: '#DDD5FF', deco: '#9C8CF0', shade: '#6B55C9' },
  };

  // Quick targets shown in browsers. The native apps rely on the system
  // share sheet, which already lists every installed app.
  function quickTargets({ text, url, subject }) {
    const full = `${text} ${url}`;
    return [
      { icon: 'whatsapp', label: 'WhatsApp', color: '#25D366', href: `https://wa.me/?text=${enc(full)}` },
      { icon: 'message', label: 'Messages', color: '#34C759', href: `sms:?&body=${enc(full)}` },
      { icon: 'mail', label: 'Email', color: INK, href: `mailto:?subject=${enc(subject)}&body=${enc(`${text}\n${url}`)}` },
      { icon: 'facebook', label: 'Facebook', color: '#1877F2', href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}` },
      { icon: 'x', label: 'X', color: '#000000', href: `https://twitter.com/intent/tweet?text=${enc(text.split('\n')[0])}&url=${enc(url)}` },
      { icon: 'telegram', label: 'Telegram', color: '#229ED9', href: `https://t.me/share/url?url=${enc(url)}&text=${enc(text)}` },
    ];
  }

  async function copyText(value) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      const ta = document.createElement('textarea');
      ta.value = value;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    }
  }

  const isCancel = err => err && (err.name === 'AbortError' || /cancel/i.test(err.message || ''));

  async function nativeShare({ title, text, url }) {
    if (NativeShare) return NativeShare.share({ title, text, url, dialogTitle: title });
    return navigator.share({ title, text, url });
  }

  // ── Image card (1080×1350, the portrait size Instagram and stories use) ──
  // Artwork from js/art.js is drawn through an <img>, as SVG can't be painted
  // onto a canvas directly.
  async function artImage(markup, size) {
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + enc(markup.replace('<svg ', `<svg width="${size}" height="${size}" `));
    await img.decode();
    return img;
  }

  async function drawCard({ pet, noun, results, siteLabel }) {
    const W = 1080, H = 1350;
    const theme = CARD_THEME[pet];
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    const display = (weight, size) => `${weight} ${size}px Fredoka, Nunito, system-ui, sans-serif`;
    const body = (weight, size) => `${weight} ${size}px Nunito, system-ui, sans-serif`;
    // Make sure the app's fonts are ready before measuring and drawing text
    if (document.fonts && document.fonts.load) {
      await Promise.all([document.fonts.load(display(600, 48)), document.fonts.load(body(800, 30))]).catch(() => {});
    }
    const [face, mark] = await Promise.all([artImage(Art[pet](), 400), artImage(Art.mark(), 160)]);

    g.fillStyle = '#FBF5EA';
    g.fillRect(0, 0, W, H);

    // Header panel with the pet
    g.fillStyle = theme.pale;
    roundRect(g, 40, 40, W - 80, 370, 56);
    g.fill();
    g.save();
    roundRect(g, 40, 40, W - 80, 370, 56);
    g.clip();
    g.fillStyle = 'rgba(255,255,255,0.45)';
    g.beginPath();
    g.arc(840, 250, 210, 0, Math.PI * 2);
    g.fill();
    g.drawImage(face, 650, 62, 380, 380);
    g.restore();
    sparkle(g, 596, 110, 26, theme.deco);
    sparkle(g, 560, 330, 16, '#FFFFFF');

    g.fillStyle = INK;
    g.textBaseline = 'alphabetic';
    g.font = display(500, 58);
    g.fillText('My top', 96, 170);
    g.font = display(600, 92);
    g.fillText(`${noun} breeds`, 92, 270);
    g.font = body(700, 34);
    g.globalAlpha = 0.78;
    g.fillText('Matched to my lifestyle', 96, 338);
    g.globalAlpha = 1;

    // The five matches
    const rowH = 136, gap = 14, top = 440;
    results.slice(0, 5).forEach((r, i) => {
      const y = top + i * (rowH + gap);
      g.fillStyle = '#FFFFFF';
      roundRect(g, 40, y, W - 80, rowH, 40);
      g.fill();
      g.strokeStyle = '#EADFCB';
      g.lineWidth = 4;
      g.stroke();

      // Rank
      g.fillStyle = i === 0 ? theme.deco : INK;
      g.beginPath();
      g.arc(118, y + rowH / 2, 40, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = i === 0 ? INK : '#FFF6E6';
      g.font = display(600, 46);
      g.textAlign = 'center';
      g.fillText(String(i + 1), 118, y + rowH / 2 + 16);
      g.textAlign = 'left';

      // Name
      g.fillStyle = INK;
      g.font = display(600, 50);
      g.fillText(fit(g, r.breed.name, 660), 190, y + rowH / 2 + 17);

      // Match ring
      const cx = 950, cy = y + rowH / 2, radius = 44;
      g.lineWidth = 13;
      g.lineCap = 'round';
      g.strokeStyle = theme.pale;
      g.beginPath();
      g.arc(cx, cy, radius, 0, Math.PI * 2);
      g.stroke();
      g.strokeStyle = theme.deco;
      g.beginPath();
      g.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * r.pct) / 100);
      g.stroke();
      g.fillStyle = INK;
      g.font = display(600, 30);
      g.textAlign = 'center';
      g.fillText(`${r.pct}%`, cx, cy + 11);
      g.textAlign = 'left';
    });

    // Footer: logo, name and where to find it
    g.drawImage(mark, 44, 1214, 112, 112);
    g.fillStyle = INK;
    g.font = display(600, 42);
    g.fillText('Breed Finder', 172, 1266);
    g.font = body(700, 27);
    g.globalAlpha = 0.72;
    g.fillText(siteLabel, 172, 1308);
    g.globalAlpha = 1;
    g.font = display(600, 34);
    const cta = 'Find yours';
    const ctaW = g.measureText(cta).width + 72;
    g.fillStyle = INK;
    roundRect(g, W - 40 - ctaW, 1232, ctaW, 76, 38);
    g.fill();
    g.fillStyle = '#FFF6E6';
    g.fillText(cta, W - 40 - ctaW + 36, 1282);
    return c;
  }

  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  // Four-pointed star
  function sparkle(g, x, y, r, fill) {
    g.fillStyle = fill;
    g.beginPath();
    g.moveTo(x, y - r);
    g.quadraticCurveTo(x + r * 0.18, y - r * 0.18, x + r, y);
    g.quadraticCurveTo(x + r * 0.18, y + r * 0.18, x, y + r);
    g.quadraticCurveTo(x - r * 0.18, y + r * 0.18, x - r, y);
    g.quadraticCurveTo(x - r * 0.18, y - r * 0.18, x, y - r);
    g.fill();
  }

  function fit(g, text, maxWidth) {
    if (g.measureText(text).width <= maxWidth) return text;
    let t = text;
    while (t.length > 1 && g.measureText(t + '…').width > maxWidth) t = t.slice(0, -1);
    return t + '…';
  }

  async function shareImage(card, { title, text, fileName }) {
    if (NativeFs && NativeShare) {
      const base64 = card.toDataURL('image/png').split(',')[1];
      const { uri } = await NativeFs.writeFile({ path: fileName, data: base64, directory: 'CACHE' });
      await NativeShare.share({ title, files: [uri], dialogTitle: title });
      return 'shared';
    }
    const blob = await new Promise(resolve => card.toBlob(resolve, 'image/png'));
    const file = new File([blob], fileName, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ title, text, files: [file] });
      return 'shared';
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    return 'downloaded';
  }

  // ── Share sheet ─────────────────────────────────────────────────────────
  function openSheet(payload, { toast }) {
    const sheet = document.getElementById('shareSheet');
    const grid = document.getElementById('shareGrid');
    const nativeBtn = document.getElementById('nativeShareBtn');
    const preview = document.getElementById('shareCard');
    document.getElementById('sharePreview').textContent = `${payload.text}\n${payload.url}`;

    // Draw the image card once: it is both the preview and what gets shared
    preview.removeAttribute('src');
    const card = drawCard(payload.card);
    card.then(c => { preview.src = c.toDataURL('image/png'); }).catch(() => {});

    const canNative = isNative || !!navigator.share;
    nativeBtn.hidden = !canNative;
    nativeBtn.onclick = async () => {
      try {
        await nativeShare(payload);
        sheet.close();
      } catch (err) {
        if (!isCancel(err)) toast('Sharing isn\'t available here. Try another option.');
      }
    };

    grid.textContent = '';
    const targets = isNative ? [] : quickTargets(payload);
    for (const t of targets) {
      const a = document.createElement('a');
      a.className = 'share-item';
      a.href = t.href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.append(icon(t), label(t.label));
      a.addEventListener('click', () => setTimeout(() => sheet.close(), 300));
      grid.appendChild(a);
    }
    grid.appendChild(actionItem({ icon: 'link', label: 'Copy link', color: '#665F7A' }, async () => {
      const ok = await copyText(`${payload.text} ${payload.url}`);
      toast(ok ? 'Link copied' : 'Couldn\'t copy. Select the text above instead.');
    }));
    grid.appendChild(actionItem({ icon: 'image', label: isNative || navigator.canShare ? 'Share image' : 'Save image', color: CARD_THEME[payload.card.pet].shade }, async () => {
      try {
        const outcome = await shareImage(await card, { title: payload.title, text: payload.url, fileName: `breed-finder-${payload.card.noun}s.png` });
        if (outcome === 'downloaded') toast('Image saved');
      } catch (err) {
        if (!isCancel(err)) toast('Couldn\'t create the image');
      }
    }));

    if (typeof sheet.showModal === 'function') sheet.showModal();
    else sheet.setAttribute('open', '');
    (canNative ? nativeBtn : grid.querySelector('.share-item')).focus();
  }

  function icon(t) {
    const span = document.createElement('span');
    span.className = 'share-icon';
    span.style.background = t.color;
    span.setAttribute('aria-hidden', 'true');
    span.innerHTML = Art.ui(t.icon); // static, trusted SVG markup
    return span;
  }

  function label(text) {
    const span = document.createElement('span');
    span.textContent = text;
    return span;
  }

  function actionItem(t, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'share-item';
    b.append(icon(t), label(t.label));
    b.addEventListener('click', onClick);
    return b;
  }

  root.BreedShare = { isNative, openSheet, drawCard };
})(this);

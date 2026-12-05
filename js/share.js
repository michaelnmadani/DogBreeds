/* ============================================================
   BREED FINDER — share.js
   Sharing results: the system share sheet (Capacitor in the native
   apps, the Web Share API in browsers), quick links to messaging,
   social and email apps, copy-link, and a shareable image card.
   ============================================================ */

(function (root) {
  const Cap = root.Capacitor;
  const isNative = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
  // Plugin JS isn't bundled, so look the native plugins up by name through
  // Capacitor's runtime (js/vendor/capacitor.js)
  const plugin = name => (typeof Cap.registerPlugin === 'function' ? Cap.registerPlugin(name) : Cap.Plugins && Cap.Plugins[name]) || null;
  const NativeShare = isNative ? plugin('Share') : null;
  const NativeFs = isNative ? plugin('Filesystem') : null;

  const enc = encodeURIComponent;
  const ICONS = {
    whatsapp: '<svg viewBox="0 0 24 24"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.8L4 20z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-.8.8a4 4 0 0 1-2-2l.8-.8-1-2L9 9.5z"/></svg>',
    sms: '<svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>',
    email: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
    telegram: '<svg viewBox="0 0 24 24"><path d="M21 4L3 11l6 2 2 6 3-4 5 4 2-15z"/><path d="M9 13l9-7"/></svg>',
    link: '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
    image: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/></svg>',
  };

  // Quick targets shown in browsers. The native apps rely on the system
  // share sheet, which already lists every installed app.
  function quickTargets({ text, url, subject }) {
    const full = `${text} ${url}`;
    return [
      { id: 'whatsapp', label: 'WhatsApp', color: '#25d366', href: `https://wa.me/?text=${enc(full)}` },
      { id: 'sms', label: 'Messages', color: '#34c759', href: `sms:?&body=${enc(full)}` },
      { id: 'email', label: 'Email', color: '#5e646e', href: `mailto:?subject=${enc(subject)}&body=${enc(`${text}\n${url}`)}` },
      { id: 'facebook', label: 'Facebook', color: '#1877f2', glyph: 'f', href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}` },
      { id: 'x', label: 'X', color: '#000000', glyph: '𝕏', href: `https://twitter.com/intent/tweet?text=${enc(text.split('\n')[0])}&url=${enc(url)}` },
      { id: 'telegram', label: 'Telegram', color: '#229ed9', href: `https://t.me/share/url?url=${enc(url)}&text=${enc(text)}` },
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
  function drawCard({ speciesNoun, emoji, accent, results, siteLabel }) {
    const W = 1080, H = 1350;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    const font = (weight, size) => `${weight} ${size}px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`;

    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, accent[0]);
    bg.addColorStop(1, accent[1]);
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    g.fillStyle = '#ffffff';
    g.font = font(800, 64);
    g.fillText(`${emoji}  My top ${speciesNoun} breeds`, 80, 160);
    g.font = font(500, 34);
    g.globalAlpha = 0.9;
    g.fillText('Matched to my lifestyle by Breed Finder', 80, 220);
    g.globalAlpha = 1;

    const rowH = 150, gap = 18, top = 290;
    results.slice(0, 5).forEach((r, i) => {
      const y = top + i * (rowH + gap);
      g.fillStyle = 'rgba(255,255,255,0.96)';
      roundRect(g, 60, y, W - 120, rowH, 30);
      g.fill();
      g.fillStyle = accent[1];
      g.font = font(800, 54);
      g.fillText(`${i + 1}`, 108, y + 94);
      g.fillStyle = '#1a1b1e';
      g.font = font(800, 46);
      g.fillText(fit(g, r.breed.name, 770), 180, y + 68);
      g.fillStyle = '#5e646e';
      g.font = font(600, 32);
      g.fillText(`${r.pct}% match`, 180, y + 116);
      // match bar
      g.fillStyle = '#ece9e4';
      roundRect(g, 420, y + 98, 540, 18, 9);
      g.fill();
      g.fillStyle = accent[1];
      roundRect(g, 420, y + 98, Math.max(18, 540 * r.pct / 100), 18, 9);
      g.fill();
    });

    g.fillStyle = '#ffffff';
    g.font = font(700, 36);
    g.fillText('Find yours →', 80, H - 110);
    g.font = font(500, 30);
    g.globalAlpha = 0.9;
    g.fillText(siteLabel, 80, H - 62);
    g.globalAlpha = 1;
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
    document.getElementById('sharePreview').textContent = `${payload.text}\n${payload.url}`;

    const canNative = isNative || !!navigator.share;
    nativeBtn.hidden = !canNative;
    nativeBtn.onclick = async () => {
      try {
        await nativeShare(payload);
        sheet.close();
      } catch (err) {
        if (!isCancel(err)) toast('Sharing isn\'t available here — try another option');
      }
    };

    grid.textContent = '';
    const targets = isNative ? [] : quickTargets(payload);
    for (const t of targets) {
      const a = document.createElement('a');
      a.className = 'share-item';
      a.href = t.href;
      a.target = '_blank';
      a.rel = 'noopener';
      a.append(icon(t), label(t.label));
      a.addEventListener('click', () => setTimeout(() => sheet.close(), 300));
      grid.appendChild(a);
    }
    grid.appendChild(actionItem({ id: 'link', label: 'Copy link', color: '#3a3f47' }, async () => {
      const ok = await copyText(`${payload.text} ${payload.url}`);
      toast(ok ? 'Link copied' : 'Couldn\'t copy — select the text above');
    }));
    grid.appendChild(actionItem({ id: 'image', label: isNative || navigator.canShare ? 'Share image' : 'Save image', color: payload.accent[1] }, async () => {
      try {
        const card = drawCard(payload.card);
        const outcome = await shareImage(card, { title: payload.title, text: payload.url, fileName: `breed-finder-${payload.card.speciesNoun}s.png` });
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
    if (t.glyph) span.textContent = t.glyph;
    else span.innerHTML = ICONS[t.id]; // static, trusted SVG markup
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

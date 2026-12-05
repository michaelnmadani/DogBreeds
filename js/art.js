/* ============================================================
   BREED FINDER — art.js
   All of the app's artwork, drawn by hand as SVG: the logo mark,
   the dog and cat illustrations, and the icon set. Used inline in
   the app, on the share card, and by scripts/ to render the app
   icons, splash screens and link-preview image.

   Colours come from CSS variables with fixed fallbacks, so the
   same drawing works in the page (themed, light/dark) and as a
   standalone image.
   ============================================================ */

(function (root) {
  const INK = 'var(--art-ink, #2B2440)';
  const LINE = 'var(--art-line, #2B2440)'; // strokes that leave the shape (whiskers)

  const C = {
    ink: '#2B2440',
    cream: '#FFF6E6',
    dog: '#F7A823', dogDark: '#C8691B', dogDeep: '#A9470E',
    cat: '#9C8CF0', catDark: '#6B55C9', catDeep: '#5A3FB5',
    pink: '#FF9DB0',
  };

  // ── Faces ───────────────────────────────────────────────────────────────
  // Shared features, drawn on a 200×200 box
  const eyes = (lx, rx, y, rxy) => `
    <ellipse cx="${lx}" cy="${y}" rx="${rxy[0]}" ry="${rxy[1]}" fill="${INK}"/>
    <ellipse cx="${rx}" cy="${y}" rx="${rxy[0]}" ry="${rxy[1]}" fill="${INK}"/>
    <circle cx="${lx + 2.4}" cy="${y - 2.6}" r="2.2" fill="#fff"/>
    <circle cx="${rx + 2.4}" cy="${y - 2.6}" r="2.2" fill="#fff"/>`;

  const dogFace = `
    <path d="M72 56C40 42 12 76 18 116c4 26 22 38 36 28 12-8 14-34 16-56z" fill="${C.dogDark}"/>
    <path d="M128 56c32-14 60 20 54 60-4 26-22 38-36 28-12-8-14-34-16-56z" fill="${C.dogDark}"/>
    <ellipse cx="100" cy="104" rx="60" ry="58" fill="${C.dog}"/>
    <path d="M118 62c20 2 34 18 32 40-2 16-14 22-26 16-12-6-16-22-14-36 1-9 3-16 8-20z" fill="${C.dogDark}" opacity=".55"/>
    <ellipse cx="100" cy="128" rx="35" ry="27" fill="${C.cream}"/>
    <circle cx="60" cy="122" r="8" fill="${C.pink}" opacity=".55"/>
    <circle cx="140" cy="122" r="8" fill="${C.pink}" opacity=".55"/>
    ${eyes(77, 123, 94, [6.5, 7])}
    <path d="M94 141q6-3 12 0v9q-6 9-12 0z" fill="${C.pink}"/>
    <path d="M100 127v8m0 0q-8 9-17 4m17-4q8 9 17 4" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M88 113q12-7 24 0-2 12-12 14-10-2-12-14z" fill="${INK}"/>`;

  const catFace = `
    <path d="M36 96l8-62q2-10 10-4l44 34z" fill="${C.cat}"/>
    <path d="M164 96l-8-62q-2-10-10-4l-44 34z" fill="${C.cat}"/>
    <path d="M49 78l4-33 25 19z" fill="${C.pink}"/>
    <path d="M151 78l-4-33-25 19z" fill="${C.pink}"/>
    <ellipse cx="100" cy="114" rx="66" ry="56" fill="${C.cat}"/>
    <path d="M100 60v16M85 64v12M115 64v12" fill="none" stroke="${C.catDark}" stroke-width="6" stroke-linecap="round"/>
    <circle cx="89" cy="136" r="14" fill="${C.cream}"/>
    <circle cx="111" cy="136" r="14" fill="${C.cream}"/>
    <circle cx="56" cy="128" r="8" fill="${C.pink}" opacity=".5"/>
    <circle cx="144" cy="128" r="8" fill="${C.pink}" opacity=".5"/>
    ${eyes(75, 125, 108, [6.5, 8.5])}
    <path d="M100 131v4m0 0q-6 7-13 3m13-3q6 7 13 3" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M93.5 124h13l-6.5 7z" fill="${C.pink}" stroke="${C.pink}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M62 132L26 126M62 139l-34 6M138 132l36-6M138 139l34 6" fill="none" stroke="${LINE}" stroke-width="2.6" stroke-linecap="round"/>`;

  // The logo: one face, half dog and half cat
  const markFace = `
    <path d="M72 58C40 44 12 78 18 118c4 26 22 38 36 28 12-8 14-34 16-56z" fill="${C.dogDark}"/>
    <path d="M164 98l-8-62q-2-10-10-4l-44 34z" fill="${C.cat}"/>
    <path d="M151 80l-4-33-25 19z" fill="${C.pink}"/>
    <path d="M100 50a62 58 0 0 0 0 116z" fill="${C.dog}"/>
    <path d="M100 50a64 58 0 0 1 0 116z" fill="${C.cat}"/>
    <ellipse cx="100" cy="130" rx="32" ry="25" fill="${C.cream}"/>
    ${eyes(76, 124, 98, [6.5, 7.5])}
    <path d="M100 129v7m0 0q-7 8-15 3m15-3q7 8 15 3" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M90 116q10-6 20 0-2 11-10 13-8-2-10-13z" fill="${INK}"/>
    <path d="M140 128l32-5M140 135l30 6" fill="none" stroke="${LINE}" stroke-width="2.6" stroke-linecap="round"/>`;

  const paw = `
    <ellipse cx="16" cy="21" rx="7.5" ry="6"/>
    <ellipse cx="6" cy="13.5" rx="3" ry="4" transform="rotate(-18 6 13.5)"/>
    <ellipse cx="12.3" cy="8" rx="3" ry="4.2" transform="rotate(-6 12.3 8)"/>
    <ellipse cx="19.7" cy="8" rx="3" ry="4.2" transform="rotate(6 19.7 8)"/>
    <ellipse cx="26" cy="13.5" rx="3" ry="4" transform="rotate(18 26 13.5)"/>`;

  // ── Icon set ────────────────────────────────────────────────────────────
  // 32×32, 2px rounded outlines in the text colour, with two fills:
  // T = soft tint, A = accent. Both follow the current pet's theme.
  const T = 'fill="var(--icon-tint, #FFE3B0)"';
  const A = 'fill="var(--icon-accent, #F7A823)"';
  const SOLID = 'fill="currentColor" stroke="none"';

  const miniDog = `
    <path ${A} d="M10.5 7.500C6 5.5 3 9.5 3.5 15c.4 3.5 2.5 5.2 4.7 4z"/>
    <path ${A} d="M21.5 7.500c4.5-2 7.5 2 7 7.5-.4 3.5-2.5 5.2-4.7 4z"/>
    <path ${T} d="M7.5 14.500a8.5 8.5 0 0 1 17 0v3a8.5 8.5 0 0 1-17 0z"/>
    <circle cx="12.6" cy="14.8" r="1.2" ${SOLID}/><circle cx="19.4" cy="14.8" r="1.2" ${SOLID}/>
    <path d="M14.3 18.300h3.400L16 20.300z" fill="currentColor" stroke-width="1.2"/>
    <path d="M16 20.500v1.200m0 0q-1.6 1.9-3.3.6m3.3-.6q1.6 1.9 3.3.6"/>`;
  const miniCat = `
    <path ${A} d="M6.5 15V5.800a.8.8 0 0 1 1.3-.6l6.2 5z"/>
    <path ${A} d="M25.5 15V5.800a.8.8 0 0 0-1.3-.6l-6.2 5z"/>
    <ellipse ${T} cx="16" cy="17.5" rx="10" ry="9"/>
    <circle cx="12.3" cy="16.3" r="1.2" ${SOLID}/><circle cx="19.7" cy="16.3" r="1.2" ${SOLID}/>
    <path d="M14.7 19.300h2.600L16 20.800z" fill="currentColor" stroke-width="1.2"/>
    <path d="M16 21v.8m0 0q-1.4 1.6-2.9.5m2.9-.5q1.4 1.6 2.9.5"/>
    <path d="M2.5 16.500l3.3.9M2.5 20.500l3.3-.4M29.5 16.500l-3.3.9M29.5 20.500l-3.3-.4"/>`;
  // The same face at three sizes, sitting on a common baseline
  const sized = (face, s) => `<g transform="translate(${(16 * (1 - s)).toFixed(2)} ${(27 * (1 - s)).toFixed(2)}) scale(${s})" stroke-width="${(2 / s).toFixed(2)}">${face}</g><path d="M4 29h24" opacity=".35"/>`;
  const miniPaw = (x, y, s, rot, fill) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" ${fill} stroke="none">${paw}</g>`;
  const bubble = 'M5 9a3.5 3.5 0 0 1 3.5-3.500h15A3.5 3.5 0 0 1 27 9v8.500a3.5 3.5 0 0 1-3.5 3.500H14.500L9 26v-5h-.5A3.5 3.5 0 0 1 5 17.500z';
  const snowArm = '<path d="M16 16V4.500M13 7l3 3 3-3"/>';

  const icons = {
    // Activity and exercise
    sofa: `<path ${T} d="M9 20v-9a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v9"/>
      <path ${A} d="M4 17.500a2.5 2.5 0 0 1 5 0V20h14v-2.500a2.5 2.5 0 0 1 5 0V23a1.5 1.5 0 0 1-1.5 1.500h-21A1.5 1.5 0 0 1 4 23z"/>
      <path d="M8 24.500V27M24 24.500V27"/>`,
    walk: `<circle ${T} cx="16" cy="17" r="11.5" stroke="none"/>
      <circle ${A} cx="16.5" cy="6.3" r="2.8"/>
      <path d="M16 11.500l-.8 8M15.2 19.500L12 27.500M15.2 19.500l4.3 3.5 1 4.500M16 12.500l-4 3.2-.8 3.300M16 12.500l3.8 3.2 3.2.3"/>`,
    run: `<circle ${T} cx="16" cy="17" r="11.5" stroke="none"/>
      <circle ${A} cx="20.5" cy="6" r="2.8"/>
      <path d="M18.8 11l-3.6 7.500M15.2 18.500l5 3.2-1.2 6M15.2 18.500l-4.7 1-3 4.500M18.8 11.500l-5.3-.3-2.8 3.600M18.8 11.500l3.2 4.2 4-.7M2.5 9h4M2 13.500h2.5"/>`,
    mountain: `<path ${T} d="M3 26.500L12 9l5 8 3-4 9 13.500z"/>
      <path ${A} d="M12 9l-3.7 7 2.5-1.4 2 2.2 1.8-2.1 1.8 1.300z"/>
      <circle ${A} cx="24.5" cy="6.5" r="2.5"/>`,
    // Homes
    building: `<rect ${T} x="7" y="4" width="18" height="24" rx="2"/>
      <path ${A} d="M13.5 28v-5.500h5V28"/>
      <path d="M11.5 9h2M18.5 9h2M11.5 13.500h2M18.5 13.500h2M11.5 18h2M18.5 18h2M4 28h24"/>`,
    'building-tree': `<rect ${T} x="4" y="6" width="13" height="22" rx="2"/>
      <path d="M8 11h1.500M12 11h1.500M8 15.500h1.500M12 15.500h1.500M8 20h1.500M12 20h1.500M23.5 21v7"/>
      <circle ${A} cx="23.5" cy="16.5" r="5"/>
      <path d="M2.5 28h27"/>`,
    window: `<path ${T} d="M7 27.500V13a9 9 0 0 1 18 0v14.500z"/>
      <circle ${A} cx="20.5" cy="11.5" r="2.2"/>
      <path d="M16 4v23.500M7 17h18M4.5 27.500h23"/>`,
    house: `<path ${T} d="M6.5 15v11a1.5 1.5 0 0 0 1.5 1.500h16a1.5 1.5 0 0 0 1.5-1.500V15"/>
      <path ${A} d="M3.5 15.500L16 4.500l12.5 11z"/>
      <path d="M13.5 27.500V21h5v6.5"/>`,
    garden: `<circle ${A} cx="16" cy="11" r="7.5"/>
      <path d="M16 13.500v14M16 18l3-3"/>
      <path ${T} d="M4.5 27.500V20l2-2 2 2v7.500zM23.5 27.500V20l2-2 2 2v7.500z"/>
      <path d="M8.5 23h4M19.5 23h4M2.5 27.500h27"/>`,
    // Household
    adult: `<circle ${T} cx="16" cy="10.5" r="5.5"/>
      <path ${A} d="M5.5 27.500a10.5 9 0 0 1 21 0z"/>`,
    bottle: `<path ${A} d="M13 8.500V6a3 3 0 0 1 6 0v2.500z"/>
      <rect ${A} x="9.5" y="8.5" width="13" height="4" rx="1.5"/>
      <path ${T} d="M11 12.500h10l1.5 3V25a3 3 0 0 1-3 3h-7a3 3 0 0 1-3-3v-9.500z"/>
      <path d="M9.5 19h4M9.5 23h4"/>`,
    backpack: `<path ${T} d="M7.5 14.500a8.5 8.5 0 0 1 17 0V25a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3z"/>
      <path d="M12.5 6.800V5.500a3.5 3.5 0 0 1 7 0v1.300M12 13h8"/>
      <rect ${A} x="11.5" y="18" width="9" height="6" rx="1.5"/>`,
    bowl: `<path ${T} d="M9 17a7 5.5 0 0 1 14 0z"/>
      <path ${A} d="M4.5 17h23l-2.3 8.500a2 2 0 0 1-1.9 1.500H8.700a2 2 0 0 1-1.9-1.500z"/>`,
    dog: miniDog,
    cat: miniCat,
    both: `<g transform="translate(-1 9) scale(.66)" stroke-width="3">${miniDog}</g><g transform="translate(12 1) scale(.66)" stroke-width="3">${miniCat}</g>`,
    paws: `${miniPaw(0, 12, 0.6, -14, A)}${miniPaw(13, 2, 0.6, 14, 'fill="currentColor"')}`,
    'dog-s': sized(miniDog, 0.52), 'dog-m': sized(miniDog, 0.74), 'dog-l': sized(miniDog, 0.96),
    'cat-s': sized(miniCat, 0.52), 'cat-m': sized(miniCat, 0.74), 'cat-l': sized(miniCat, 0.96),
    // Time alone
    'home-heart': `<path ${T} d="M5 14.500L16 5l11 9.500V26a1.5 1.5 0 0 1-1.5 1.500h-19A1.5 1.5 0 0 1 5 26z"/>
      <path ${A} d="M16 24c-2.6-2-4.7-3.7-4.7-5.900a2.5 2.5 0 0 1 4.7-1.2 2.5 2.5 0 0 1 4.7 1.200c0 2.2-2.1 3.9-4.7 5.900z"/>`,
    'clock-1': `<circle ${T} cx="16" cy="16" r="11.5"/><path ${A} d="M16 16V4.500A11.5 11.5 0 0 1 27.5 16z"/>`,
    'clock-2': `<circle ${T} cx="16" cy="16" r="11.5"/><path ${A} d="M16 16V4.500a11.5 11.5 0 0 1 0 23z"/>`,
    'clock-3': `<circle ${T} cx="16" cy="16" r="11.5"/><path ${A} d="M16 16V4.500A11.5 11.5 0 1 1 4.5 16z"/>`,
    sparkle: `<path ${A} d="M13 4.500c.9 5.3 2.7 7.1 8 8-5.3.9-7.1 2.7-8 8-.9-5.3-2.7-7.1-8-8 5.3-.9 7.1-2.7 8-8z"/>
      <path ${T} d="M23.5 17.500c.5 2.8 1.2 3.5 4 4-2.8.5-3.5 1.2-4 4-.5-2.8-1.2-3.5-4-4 2.8-.5 3.5-1.2 4-4z"/>`,
    // Coat and grooming
    'face-happy': `<circle ${T} cx="16" cy="16" r="11.5"/>
      <path ${A} d="M10 17.500h12a6 6 0 0 1-12 0z"/>
      <path d="M11 12.500q1.3-1.6 2.6 0M18.4 12.500q1.3-1.6 2.6 0"/>`,
    'face-ok': `<circle ${T} cx="16" cy="16" r="11.5"/>
      <circle cx="12" cy="13.5" r="1.3" ${SOLID}/><circle cx="20" cy="13.5" r="1.3" ${SOLID}/>
      <path d="M11.5 19.500q4.5 3 9 0"/>`,
    roller: `<rect ${A} x="4.5" y="5" width="17" height="8.5" rx="2.5"/>
      <path d="M9 8.200l1.5 1.800M14 7.800l1.2 2.200M21.5 9.300h3A1.5 1.5 0 0 1 26 10.800v3.400a1.5 1.5 0 0 1-1.5 1.500h-7A1.5 1.5 0 0 0 16 17.200V19"/>
      <rect ${T} x="13.5" y="19" width="5" height="9" rx="2"/>`,
    tissue: `<path ${A} d="M11.5 17c0-4-1.3-6 .5-9.5 1.6 1.6 2.8 1.3 4-1.5 1.2 2.8 2.4 3.1 4 1.5 1.8 3.5.5 5.5.5 9.500z"/>
      <path ${T} d="M4.5 17h23v8.500a2 2 0 0 1-2 2h-19a2 2 0 0 1-2-2z"/>
      <path d="M12 22h8"/>`,
    comb: `<rect ${A} x="4.5" y="8" width="23" height="6.5" rx="2"/>
      <path d="M8 14.500V24M12 14.500V24M16 14.500V24M20 14.500V24M24 14.500V24"/>`,
    brush: `<path ${A} d="M17.5 15l8.3 8a2.1 2.1 0 0 1-3 3l-8-8.300z"/>
      <ellipse ${T} cx="11.5" cy="11.5" rx="8" ry="6" transform="rotate(45 11.5 11.5)"/>
      <path d="M8.5 9l.01 0M12 8.500l.01 0M9 12.500l.01 0M12.5 12l.01 0M14.5 14.500l.01 0M11 15.500l.01 0" stroke-width="2.4"/>`,
    scissors: `<path d="M11.2 19.300L23 4.500M20.8 19.300L9 4.5"/>
      <circle ${T} cx="9" cy="22.5" r="4"/><circle ${T} cx="23" cy="22.5" r="4"/>
      <circle ${A} cx="16" cy="13.2" r="1.3" stroke="none"/>`,
    bath: `<circle ${A} cx="11.5" cy="10" r="2.8"/><circle ${A} cx="18.5" cy="7.5" r="2.2"/><circle ${A} cx="21.5" cy="12.5" r="1.6"/>
      <path ${T} d="M5 16.500h22V19a7 7 0 0 1-7 7h-8a7 7 0 0 1-7-7z"/>
      <path d="M3 16.500h26M10 26l-1 2.500M22 26l1 2.5"/>`,
    // Experience
    sprout: `<path d="M16 28V14.500M10.5 28h11"/>
      <path ${A} d="M16 18c0-5.5-3.3-8.5-9.5-8.5 0 5.5 3.3 8.5 9.5 8.500z"/>
      <path ${T} d="M16 14.500c0-5 3.3-8 9.5-8 0 5-3.3 8-9.5 8z"/>`,
    book: `<path ${T} d="M16 9c-2.7-2.1-6.3-2.6-11.5-2v17c5.2-.6 8.8-.1 11.5 2z"/>
      <path ${A} d="M16 9c2.7-2.1 6.3-2.6 11.5-2v17c-5.2-.6-8.8-.1-11.5 2z"/>
      <path d="M8 12.200c1.7 0 3.3.3 4.8.9M8 16.400c1.7 0 3.3.3 4.8.9"/>`,
    medal: `<path ${T} d="M9.5 4h5l3.5 8.500h-5z"/><path ${T} d="M22.5 4h-5L14 12.500h5z"/>
      <circle ${A} cx="16" cy="20" r="7.5"/>
      <path d="M16 16.300l1.1 2.3 2.5.4-1.8 1.7.4 2.5-2.2-1.2-2.2 1.2.4-2.5-1.8-1.7 2.5-.4z" fill="currentColor" stroke-width="1"/>`,
    // Temperament
    moon: `<path ${A} d="M25.5 18.500A10.5 10.5 0 1 1 13.5 6.500a8.5 8.5 0 0 0 12 12z"/>
      <path d="M20.5 4.500H26l-5.5 6H26"/>`,
    ball: `<circle ${A} cx="16" cy="16" r="11.5"/>
      <path d="M7.8 8c4.3 3.3 4.3 12.7 0 16M24.2 8c-4.3 3.3-4.3 12.7 0 16"/>`,
    compass: `<circle ${T} cx="16" cy="16" r="11.5"/>
      <path ${A} d="M21 11l-2.7 7.300L11 21l2.7-7.300z"/>
      <circle cx="16" cy="16" r="1" ${SOLID}/>`,
    crown: `<path ${A} d="M5.5 22.500L3.5 10l6.8 5.200L16 6.500l5.7 8.7 6.8-5.2-2 12.500z"/>
      <rect ${T} x="5.5" y="22.5" width="21" height="4" rx="1.2"/>`,
    hearts: `<path ${A} d="M13.5 27C7.3 22.3 3.5 19 3.5 14.300a5 5 0 0 1 10-1.8 5 5 0 0 1 10 1.800c0 4.7-3.8 8-10 12.700z"/>
      <path ${T} d="M24 12c-2.4-1.8-3.8-3.1-3.8-4.900A2.1 2.1 0 0 1 24 5.900a2.1 2.1 0 0 1 3.8 1.200c0 1.8-1.4 3.1-3.8 4.900z"/>`,
    // Strangers
    wave: `<path ${T} d="M10.5 16V9.200a1.7 1.7 0 0 1 3.4 0V7a1.7 1.7 0 0 1 3.4 0v1.200a1.7 1.7 0 0 1 3.4 0v2.300a1.7 1.7 0 0 1 3.4 0V19a8.5 8.5 0 0 1-8.5 8.500c-3.3 0-5.3-1.5-7.3-4.500l-3-4.800a1.8 1.8 0 0 1 3-2z"/>
      <path d="M13.9 9.200V15M17.3 8.200V15M20.7 10.500V15M26.5 5a7 7 0 0 1 2 4M5.5 9a7 7 0 0 1 2-4"/>`,
    eye: `<path ${T} d="M3 16c3.5-6 8-9 13-9s9.5 3 13 9c-3.5 6-8 9-13 9s-9.5-3-13-9z"/>
      <circle ${A} cx="16" cy="16" r="5"/>
      <circle cx="16" cy="16" r="1.6" ${SOLID}/>`,
    shield: `<path ${T} d="M16 4l10.5 3.500V15c0 6-4.2 10.5-10.5 13-6.3-2.5-10.5-7-10.5-13V7.500z"/>
      <path ${A} d="M16 4l10.5 3.500V15c0 6-4.2 10.5-10.5 13z"/>
      <path d="M11.5 15.500l3.2 3.2 5.8-6.4"/>`,
    // Climate
    sun: `<circle ${A} cx="16" cy="16" r="5.5"/>
      <path d="M16 3.500v3M16 25.500v3M3.5 16h3M25.5 16h3M7.2 7.200l2.1 2.100M22.7 22.700l2.1 2.100M7.2 24.800l2.1-2.100M22.7 9.300l2.1-2.1"/>`,
    'sun-cloud': `<circle ${A} cx="12" cy="11" r="4.5"/>
      <path d="M12 3v2M4 11h2M6.3 5.300l1.4 1.400M17.7 5.300l-1.4 1.4"/>
      <path ${T} d="M11.5 26.500a5 5 0 0 1-.6-10 6.5 6.5 0 0 1 12.4 1.3 4.4 4.4 0 0 1-.3 8.700z"/>`,
    snow: `${[0, 60, 120, 180, 240, 300].map(r => `<g transform="rotate(${r} 16 16)">${snowArm}</g>`).join('')}
      <circle ${A} cx="16" cy="16" r="2.6"/>`,
    // Cat play
    yarn: `<circle ${A} cx="15" cy="15" r="10.5"/>
      <path d="M6 10.500c6 0 13 4.5 15.5 13M4.8 16.500c5-1 10.5 2.2 12.7 8.600M11 5.500c6 1 11.5 6 13.8 13M22.5 22.500c1.5 3.7 4.5 5 7 3.5"/>`,
    mouse: `<circle ${A} cx="19.5" cy="11.5" r="4.3"/>
      <path ${T} d="M3.5 20.500c2-5.5 6.5-9 12.5-9s10.5 3.8 10.5 8-3.8 6-10.5 6H8c-3 0-4.5-2-4.5-5z"/>
      <circle cx="9.5" cy="19" r="1.2" ${SOLID}/>
      <path d="M26.5 20.500c3 .3 4-3.3 1.5-5"/>`,
    wand: `<path d="M4 28.500L14 10"/>
      <path d="M14 10c2-4.5 5.5-5.5 8.5-3"/>
      <path ${A} d="M22.5 7c4.5.5 6.5 4.5 5 10.5-5-.5-7.5-4.5-5-10.500z"/>
      <path d="M23.5 9.500l2.5 5.5"/>
      <circle ${T} cx="14" cy="10" r="1.8"/>`,
    'cat-tree': `<rect ${T} x="13.5" y="9.5" width="5" height="16"/>
      <path d="M13.5 13.500h5M13.5 17.500h5M13.5 21.500h5"/>
      <rect ${A} x="6" y="5.5" width="20" height="4" rx="1.5"/>
      <rect ${A} x="18.5" y="15.5" width="9" height="3.5" rx="1.2"/>
      <path d="M9 9.500v3.5"/><circle ${A} cx="9" cy="14.8" r="1.8"/>
      <rect ${T} x="7" y="25.5" width="18" height="3" rx="1.2"/>`,
    // Voice
    'chat-1': `<g transform="translate(4.8 5.4) scale(.7)" stroke-width="2.860"><path ${T} d="${bubble}"/></g>
      <circle cx="16" cy="14.7" r="1.3" ${SOLID}/>`,
    'chat-2': `<path ${T} d="${bubble}"/>
      <circle cx="11" cy="13.3" r="1.4" ${SOLID}/><circle cx="16" cy="13.3" r="1.4" ${SOLID}/><circle cx="21" cy="13.3" r="1.4" ${SOLID}/>`,
    'chat-3': `<path ${A} d="M12 9V7.500A3 3 0 0 1 15 4.500h11.500a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H25"/>
      <path ${T} d="M2.5 13.500a3 3 0 0 1 3-3H19a3 3 0 0 1 3 3v7.500a3 3 0 0 1-3 3h-7.500l-5 4.500V24h-1a3 3 0 0 1-3-3z"/>
      <path d="M7.5 15.500h9.500M7.5 19.500h6"/>`,
    // Household
    candle: `<path ${A} d="M16 4c2.6 2.6 3.2 4.6 3.2 5.800a3.2 3.2 0 0 1-6.4 0c0-1.2.6-3.2 3.2-5.800z"/>
      <rect ${T} x="11.5" y="15" width="9" height="12.5" rx="1.5"/>
      <path d="M16 13v2M8 27.500h16"/>`,
    cup: `<path ${T} d="M6 13h16v7a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6z"/>
      <path ${A} d="M6 17h16v3a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6z"/>
      <path d="M22 15.500h1.500a3 3 0 0 1 0 6H22M11 4.500c-1.2 1.6 1.2 2.7 0 4.500M16.5 4.500c-1.2 1.6 1.2 2.7 0 4.500M4 28.500h20"/>`,
    balloons: `<path d="M11.5 18.500c0 4 3.5 5 3.5 10M21 20c0 3.5-3 5-3.3 8.5"/>
      <ellipse ${A} cx="11.5" cy="11" rx="6" ry="7"/>
      <ellipse ${T} cx="21.5" cy="13.5" rx="5" ry="6"/>`,
    // Feature and callout icons
    stopwatch: `<circle ${T} cx="16" cy="18" r="10"/>
      <path ${A} d="M16 18V8a10 10 0 0 1 10 10z"/>
      <path d="M13 3.500h6M16 3.500V8M23.5 9.500l1.5-1.5"/>`,
    health: `<path ${T} d="M16 27.500C8.5 22 4 18 4 12.500a6 6 0 0 1 12-2.3 6 6 0 0 1 12 2.300c0 5.5-4.5 9.5-12 15z"/>
      <path d="M4.5 16h6l2-3.5 3 7 2.5-5 1.5 1.500h8"/>`,
    share: `<path ${T} d="M7 15v9.500A2.5 2.5 0 0 0 9.5 27h13a2.5 2.5 0 0 0 2.5-2.500V15"/>
      <path d="M16 19V4.500M10.5 10L16 4.500l5.5 5.5"/>`,
  };

  // Small interface icons, 24×24, outline only
  const ui = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    next: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M5 12.500l4.5 4.500L19 7"/>',
    share: '<path d="M12 15V3.500M7.5 8L12 3.5 16.5 8M5 12.500V18a2.5 2.5 0 0 0 2.5 2.500h9A2.5 2.5 0 0 0 19 18v-5.5"/>',
    retake: '<path d="M4.5 12a7.5 7.5 0 1 0 2.3-5.400M4.5 4.500v4h4"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.700l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.700l1-1"/>',
    image: '<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><circle cx="9" cy="9" r="1.8"/><path d="M20.5 15l-4.5-4.500L6 20.5"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 8l8 5.500L20 8"/>',
    message: '<path d="M20.5 11.500a8 7.5 0 0 1-11.8 6.600L4 19.500l1.3-4A7.5 7.5 0 1 1 20.5 11.500z"/>',
    whatsapp: '<path d="M4 20l1.3-4A8 8 0 1 1 8.3 18.800z"/><path d="M9.3 8.800c-.3 3 2.8 6.2 5.9 5.900l.9-1.4-1.9-1.1-.8.7a3.6 3.6 0 0 1-2-2l.7-.8-1.1-1.900z"/>',
    telegram: '<path d="M20.5 4.500L3.5 11l5.5 2 2 5.5 3-4 4.5 3.500zM9 13l8-6"/>',
    facebook: '<path d="M15.5 5h-1.300a3 3 0 0 0-3 3v12.500M8 12.500h6.5" stroke-width="2.6"/>',
    x: '<path d="M5.5 5l13 14.500M18.5 5l-13 14.5" stroke-width="2.4"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.500V8a3.5 3.5 0 0 1 7 0v2.5M12 14.500v2"/>',
  };

  // Home screen picture: the dog and cat side by side
  const sparkleAt = (x, y, s, fill) => `<path transform="translate(${x} ${y}) scale(${s})" fill="${fill}" d="M0-10c1.2 7 2.8 8.8 10 10-7.2 1.2-8.8 3-10 10-1.2-7-2.8-8.8-10-10 7.2-1.2 8.8-3 10-10z"/>`;
  const heartAt = (x, y, s, fill) => `<path transform="translate(${x} ${y}) scale(${s})" fill="${fill}" d="M0 9C-6.2 4.3-10 1-10-3.700a5 5 0 0 1 10-1.8 5 5 0 0 1 10 1.800C10 1 6.2 4.3 0 9z"/>`;
  const hero = `
    <ellipse cx="160" cy="176" rx="150" ry="14" fill="var(--hero-ground, #EFE3CF)"/>
    <circle cx="96" cy="100" r="78" fill="var(--hero-dog, #FFE4B3)"/>
    <circle cx="226" cy="100" r="78" fill="var(--hero-cat, #E0D9FF)"/>
    <g transform="translate(22 26) rotate(-5 80 80) scale(.8)">${dogFace}</g>
    <g transform="translate(140 22) rotate(5 80 80) scale(.8)">${catFace}</g>
    ${sparkleAt(160, 26, 1.1, C.dog)}${sparkleAt(28, 40, 0.7, C.cat)}${sparkleAt(296, 30, 0.8, C.dog)}
    ${heartAt(160, 62, 0.9, C.pink)}${sparkleAt(304, 150, 0.6, C.cat)}${sparkleAt(14, 140, 0.55, C.dog)}`;

  const svg = (viewBox, inner, attrs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" ${attrs}>${inner}</svg>`;
  const ICON_ATTRS = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';

  // Standalone versions for image files, where CSS variables aren't available
  const fixed = (inner, line = C.ink) => inner.replace(/var\(--art-ink, #2B2440\)/g, C.ink).replace(/var\(--art-line, #2B2440\)/g, line);
  // The app icon: the logo face on an ink tile. `face` is the face's width as a
  // share of the tile, `radius` rounds the tile's corners (0 = full bleed).
  const appIcon = ({ face = 0.8, radius = 0, background = C.ink, shape = 'rect' } = {}) => {
    const k = (512 * face) / 200;
    const tile = !background ? '' : shape === 'circle' ? `<circle cx="256" cy="256" r="256" fill="${background}"/>` : `<rect width="512" height="512" rx="${radius}" fill="${background}"/>`;
    return svg('0 0 512 512', `${tile}<g transform="translate(${(256 - 96 * k).toFixed(1)} ${(256 - 100 * k).toFixed(1)}) scale(${k.toFixed(3)})">${fixed(markFace, C.cream)}</g>`);
  };

  const art = {
    colours: C,
    appIcon,
    fixed,
    faces: { dog: dogFace, cat: catFace, mark: markFace },
    dog: (attrs = 'aria-hidden="true"') => svg('0 0 200 200', dogFace, attrs),
    cat: (attrs = 'aria-hidden="true"') => svg('0 0 200 200', catFace, attrs),
    mark: (attrs = 'aria-hidden="true"') => svg('0 0 200 200', markFace, attrs),
    paw: (attrs = 'aria-hidden="true"') => svg('0 0 32 32', paw, `fill="currentColor" ${attrs}`),
    pawShapes: paw,
    hero: (attrs = 'aria-hidden="true"') => svg('0 0 320 196', hero, attrs),
    iconNames: Object.keys(icons),
    icon: (name, attrs = 'aria-hidden="true"') => svg('0 0 32 32', icons[name] || '', `${ICON_ATTRS} ${attrs}`),
    uiNames: Object.keys(ui),
    ui: (name, attrs = 'aria-hidden="true"') => svg('0 0 24 24', ui[name] || '', `${ICON_ATTRS} ${attrs}`),
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = art;
  else root.BreedArt = art;
})(this);

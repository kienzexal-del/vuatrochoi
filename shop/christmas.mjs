/* ==========================================================================
   GAME GIÁ RẺ — SHARED CHRISTMAS UI MODULE
   Auto-decorates all storefronts loaded via /shop/site-menu.mjs
   ========================================================================== */
const STYLE_HREF = '/shop/christmas.css?v=9';

function ensureStylesheet() {
  if (document.querySelector('link[data-xmas-css]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = STYLE_HREF;
  link.dataset.xmasCss = '1';
  document.head.append(link);
}

// ==========================================================================
// SNOWFLAKE-CRYSTAL & FEATHERY RIM FROST SYMBOL BUILDERS (1:1 crisp vector)
// Matches reference image: translucent 6-branch snowflakes + frost ferns
// + selective luminous white-cyan border streaks, zero subject occlusion
// ==========================================================================
function buildSnowflakeSymbols() {
  const f = (n) => n.toFixed(2);

  // 1. #xmas-flake-a: 6-pointed Stellar Dendrite Snowflake (R = 24)
  let pathA = '';
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3 - Math.PI / 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    // Main crystal spear
    pathA += `M0,0 L${f(ca * 24)},${f(sa * 24)} `;
    // Inner hexagonal crystal ring + star web
    const aNext = ((k + 1) * Math.PI) / 3 - Math.PI / 2;
    const aMid = a + Math.PI / 6;
    pathA += `M${f(ca * 4.6)},${f(sa * 4.6)} L${f(Math.cos(aNext) * 4.6)},${f(Math.sin(aNext) * 4.6)} `;
    pathA += `M${f(ca * 8.4)},${f(sa * 8.4)} L${f(Math.cos(aMid) * 4.8)},${f(Math.sin(aMid) * 4.8)} L${f(Math.cos(aNext) * 8.4)},${f(Math.sin(aNext) * 8.4)} `;

    // 3 pairs of 56-deg dendritic side fronds + micro barbs on middle frond
    const branches = [
      { d: 8.5, len: 7.0, sp: 0.98, sub: false },
      { d: 14.2, len: 8.4, sp: 0.95, sub: true },
      { d: 19.2, len: 4.5, sp: 0.90, sub: false }
    ];
    for (const br of branches) {
      const bx = ca * br.d;
      const by = sa * br.d;
      for (const dir of [-1, 1]) {
        const ba = a + dir * br.sp;
        const ex = bx + Math.cos(ba) * br.len;
        const ey = by + Math.sin(ba) * br.len;
        pathA += `M${f(bx)},${f(by)} L${f(ex)},${f(ey)} `;
        if (br.sub) {
          const mx = bx + (ex - bx) * 0.56;
          const my = by + (ey - by) * 0.56;
          const sba = ba + dir * 0.82;
          pathA += `M${f(mx)},${f(my)} L${f(mx + Math.cos(sba) * 3.0)},${f(my + Math.sin(sba) * 3.0)} `;
        }
      }
    }
    // Diamond crystal tip
    const pAngleL = a - 0.42;
    const pAngleR = a + 0.42;
    pathA += `M${f(ca * 20.8)},${f(sa * 20.8)} L${f(ca * 22.6 + Math.cos(pAngleL) * 1.6)},${f(sa * 22.6 + Math.sin(pAngleL) * 1.6)} L${f(ca * 24.4)},${f(sa * 24.4)} L${f(ca * 22.6 + Math.cos(pAngleR) * 1.6)},${f(sa * 22.6 + Math.sin(pAngleR) * 1.6)} Z `;
  }

  // 2. #xmas-flake-b: 6-pointed Sectored Hex-Plate Snowflake (R = 20)
  let hexInner = '';
  let hexOuter = '';
  let pathB = '';
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3 - Math.PI / 3;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    hexInner += `${k === 0 ? 'M' : 'L'}${f(ca * 3.8)},${f(sa * 3.8)} `;
    hexOuter += `${k === 0 ? 'M' : 'L'}${f(ca * 7.8)},${f(sa * 7.8)} `;
    pathB += `M0,0 L${f(ca * 20)},${f(sa * 20)} `;
    for (const [d, len] of [[11.2, 6.2], [15.6, 3.8]]) {
      const bx = ca * d;
      const by = sa * d;
      pathB += `M${f(bx + Math.cos(a - 0.96) * len)},${f(by + Math.sin(a - 0.96) * len)} L${f(bx)},${f(by)} L${f(bx + Math.cos(a + 0.96) * len)},${f(by + Math.sin(a + 0.96) * len)} `;
    }
  }
  hexInner += 'Z';
  hexOuter += 'Z';

  // 3. #xmas-flake-c: Petite Branched Ice Starlet for rim accents (R = 14)
  let pathC = '';
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const aNext = ((k + 1) * Math.PI) / 3;
    pathC += `M0,0 L${f(ca * 14)},${f(sa * 14)} `;
    pathC += `M${f(ca * 3.1)},${f(sa * 3.1)} L${f(Math.cos(aNext) * 3.1)},${f(Math.sin(aNext) * 3.1)} `;
    for (const [d, len] of [[5.6, 3.5], [9.6, 4.6]]) {
      const bx = ca * d;
      const by = sa * d;
      pathC += `M${f(bx + Math.cos(a - 0.94) * len)},${f(by + Math.sin(a - 0.94) * len)} L${f(bx)},${f(by)} L${f(bx + Math.cos(a + 0.94) * len)},${f(by + Math.sin(a + 0.94) * len)} `;
    }
  }

  // 4. #xmas-fern-bl: Feathery Corner Frost Fan anchored at (0,0) into (+x, -y)
  let pathFern = '';
  const stems = [
    { deg: -16, len: 18 },
    { deg: -37, len: 26 },
    { deg: -55, len: 24 },
    { deg: -74, len: 17 }
  ];
  for (const st of stems) {
    const a = (st.deg * Math.PI) / 180;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    pathFern += `M0,0 L${f(ca * st.len)},${f(sa * st.len)} `;
    for (let b = 1; b <= 4; b++) {
      const t = b / 4.7;
      const bx = ca * st.len * t;
      const by = sa * st.len * t;
      const blen = st.len * 0.34 * (1 - t * 0.52);
      pathFern += `M${f(bx + Math.cos(a - 0.86) * blen)},${f(by + Math.sin(a - 0.86) * blen)} L${f(bx)},${f(by)} L${f(bx + Math.cos(a + 0.86) * blen)},${f(by + Math.sin(a + 0.86) * blen)} `;
    }
  }

  // 5. #xmas-rim-sprig: Shallow Edge Frost Sprig (anchored on edge, max height 11px)
  let pathSprig = '';
  for (const [deg, len] of [[-21, 15], [-38, 12], [-90, 9.5], [-142, 12], [-159, 15]]) {
    const a = (deg * Math.PI) / 180;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    pathSprig += `M0,0 L${f(ca * len)},${f(sa * len)} `;
    for (const t of [0.45, 0.72]) {
      const bx = ca * len * t;
      const by = sa * len * t;
      const bl = len * 0.32 * (1 - t * 0.4);
      pathSprig += `M${f(bx + Math.cos(a - 0.9) * bl)},${f(by + Math.sin(a - 0.9) * bl)} L${f(bx)},${f(by)} L${f(bx + Math.cos(a + 0.9) * bl)},${f(by + Math.sin(a + 0.9) * bl)} `;
    }
  }

  return `
    <g id="xmas-flake-a">
      <path d="${pathA}" stroke="rgba(165, 222, 255, 0.38)" stroke-width="2.0" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="${pathA}" stroke="rgba(240, 250, 255, 0.88)" stroke-width="0.88" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    </g>
    <g id="xmas-flake-b">
      <path d="${hexOuter}" fill="rgba(190, 232, 255, 0.12)" stroke="rgba(185, 230, 255, 0.48)" stroke-width="1.2"/>
      <path d="${hexInner}" fill="rgba(235, 248, 255, 0.18)" stroke="rgba(240, 250, 255, 0.78)" stroke-width="0.9"/>
      <path d="${pathB}" stroke="rgba(165, 222, 255, 0.36)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="${pathB}" stroke="rgba(242, 251, 255, 0.88)" stroke-width="0.85" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    </g>
    <g id="xmas-flake-c">
      <path d="${pathC}" stroke="rgba(170, 224, 255, 0.36)" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="${pathC}" stroke="rgba(242, 251, 255, 0.86)" stroke-width="0.82" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    </g>
    <g id="xmas-fern-bl">
      <path d="${pathFern}" stroke="rgba(162, 218, 252, 0.34)" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="${pathFern}" stroke="rgba(236, 248, 255, 0.80)" stroke-width="0.78" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    </g>
    <g id="xmas-rim-sprig">
      <path d="${pathSprig}" stroke="rgba(168, 222, 255, 0.34)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="${pathSprig}" stroke="rgba(238, 249, 255, 0.82)" stroke-width="0.75" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    </g>`;
}

const SHARED_DEFS_SVG = `
<svg width="0" height="0" style="position:absolute;pointer-events:none" aria-hidden="true">
  <defs>
    <!-- Soft 2D/3D digital-painted plush snow gradients & gentle volumetric filters -->
    <linearGradient id="snowGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="48%" stop-color="#edf6ff"/>
      <stop offset="82%" stop-color="#c9e1f6"/>
      <stop offset="100%" stop-color="#9cbfe0"/>
    </linearGradient>
    <linearGradient id="snowHighlight" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.98"/>
      <stop offset="65%" stop-color="#ffffff" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#e4f2ff" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="icicleGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#f2f9ff" stop-opacity="0.92"/>
      <stop offset="55%" stop-color="#c6e4fc" stop-opacity="0.65"/>
      <stop offset="100%" stop-color="#9dd2fa" stop-opacity="0.1"/>
    </linearGradient>
    <filter id="snowSoftBlur" x="-6%" y="-12%" width="112%" height="130%">
      <feGaussianBlur stdDeviation="1.4"/>
    </filter>
    <filter id="frostRimGlow" filterUnits="userSpaceOnUse" x="-24" y="-24" width="2400" height="2400">
      <feGaussianBlur stdDeviation="2.6" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
    <linearGradient id="frostStreakH" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#8cd6ff" stop-opacity="0"/>
      <stop offset="22%" stop-color="#c6ebff" stop-opacity="0.62"/>
      <stop offset="50%" stop-color="#ffffff" stop-opacity="1"/>
      <stop offset="78%" stop-color="#c6ebff" stop-opacity="0.62"/>
      <stop offset="100%" stop-color="#8cd6ff" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="frostStreakV" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#8cd6ff" stop-opacity="0"/>
      <stop offset="22%" stop-color="#c6ebff" stop-opacity="0.62"/>
      <stop offset="50%" stop-color="#ffffff" stop-opacity="1"/>
      <stop offset="78%" stop-color="#c6ebff" stop-opacity="0.62"/>
      <stop offset="100%" stop-color="#8cd6ff" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="frostCornerGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#d8f0ff" stop-opacity="0.34"/>
      <stop offset="50%" stop-color="#9fd6fc" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#82d4ff" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="xmasHatVelvet" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ea4353"/>
      <stop offset="55%" stop-color="#c61d2e"/>
      <stop offset="100%" stop-color="#7f0f1b"/>
    </linearGradient>
    <linearGradient id="xmasHatTrim" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#d5e6f7"/>
    </linearGradient>
    <radialGradient id="fairyHalo" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#fffbe6" stop-opacity="1"/>
      <stop offset="32%" stop-color="#ffe082" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="#ffca28" stop-opacity="0"/>
    </radialGradient>
    ${buildSnowflakeSymbols()}
  </defs>
</svg>`;

const HAT_INNER_SVG = `
  <g transform="translate(120, 0) scale(-1, 1)">
    <path d="M18 72 C24 30, 58 8, 95 26 C106 31, 111 42, 105 49 C96 42, 85 38, 76 44 C82 54, 86 64, 88 73 Z" fill="url(#xmasHatVelvet)"/>
    <path d="M28 65 C34 36, 56 18, 86 27 C66 25, 45 40, 38 66 Z" fill="rgba(255,255,255,0.2)"/>
    <circle cx="105" cy="48" r="11" fill="url(#xmasHatTrim)"/>
    <path d="M12 72 C12 63, 24 61, 35 63 C46 60, 62 61, 74 64 C85 63, 94 67, 94 75 C94 83, 83 87, 70 85 C56 88, 40 87, 27 84 C16 84, 12 79, 12 72 Z" fill="url(#xmasHatTrim)"/>
  </g>`;

const SLEIGH_SVG = `
<svg id="xmas-sleigh" viewBox="0 0 280 86" aria-hidden="true">
  <defs>
    <linearGradient id="nordicSleigh" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#f5fbff"/>
      <stop offset="100%" stop-color="#9fd3f7"/>
    </linearGradient>
  </defs>
  <path d="M202 50 Q240 52 276 42" stroke="rgba(230,194,122,0.45)" stroke-width="1.6" stroke-dasharray="3 6" fill="none"/>
  <path d="M150 42 Q112 45 80 37 Q54 35 32 32" stroke="rgba(230,194,122,0.55)" stroke-width="1.1" fill="none"/>
  <g transform="translate(8, 20)">
    <path d="M22 10 L17 2 M19 6 L14 5 M25 10 L27 2 M26 6 L31 5" stroke="#d8ecff" stroke-width="1.6" stroke-linecap="round" fill="none"/>
    <path d="M20 12 C23 11 26 14 27 18 L43 17 C49 17 52 21 51 25 L57 34 L53 36 L46 27 L34 27 L27 36 L23 34 L28 24 L21 19 L14 19 C11 19 10 16 12 14 Z" fill="url(#nordicSleigh)"/>
    <circle cx="11.5" cy="15.5" r="2.5" fill="#e64555"/>
  </g>
  <g transform="translate(68, 26) scale(0.94)">
    <path d="M22 10 L17 2 M19 6 L14 5 M25 10 L27 2 M26 6 L31 5" stroke="#d8ecff" stroke-width="1.6" stroke-linecap="round" fill="none"/>
    <path d="M20 12 C23 11 26 14 27 18 L43 17 C49 17 52 21 51 25 L57 34 L53 36 L46 27 L34 27 L27 36 L23 34 L28 24 L21 19 L14 19 C11 19 10 16 12 14 Z" fill="url(#nordicSleigh)"/>
  </g>
  <g transform="translate(142, 22)">
    <ellipse cx="42" cy="24" rx="12" ry="10" fill="#234d3e"/>
    <circle cx="24" cy="18" r="5.5" fill="#f3d6be"/>
    <path d="M18 16 C20 9 28 8 33 13 L29 17 Z" fill="#d93848"/>
    <circle cx="34" cy="13" r="2.2" fill="#ffffff"/>
    <path d="M17 24 C17 20 31 20 32 28 L32 34 L16 34 Z" fill="#c62838"/>
    <path d="M6 34 C14 34 18 28 24 28 L52 28 C58 28 63 34 60 40 L12 40 C6 40 3 37 6 34 Z" fill="#a81d2c"/>
    <path d="M4 46 C10 49 54 49 64 44 C68 42 70 39 67 37" stroke="#e6c27a" stroke-width="2.2" stroke-linecap="round" fill="none"/>
    <path d="M20 40 L18 46 M48 40 L49 46" stroke="#e6c27a" stroke-width="1.8"/>
  </g>
</svg>`;

function makePlushSnowSVG(viewBox, mainPath, crestPath, iciclesPath = '') {
  return `<svg viewBox="${viewBox}" preserveAspectRatio="none">
    ${iciclesPath ? `<path d="${iciclesPath}" fill="url(#icicleGrad)"/>` : ''}
    <path d="${mainPath}" fill="url(#snowGrad)"/>
    <path d="${crestPath}" fill="url(#snowHighlight)" filter="url(#snowSoftBlur)"/>
  </svg>`;
}

const WIDE_SNOW_SVG = makePlushSnowSVG(
  '0 0 800 62',
  'M0,46 C0,22 7,7 28,4 C70,-1 120,6 174,10 C234,14 294,4 366,7 C436,10 492,3 564,6 C638,9 708,1 768,4 C792,6 800,19 800,42 C796,48 789,45 786,34 C781,22 768,19 746,21 C710,24 684,32 646,24 C606,16 572,26 530,20 C486,14 446,24 402,19 C354,14 316,25 270,19 C220,13 182,27 136,21 C90,15 54,28 24,24 C14,23 11,35 7,47 C4,53 0,53 0,46 Z',
  'M10,26 C14,12 28,6 56,5 C96,4 142,10 194,12 C252,14 308,6 376,9 C442,12 498,5 568,8 C638,11 704,4 762,7 C782,8 790,16 792,26 C776,17 744,16 704,19 C646,23 594,14 532,17 C468,20 416,13 356,16 C296,19 238,12 182,17 C124,22 68,14 26,20 C18,21 13,24 10,26 Z',
  'M136,22 Q140,36 142,43 Q144,36 147,22 Z M578,20 Q582,33 584,39 Q586,33 589,20 Z'
);

const CARD_SNOW_VARIANTS = [
  makePlushSnowSVG(
    '0 0 320 54',
    'M0,44 C0,21 6,6 24,3 C58,-2 100,4 148,9 C200,14 252,8 296,6 C312,5 320,14 320,27 C318,32 313,30 310,22 C306,15 292,16 268,18 C226,21 190,15 148,22 C110,28 84,18 52,26 C26,32 14,26 10,43 C7,50 0,50 0,44 Z',
    'M8,25 C11,11 24,5 48,4 C88,3 132,11 182,13 C228,15 270,9 302,10 C310,10 314,15 314,20 C298,14 266,14 226,17 C180,20 140,14 96,19 C56,24 26,19 8,25 Z',
    'M58,24 Q61,36 63,42 Q65,36 67,24 Z'
  ),
  makePlushSnowSVG(
    '0 0 320 54',
    'M0,33 C0,18 7,6 25,5 C52,4 80,10 102,14 C108,15 108,19 98,20 C76,22 54,17 30,22 C14,25 10,33 6,39 C3,43 0,40 0,33 Z M156,14 C188,6 232,0 278,3 C308,5 320,16 320,42 C320,50 313,50 310,40 C305,27 294,23 272,26 C244,30 220,19 190,23 C172,25 154,19 156,14 Z',
    'M7,21 C10,10 22,7 44,7 C66,7 84,12 98,15 C80,17 56,14 32,18 C18,20 11,22 7,21 Z M166,15 C194,8 234,3 276,5 C300,6 312,14 314,27 C302,19 282,18 256,21 C224,24 192,16 166,15 Z',
    'M238,25 Q241,37 243,43 Q245,37 247,25 Z'
  ),
  makePlushSnowSVG(
    '0 0 320 54',
    'M0,31 C0,17 9,9 26,9 C64,9 108,-1 158,1 C208,3 252,11 294,9 C312,8 320,17 320,33 C319,39 314,38 311,29 C306,19 292,20 268,21 C234,23 206,30 166,26 C128,22 96,31 58,23 C28,17 13,20 9,32 C6,39 0,38 0,31 Z',
    'M8,20 C14,12 30,11 58,11 C98,11 124,3 160,4 C198,5 232,12 276,12 C298,12 310,14 313,22 C296,17 264,17 224,20 C186,23 144,18 102,21 C62,24 28,16 8,20 Z',
    'M154,26 Q157,38 159,44 Q161,38 163,26 Z'
  ),
  makePlushSnowSVG(
    '0 0 320 54',
    'M0,43 C0,20 7,5 28,3 C58,0 84,11 124,12 C164,13 206,12 246,8 C276,4 300,1 312,11 C318,16 320,28 320,44 C319,51 313,50 310,39 C305,25 292,22 268,26 C242,30 218,17 182,17 C142,17 108,18 76,25 C46,31 20,22 11,41 C7,49 0,49 0,43 Z',
    'M7,25 C10,11 24,5 48,6 C76,7 104,13 144,14 C188,15 228,13 266,8 C292,5 308,9 313,24 C300,18 280,18 252,21 C216,25 180,15 138,16 C96,17 62,22 30,21 C18,21 11,23 7,25 Z',
    'M278,25 Q281,35 283,41 Q285,35 287,25 Z'
  ),
  makePlushSnowSVG(
    '0 0 320 54',
    'M0,37 C0,16 10,4 34,4 C74,4 114,0 162,7 C210,14 256,12 292,6 C310,3 320,12 320,31 C318,37 313,36 310,26 C305,17 290,19 266,22 C228,27 194,16 154,23 C114,30 78,19 42,26 C18,30 11,34 8,44 C4,49 0,46 0,37 Z',
    'M7,22 C12,10 28,6 56,6 C96,6 132,3 176,10 C218,16 258,14 292,9 C306,7 312,13 313,21 C296,16 266,18 232,20 C192,23 152,16 112,21 C72,26 34,18 7,22 Z',
    'M88,25 Q91,35 93,40 Q95,35 97,25 Z'
  )
];

const COMBO_DECOR_SVG = `
<svg viewBox="0 0 140 64">
  <g transform="translate(76, 4)">
    <polygon points="28,4 8,48 48,48" fill="#184e3d"/>
    <polygon points="28,14 12,48 44,48" fill="#1f634d"/>
    <path d="M28,4 L20,23 L28,19 L36,23 Z" fill="#e8f4ff" opacity="0.9"/>
    <path d="M16,33 Q28,38 40,33 Q30,41 16,33 Z" fill="#d8ecff" opacity="0.65"/>
    <polygon points="28,0 29.8,4.2 34.4,4.5 30.8,7.4 32,11.8 28,9.4 24,11.8 25.2,7.4 21.6,4.5 26.2,4.2" fill="#e6c27a"/>
    <circle cx="24" cy="28" r="2.2" fill="#e6c27a"/>
    <circle cx="34" cy="34" r="2.2" fill="#d93848"/>
    <circle cx="22" cy="40" r="2" fill="#82d4ff"/>
  </g>
  <g transform="translate(18, 12)">
    <path d="M24 14 L19 4 M21 9 L16 8 M28 14 L32 4 M30 9 L35 8" stroke="#c89e72" stroke-width="2" stroke-linecap="round" fill="none"/>
    <path d="M22 15 L29 15 L33 26 L54 27 C59 27 62 31 61 36 L64 49 L59 49 L55 38 L37 38 L34 49 L29 49 L31 35 L23 26 L14 23 C12 22 12 18 15 17 Z" fill="#9c6b43"/>
    <circle cx="13" cy="19.5" r="2.6" fill="#e63946"/>
  </g>
</svg>`;

const CORNER_PINE_SVG = `
<div class="xmas-pine-corner" aria-hidden="true">
  <svg viewBox="0 0 140 110">
    <g transform="translate(8, 52) scale(0.72)">
      <path d="M24 14 L19 4 M21 9 L16 8 M28 14 L32 4 M30 9 L35 8" stroke="#c89e72" stroke-width="2.4" stroke-linecap="round" fill="none"/>
      <path d="M22 15 L29 15 L33 26 L54 27 C59 27 62 31 61 36 L64 49 L59 49 L55 38 L37 38 L34 49 L29 49 L31 35 L23 26 L14 23 C12 22 12 18 15 17 Z" fill="#9c6b43"/>
      <circle cx="13" cy="19.5" r="2.8" fill="#e63946"/>
    </g>
    <polygon points="74,38 56,98 92,98" fill="#103328"/>
    <path d="M74,38 L66,60 L74,56 L82,60 Z" fill="#e8f5ff" opacity="0.78"/>
    <polygon points="104,14 78,98 130,98" fill="#133d30"/>
    <polygon points="104,28 83,98 125,98" fill="#1a5240"/>
    <path d="M104,14 L94,42 L104,37 L114,42 Z" fill="#e8f5ff" opacity="0.88"/>
    <path d="M90,62 Q104,69 118,62 Q104,74 90,62 Z" fill="#d8ecff" opacity="0.65"/>
    <polygon points="104,7 106,12 111,12.4 107,15.8 108.3,20.8 104,18 99.7,20.8 101,15.8 97,12.4 102,12" fill="#e6c27a"/>
  </svg>
</div>`;

// ==========================================================================
// ASPECT-INDEPENDENT VECTOR BORDER FROST COMPOSER
// Uses nested percentage-anchored <svg> viewports in 1:1 CSS pixels so
// crystals NEVER stretch or crop on any card size, and NEVER touch subjects!
// ==========================================================================
function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const FROST_MARKUP_CARD = [];
const FROST_MARKUP_WIDE = [];

function buildCardFrostMarkup(seed, isWide) {
  const rand = seededRand(seed);
  const f = (n) => n.toFixed(2);
  const flakes = ['#xmas-flake-a', '#xmas-flake-b', '#xmas-flake-c'];

  // Stage 1: Selective luminous white-cyan border streaks + whisper corner mist
  const leftY = 48 + rand() * 14;
  const leftH = 24 + rand() * 12;
  const rightY = 40 + rand() * 18;
  const rightH = 24 + rand() * 12;
  const mistR = isWide ? 46 : 28;

  let bottomStreaks = '';
  if (isWide) {
    const b1X = 14 + rand() * 14;
    const b1W = 14 + rand() * 9;
    const b2X = 52 + rand() * 16;
    const b2W = 14 + rand() * 9;
    bottomStreaks = `
      <rect x="${f(b1X)}%" y="-2.1" width="${f(b1W)}%" height="2.2" rx="1.1" fill="url(#frostStreakH)" filter="url(#frostRimGlow)"/>
      <rect x="${f(b2X)}%" y="-2.1" width="${f(b2W)}%" height="2.2" rx="1.1" fill="url(#frostStreakH)" filter="url(#frostRimGlow)"/>`;
  } else {
    const bX = 18 + rand() * 34;
    const bW = 24 + rand() * 12;
    bottomStreaks = `<rect x="${f(bX)}%" y="-2.1" width="${f(bW)}%" height="2.2" rx="1.1" fill="url(#frostStreakH)" filter="url(#frostRimGlow)"/>`;
  }

  const rimLayer = `
    <g class="xmas-frost-rim">
      <svg x="0" y="100%" width="1" height="1" overflow="visible">
        <circle cx="0" cy="0" r="${mistR}" fill="url(#frostCornerGlow)"/>
      </svg>
      <svg x="100%" y="100%" width="1" height="1" overflow="visible">
        <circle cx="0" cy="0" r="${mistR}" fill="url(#frostCornerGlow)"/>
      </svg>
      <rect x="0" y="${f(leftY)}%" width="2.2" height="${f(leftH)}%" rx="1.1" fill="url(#frostStreakV)" filter="url(#frostRimGlow)"/>
      <svg x="100%" y="0" width="1" height="100%" overflow="visible">
        <rect x="-2.2" y="${f(rightY)}%" width="2.2" height="${f(rightH)}%" rx="1.1" fill="url(#frostStreakV)" filter="url(#frostRimGlow)"/>
      </svg>
      <svg x="0" y="100%" width="100%" height="1" overflow="visible">
        ${bottomStreaks}
      </svg>
    </g>`;

  // Stage 2: Corner Snowflake Crystals & Frost Fern Fans (asymmetric sizes & rotations)
  const leftPrimary = rand() > 0.45 ? '#xmas-flake-a' : '#xmas-flake-b';
  const rightPrimary = leftPrimary === '#xmas-flake-a' ? '#xmas-flake-b' : '#xmas-flake-a';
  const blScale = isWide ? (0.82 + rand() * 0.28) : (0.52 + rand() * 0.18);
  const brScale = isWide ? (0.82 + rand() * 0.28) : (0.52 + rand() * 0.18);
  const blFernS = isWide ? (0.88 + rand() * 0.26) : (0.58 + rand() * 0.16);
  const brFernS = isWide ? (0.88 + rand() * 0.26) : (0.58 + rand() * 0.16);
  const blRot = rand() * 58;
  const brRot = rand() * 58;
  const topFernS = isWide ? (0.68 + rand() * 0.18) : (0.38 + rand() * 0.08);
  const topFlakeS = isWide ? (0.56 + rand() * 0.18) : (0.34 + rand() * 0.08);

  const cornersLayer = `
    <g class="xmas-frost-corners">
      <svg x="0" y="100%" width="1" height="1" overflow="visible">
        <use href="#xmas-fern-bl" transform="scale(${f(blFernS)})" opacity="${f(0.46 + rand() * 0.16)}"/>
        <use href="${leftPrimary}" transform="translate(${f(1.5 + rand() * 3.5)}, ${f(-1.5 - rand() * 3.5)}) rotate(${f(blRot)}) scale(${f(blScale)})" opacity="${f(0.48 + rand() * 0.18)}"/>
      </svg>
      <svg x="100%" y="100%" width="1" height="1" overflow="visible">
        <use href="#xmas-fern-bl" transform="scale(-${f(brFernS)}, ${f(brFernS)})" opacity="${f(0.46 + rand() * 0.16)}"/>
        <use href="${rightPrimary}" transform="translate(${f(-1.5 - rand() * 3.5)}, ${f(-1.5 - rand() * 3.5)}) rotate(${f(brRot)}) scale(${f(brScale)})" opacity="${f(0.48 + rand() * 0.18)}"/>
      </svg>
      <svg x="0" y="20" width="1" height="1" overflow="visible">
        <use href="#xmas-fern-bl" transform="scale(${f(topFernS)}, -${f(topFernS)})" opacity="${f(isWide ? 0.42 : 0.28)}"/>
        <use href="#xmas-flake-c" transform="translate(1, 3) rotate(${f(rand() * 50)}) scale(${f(topFlakeS)})" opacity="${f(isWide ? 0.44 : 0.28)}"/>
      </svg>
      <svg x="100%" y="20" width="1" height="1" overflow="visible">
        <use href="#xmas-fern-bl" transform="scale(-${f(topFernS)}, -${f(topFernS)})" opacity="${f(isWide ? 0.42 : 0.28)}"/>
        <use href="#xmas-flake-c" transform="translate(-1, 3) rotate(${f(rand() * 50)}) scale(${f(topFlakeS)})" opacity="${f(isWide ? 0.44 : 0.28)}"/>
      </svg>
    </g>`;

  // Stage 3: Varied-size half-snowflakes & shallow frost sprigs strictly along borders
  let accents = '';
  const bottomCount = isWide ? 5 : 2;
  for (let i = 0; i < bottomCount; i++) {
    const slotSpan = 68 / bottomCount;
    const xPct = 16 + i * slotSpan + rand() * (slotSpan * 0.72);
    const useSprig = (i + Math.floor(rand() * 2)) % 2 === 1;
    if (useSprig) {
      const sc = isWide ? (0.76 + rand() * 0.36) : (0.56 + rand() * 0.22);
      accents += `
        <svg x="${f(xPct)}%" y="100%" width="1" height="1" overflow="visible">
          <use href="#xmas-rim-sprig" transform="scale(${f(sc)})" opacity="${f(0.36 + rand() * 0.18)}"/>
        </svg>`;
    } else {
      const fk = flakes[Math.floor(rand() * flakes.length)];
      const sc = isWide ? (0.44 + rand() * 0.34) : (0.34 + rand() * 0.18);
      const yOff = 2.5 + rand() * 3.0; // centered slightly outside border so only a crisp half-snowflake peeks in!
      accents += `
        <svg x="${f(xPct)}%" y="100%" width="1" height="1" overflow="visible">
          <use href="${fk}" transform="translate(0, ${f(yOff)}) rotate(${f(rand() * 60)}) scale(${f(sc)})" opacity="${f(0.38 + rand() * 0.20)}"/>
        </svg>`;
    }
  }

  // Side border half-snowflakes (kept in lower 58-84% on compact cards so top game covers stay 100% untouched!)
  const sideCount = isWide ? 2 : 1;
  for (let s = 0; s < sideCount; s++) {
    const yL = isWide ? (32 + s * 28 + rand() * 16) : (60 + rand() * 22);
    const yR = isWide ? (30 + s * 28 + rand() * 18) : (58 + rand() * 24);
    const scL = isWide ? (0.44 + rand() * 0.28) : (0.34 + rand() * 0.14);
    const scR = isWide ? (0.44 + rand() * 0.28) : (0.34 + rand() * 0.14);
    const fkL = flakes[(s + 1) % flakes.length];
    const fkR = flakes[(s + 2) % flakes.length];
    accents += `
      <svg x="0" y="${f(yL)}%" width="1" height="1" overflow="visible">
        <use href="${fkL}" transform="translate(-2.5, 0) rotate(${f(rand() * 60)}) scale(${f(scL)})" opacity="${f(0.36 + rand() * 0.18)}"/>
      </svg>
      <svg x="100%" y="${f(yR)}%" width="1" height="1" overflow="visible">
        <use href="${fkR}" transform="translate(2.5, 0) rotate(${f(rand() * 60)}) scale(${f(scR)})" opacity="${f(0.36 + rand() * 0.18)}"/>
      </svg>`;
  }

  return `<svg class="xmas-frost-svg" width="100%" height="100%" aria-hidden="true">
    ${rimLayer}
    ${cornersLayer}
    <g class="xmas-frost-accents">${accents}</g>
  </svg>`;
}

function getFrostMarkup(index, isWide) {
  const pool = isWide ? FROST_MARKUP_WIDE : FROST_MARKUP_CARD;
  const slot = index % (isWide ? 6 : 10);
  if (!pool[slot]) {
    pool[slot] = buildCardFrostMarkup((isWide ? 9100 : 3700) + slot * 7919, isWide);
  }
  return pool[slot];
}

function buildGarlandSVG(width, height = 36, swagWidth = 230) {
  const swags = Math.max(2, Math.round(width / swagWidth));
  const step = width / swags;
  const bulbsPerSwag = width < 500 ? 6 : 8;

  let wireD = `M 0,2`;
  let lights = '';
  let idx = 0;

  for (let s = 0; s < swags; s++) {
    const x0 = s * step;
    const x2 = x0 + step;
    const x1 = x0 + step * 0.5;
    const y0 = 2;
    const y2 = 2;
    const y1 = height * 1.48;

    wireD += ` Q ${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;

    for (let b = 1; b <= bulbsPerSwag; b++) {
      const t = b / (bulbsPerSwag + 1);
      const u = 1 - t;
      const bx = u * u * x0 + 2 * u * t * x1 + t * t * x2;
      const by = u * u * y0 + 2 * u * t * y1 + t * t * y2;
      const dur = (1.35 + ((idx * 37) % 11) * 0.14).toFixed(2);
      const delay = (((idx * 23) % 13) * 0.16).toFixed(2);
      const haloR = (6.5 + (idx % 3) * 1.6).toFixed(1);
      idx += 1;

      lights += `
        <g class="xmas-fairy-dot" style="--bulb-dur:${dur}s;--bulb-delay:${delay}s">
          <circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="${haloR}" fill="url(#fairyHalo)"/>
          <circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="1.7" fill="#fffdf2"/>
        </g>`;
    }
  }

  return `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none">
    <path d="${wireD}" stroke="rgba(220, 232, 245, 0.36)" stroke-width="1.05" fill="none"/>
    ${lights}
  </svg>`;
}

export function initChristmasUI() {
  if (document.body.dataset.xmasInit) return;
  document.body.dataset.xmasInit = '1';
  ensureStylesheet();

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Mount shared defs, separated background snowfall canvas + intro canvas, flying hat, sleigh, pine, controls
  document.body.insertAdjacentHTML('afterbegin', SHARED_DEFS_SVG);

  const bgCanvas = document.createElement('canvas');
  bgCanvas.id = 'xmas-bg-canvas';
  bgCanvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(bgCanvas);

  const introCanvas = document.createElement('canvas');
  introCanvas.id = 'xmas-intro-canvas';
  introCanvas.setAttribute('aria-hidden', 'true');
  document.body.append(introCanvas);

  const flyingHat = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  flyingHat.id = 'xmas-flying-hat';
  flyingHat.setAttribute('viewBox', '0 0 120 100');
  flyingHat.setAttribute('aria-hidden', 'true');
  flyingHat.innerHTML = HAT_INNER_SVG;
  document.body.append(flyingHat);

  document.body.insertAdjacentHTML('beforeend', SLEIGH_SVG);
  document.body.insertAdjacentHTML('beforeend', CORNER_PINE_SVG);

  const sleighEl = document.getElementById('xmas-sleigh');
  const isLocalHost = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  let btnReplay = null;
  let btnPause = null;
  if (isLocalHost) {
    const controls = document.createElement('div');
    controls.className = 'xmas-controls';
    controls.setAttribute('role', 'toolbar');
    controls.setAttribute('aria-label', 'Điều khiển hiệu ứng Giáng Sinh');
    controls.innerHTML = `
      <button type="button" class="xmas-ctrl-btn xmas-ctrl-btn--accent" id="xmas-replay-btn" title="Phát lại Intro Giáng Sinh">▶ Intro</button>
      <button type="button" class="xmas-ctrl-btn xmas-pause-disc" id="xmas-pause-btn" aria-pressed="false" aria-label="Tạm dừng tuyết rơi" title="Tạm dừng / Tiếp tục tuyết rơi">⏸</button>
    `;
    document.body.append(controls);
    btnReplay = document.getElementById('xmas-replay-btn');
    btnPause = document.getElementById('xmas-pause-btn');
  }

  // 2. Wrap Logo G & mount anchored Santa Hat
  let logoTarget = null;
  let landedHat = null;
  const brandLogo = document.querySelector('.brand-logo');
  if (brandLogo) {
    const wrap = document.createElement('span');
    wrap.className = 'brand-logo-wrap';
    brandLogo.parentNode.insertBefore(wrap, brandLogo);
    wrap.append(brandLogo);

    const hat = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    hat.classList.add('logo-santa-hat');
    hat.setAttribute('viewBox', '0 0 120 100');
    hat.setAttribute('aria-hidden', 'true');
    hat.innerHTML = HAT_INNER_SVG;
    wrap.append(hat);

    logoTarget = wrap;
    landedHat = hat;
  }

  // 3. Mount Christmas Fairy Lights on .header & inside ☰ #site-menu drawer
  const headerEl = document.querySelector('header.header');
  let garlandEl = null;
  if (headerEl) {
    garlandEl = document.createElement('div');
    garlandEl.className = 'xmas-garland';
    garlandEl.setAttribute('aria-hidden', 'true');
    headerEl.append(garlandEl);
  }
  const drawerHead = document.querySelector('#site-menu .drawer-head');
  if (drawerHead) {
    const mini = document.createElement('div');
    mini.className = 'xmas-drawer-garland';
    mini.setAttribute('aria-hidden', 'true');
    mini.innerHTML = buildGarlandSVG(320, 24, 160);
    drawerHead.append(mini);
  }

  function renderHeaderGarland() {
    if (!garlandEl) return;
    const w = Math.max(320, window.innerWidth);
    garlandEl.innerHTML = buildGarlandSVG(w, 36, w < 640 ? 170 : 240);
  }
  renderHeaderGarland();

  // 4. Universal Snow Cap & Snowflake-Crystal Border Frost Decorator across ALL storefronts
  let cardCounter = 0;
  let wideCounter = 0;
  let hasComboDecor = false;

  function attachSnow(el, wide = false, addPineReindeer = false, delayMs = 180) {
    if (!el || el.dataset.xmasSnow) return;
    el.dataset.xmasSnow = '1';
    el.classList.add('xmas-snow-target');

    if (addPineReindeer) {
      const decor = document.createElement('div');
      decor.className = 'xmas-combo-decor';
      decor.setAttribute('aria-hidden', 'true');
      decor.innerHTML = COMBO_DECOR_SVG;
      el.append(decor);
    }

    const cap = document.createElement('div');
    cap.className = wide ? 'xmas-snow-cap xmas-snow-cap--wide' : 'xmas-snow-cap';
    cap.setAttribute('aria-hidden', 'true');
    cap.style.setProperty('--snow-delay', `${delayMs}ms`);
    cap.innerHTML = wide
      ? WIDE_SNOW_SVG
      : CARD_SNOW_VARIANTS[cardCounter % CARD_SNOW_VARIANTS.length];
    if (!wide) cardCounter += 1;
    el.append(cap);

    // Non-obscuring snowflake-crystal border frost (unique positions & sizes per card)
    const frost = document.createElement('div');
    frost.className = wide ? 'xmas-frost-crawl xmas-frost-crawl--wide' : 'xmas-frost-crawl';
    frost.setAttribute('aria-hidden', 'true');
    const frostIdx = wide ? wideCounter++ : cardCounter;
    frost.innerHTML = getFrostMarkup(frostIdx, wide);
    el.append(frost);
  }

  function decorateAllStorefronts() {
    // /games/
    document.querySelectorAll('.featured-stage:not([data-xmas-snow])').forEach(el => {
      attachSnow(el, true, false, 100);
    });
    document.querySelectorAll('.catalog-toolbar:not([data-xmas-snow])').forEach(el => {
      attachSnow(el, true, false, 150);
    });
    document.querySelectorAll('.combo-showcase:not([data-xmas-snow])').forEach(el => {
      attachSnow(el, true, !hasComboDecor, 180);
      hasComboDecor = true;
    });
    document.querySelectorAll('.game-card:not([data-xmas-snow])').forEach(el => {
      attachSnow(el, false, false, Math.min(580, 220 + (cardCounter % 4) * 80));
    });

    // /rentals/
    document.querySelectorAll('.rental-package:not([data-xmas-snow])').forEach((el, idx) => {
      attachSnow(el, true, !hasComboDecor && idx === 0, 140 + idx * 120);
      if (idx === 0) hasComboDecor = true;
    });

    // /translations/ & /rentals/ detail cards
    document.querySelectorAll('.translation-card:not([data-xmas-snow])').forEach(el => {
      attachSnow(el, false, false, Math.min(580, 180 + (cardCounter % 4) * 80));
    });
    document.querySelectorAll('.translation-help:not([data-xmas-snow])').forEach(el => {
      attachSnow(el, true, false, 280);
    });

    // /buy/* (Windows, macOS, Steam Deck, Linux)
    document.querySelectorAll('.plans:not([data-xmas-snow])').forEach(el => {
      attachSnow(el, true, false, 150);
    });
    document.querySelectorAll('.checkout:not([data-xmas-snow])').forEach(el => {
      attachSnow(el, true, !hasComboDecor, 220);
      hasComboDecor = true;
    });
    document.querySelectorAll('.checkout-detail:not([data-xmas-snow])').forEach(el => {
      attachSnow(el, true, false, 180);
    });

    // /mobile/ (apple-style cards)
    document.querySelectorAll('.panel:not([data-xmas-snow]), .download-card:not([data-xmas-snow]), .install-card:not([data-xmas-snow])').forEach(el => {
      attachSnow(el, false, false, Math.min(500, 180 + (cardCounter % 4) * 80));
    });
  }

  const mainEl = document.querySelector('main') || document.body;
  const observer = new MutationObserver(() => decorateAllStorefronts());
  observer.observe(mainEl, { childList: true, subtree: true });
  decorateAllStorefronts();

  // ==========================================================================
  // GRADUAL SCROLL-UP FROST CRYSTALLIZATION ("lăn chuột lên -> từ từ xuất hiện")
  // Listens to both wheel & scroll so rolling wheel UP even at scrollY=0 works!
  // ==========================================================================
  let lastScrollY = window.scrollY || 0;
  let scrollTicking = false;
  let frostActive = false;

  function updateVisibleCardFrost(shouldFreeze) {
    frostActive = shouldFreeze;
    const targets = document.querySelectorAll('.xmas-snow-target');
    const vh = window.innerHeight;
    targets.forEach((el) => {
      if (shouldFreeze) {
        const rect = el.getBoundingClientRect();
        if (rect.top < vh + 90 && rect.bottom > -90) {
          el.classList.add('xmas-frosted');
        }
      } else {
        el.classList.remove('xmas-frosted');
      }
    });
  }

  let touchStartY = 0;
  window.addEventListener('touchstart', (e) => {
    if (e.touches && e.touches[0]) touchStartY = e.touches[0].clientY;
  }, { passive: true });
  window.addEventListener('touchmove', (e) => {
    if (!e.touches || !e.touches[0]) return;
    const dy = e.touches[0].clientY - touchStartY;
    if (dy > 14) updateVisibleCardFrost(true);
    else if (dy < -18) updateVisibleCardFrost(false);
  }, { passive: true });

  window.addEventListener('wheel', (e) => {
    if (e.deltaY < -3) {
      updateVisibleCardFrost(true);
    } else if (e.deltaY > 8) {
      updateVisibleCardFrost(false);
    }
  }, { passive: true });

  window.addEventListener('scroll', () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      const currentY = window.scrollY || 0;
      const delta = currentY - lastScrollY;
      if (delta < -3) {
        updateVisibleCardFrost(true);
      } else if (delta > 8) {
        updateVisibleCardFrost(false);
      } else if (frostActive) {
        // Keep newly revealed upper cards crystallizing smoothly while scrolling up
        updateVisibleCardFrost(true);
      }
      lastScrollY = currentY;
      scrollTicking = false;
    });
  }, { passive: true });

  // 5. Separated Background Snowfall Canvas (z-index: 0) + Intro Wind Canvas (z-index: 9990)
  const bgCtx = bgCanvas.getContext('2d');
  const introCtx = introCanvas.getContext('2d');
  let W = window.innerWidth;
  let H = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    bgCanvas.width = Math.floor(W * dpr);
    bgCanvas.height = Math.floor(H * dpr);
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    introCanvas.width = Math.floor(W * dpr);
    introCanvas.height = Math.floor(H * dpr);
    introCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderHeaderGarland();
  }
  window.addEventListener('resize', resize);
  resize();

  let paused = reducedMotion;
  let introRunning = false;
  let introCanvasDirty = false;
  let introStart = 0;
  let hatLanded = false;
  let settledTriggered = false;

  const ambientFlakes = [];
  const gustFlakes = [];
  const ribbons = [];
  const sparkles = [];

  function seedAmbient() {
    ambientFlakes.length = 0;
    const count = W < 640 ? 40 : 72;
    for (let i = 0; i < count; i++) {
      const isCrystal = i % 3 === 0;
      ambientFlakes.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: isCrystal ? (4.5 + Math.random() * 6.5) : (1.1 + Math.random() * 2.3),
        vy: 0.34 + Math.random() * 0.78,
        vx: -0.2 - Math.random() * 0.3,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.012,
        crystal: isCrystal,
        alpha: isCrystal ? (0.28 + Math.random() * 0.36) : (0.3 + Math.random() * 0.48)
      });
    }
  }
  seedAmbient();

  function drawCrystalFlake(ctx, x, y, radius, angle, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = `rgba(232, 246, 255, ${alpha})`;
    ctx.lineWidth = radius > 7.5 ? 1.15 : 0.9;
    ctx.lineCap = 'round';
    for (let k = 0; k < 6; k++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -radius);
      ctx.moveTo(0, -radius * 0.45);
      ctx.lineTo(-radius * 0.24, -radius * 0.65);
      ctx.moveTo(0, -radius * 0.45);
      ctx.lineTo(radius * 0.24, -radius * 0.65);
      ctx.moveTo(0, -radius * 0.72);
      ctx.lineTo(-radius * 0.2, -radius * 0.88);
      ctx.moveTo(0, -radius * 0.72);
      ctx.lineTo(radius * 0.2, -radius * 0.88);
      ctx.stroke();
    }
    ctx.restore();
  }

  function createWindBurst() {
    gustFlakes.length = 0;
    ribbons.length = 0;
    sparkles.length = 0;

    const flakeCount = W < 640 ? 48 : 90;
    for (let i = 0; i < flakeCount; i++) {
      gustFlakes.push({
        x: W + Math.random() * W * 0.85,
        y: Math.random() * H * 0.9,
        r: 1.3 + Math.random() * 2.4,
        vx: -(16 + Math.random() * 18),
        vy: -0.8 + Math.random() * 3.5,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.42 + Math.random() * 0.42
      });
    }

    for (let i = 0; i < 6; i++) {
      ribbons.push({
        x: W + 120 + i * 115,
        y: H * (0.14 + i * 0.13),
        speed: 24 + Math.random() * 9,
        amp: 20 + Math.random() * 26,
        freq: 0.0075 + Math.random() * 0.004,
        len: 220 + Math.random() * 130,
        width: 1.4 + Math.random() * 1.8,
        alpha: 0.22 + Math.random() * 0.24
      });
    }
  }

  function spawnTouchdownFrost(x, y) {
    for (let i = 0; i < 14; i++) {
      const a = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.25;
      const spd = 1.4 + Math.random() * 2.6;
      sparkles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 0.8,
        r: 1.5 + Math.random() * 1.8,
        life: 1,
        decay: 0.028 + Math.random() * 0.015
      });
    }
  }

  function cubicBezier(p0, p1, p2, p3, t) {
    const u = 1 - t;
    return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function getTargetHatBox() {
    if (!logoTarget) return null;
    const rect = logoTarget.getBoundingClientRect();
    const small = W <= 780;
    return {
      x: rect.left + (small ? -4 : -5),
      y: rect.top + (small ? -17 : -19),
      w: small ? 44 : 48,
      h: small ? 36 : 40
    };
  }

  function triggerSleigh() {
    if (reducedMotion || !sleighEl || document.body.classList.contains('xmas-hide-decor')) return;
    sleighEl.classList.remove('is-flying');
    void sleighEl.offsetWidth;
    sleighEl.classList.add('is-flying');
  }

  function startIntro(forceReplay = false) {
    decorateAllStorefronts();
    if (reducedMotion) {
      document.body.classList.add('xmas-settled');
      landedHat?.classList.add('is-landed');
      return;
    }

    const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    const alreadyPlayed = !forceReplay && !isLocal && sessionStorage.getItem('ggr_xmas_intro_v1') === '1';
    if (alreadyPlayed) {
      document.body.classList.add('xmas-settled');
      landedHat?.classList.add('is-landed');
      return;
    }
    try { sessionStorage.setItem('ggr_xmas_intro_v1', '1'); } catch {}

    document.body.classList.remove('xmas-settled');
    landedHat?.classList.remove('is-landed');
    flyingHat.style.opacity = '0';

    introRunning = true;
    introCanvasDirty = true;
    hatLanded = !logoTarget;
    settledTriggered = false;
    introStart = performance.now();
    createWindBurst();
    setTimeout(triggerSleigh, 850);
  }

  function frame(now) {
    // A. Foreground intro canvas (ONLY active during 2s opening wind + logo touchdown sparkles)
    if (introRunning || sparkles.length > 0 || introCanvasDirty) {
      introCtx.clearRect(0, 0, W, H);
      introCanvasDirty = introRunning || sparkles.length > 0;

      if (introRunning) {
        const elapsed = now - introStart;
        const windFade = elapsed < 1200 ? 1 : Math.max(0, 1 - (elapsed - 1200) / 650);

        if (windFade > 0) {
          for (const r of ribbons) {
            r.x -= r.speed;
            introCtx.beginPath();
            for (let s = 0; s <= 22; s++) {
              const px = r.x + (s / 22) * r.len;
              const py = r.y + Math.sin(px * r.freq) * r.amp - (W - px) * 0.06;
              if (s === 0) introCtx.moveTo(px, py);
              else introCtx.lineTo(px, py);
            }
            const grad = introCtx.createLinearGradient(r.x, r.y, r.x + r.len, r.y);
            grad.addColorStop(0, 'rgba(210, 238, 255, 0)');
            grad.addColorStop(0.4, `rgba(224, 245, 255, ${(r.alpha * windFade).toFixed(3)})`);
            grad.addColorStop(1, 'rgba(210, 238, 255, 0)');
            introCtx.strokeStyle = grad;
            introCtx.lineWidth = r.width;
            introCtx.lineCap = 'round';
            introCtx.stroke();
          }

          for (const f of gustFlakes) {
            f.x += f.vx;
            f.y += f.vy + Math.sin(f.phase + elapsed * 0.009) * 1.3;
            introCtx.beginPath();
            introCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
            introCtx.fillStyle = `rgba(238, 248, 255, ${(f.alpha * windFade).toFixed(3)})`;
            introCtx.fill();
          }
        }

        const hatDelay = 180;
        const hatDur = 1300;
        if (!hatLanded && elapsed >= hatDelay) {
          const target = getTargetHatBox();
          if (target) {
            const rawT = Math.min(1, (elapsed - hatDelay) / hatDur);
            const t = easeOutCubic(rawT);
            const hx = cubicBezier(W + 50, W * 0.62, Math.max(target.x + 140, W * 0.24), target.x, t);
            const hy = cubicBezier(H * 0.36, H * 0.12, Math.max(target.y - 44, 8), target.y, t);
            const rot = -360 * (1 - t) + 7;
            const scale = 1.5 - 0.5 * t;

            flyingHat.style.width = `${target.w}px`;
            flyingHat.style.height = `${target.h}px`;
            flyingHat.style.opacity = rawT < 0.08 ? String(rawT / 0.08) : '1';
            flyingHat.style.transform = `translate3d(${hx.toFixed(1)}px, ${hy.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg) scale(${scale.toFixed(3)})`;

            if (rawT >= 1) {
              hatLanded = true;
              flyingHat.style.opacity = '0';
              landedHat?.classList.add('is-landed');
              spawnTouchdownFrost(target.x + target.w * 0.5, target.y + target.h * 0.7);
            }
          }
        }

        if (!settledTriggered && elapsed >= 680) {
          settledTriggered = true;
          decorateAllStorefronts();
          document.body.classList.add('xmas-settled');
        }
        if (elapsed > 2050) {
          introRunning = false;
        }
      }

      for (let i = sparkles.length - 1; i >= 0; i--) {
        const s = sparkles[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.06;
        s.life -= s.decay;
        if (s.life <= 0) {
          sparkles.splice(i, 1);
          continue;
        }
        introCtx.beginPath();
        introCtx.arc(s.x, s.y, s.r * s.life, 0, Math.PI * 2);
        introCtx.fillStyle = `rgba(245, 252, 255, ${s.life.toFixed(3)})`;
        introCtx.fill();
      }
    }

    // B. Background ambient snowfall (z-index: 0 — behind all product cards!)
    if (!paused && !document.hidden) {
      bgCtx.clearRect(0, 0, W, H);
      for (const f of ambientFlakes) {
        f.phase += 0.01;
        f.x += f.vx + Math.sin(f.phase) * 0.36;
        f.y += f.vy;
        if (f.y > H + 16) { f.y = -16; f.x = Math.random() * W; }
        if (f.x < -16) f.x = W + 16;
        if (f.x > W + 16) f.x = -16;
        if (f.crystal) {
          f.rot += f.vrot;
          drawCrystalFlake(bgCtx, f.x, f.y, f.r, f.rot, f.alpha.toFixed(3));
        } else {
          bgCtx.beginPath();
          bgCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          bgCtx.fillStyle = `rgba(236, 246, 255, ${f.alpha.toFixed(3)})`;
          bgCtx.fill();
        }
      }
    }

    requestAnimationFrame(frame);
  }

  btnReplay?.addEventListener('click', () => startIntro(true));
  btnPause?.addEventListener('click', () => {
    paused = !paused;
    btnPause.setAttribute('aria-pressed', String(paused));
    btnPause.textContent = paused ? '▶' : '⏸';
    btnPause.setAttribute('aria-label', paused ? 'Tiếp tục tuyết rơi' : 'Tạm dừng tuyết rơi');
  });

  requestAnimationFrame(frame);
  setTimeout(() => startIntro(false), 200);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initChristmasUI, { once: true });
} else {
  initChristmasUI();
}

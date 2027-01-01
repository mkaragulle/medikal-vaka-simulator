/*
 * Branş simgeleri: 48×48, tek çizim dili.
 * a = ana renk dolgu, b = ana rengin açık tonu, c = vurgu, h = zemin (boşluk), l / lc / lh = aynı renklerde çizgi.
 * Renkler app.css içindeki .art kurallarından gelir; tema değişince simgeler de değişir.
 */
export const branchArt = {
  // Kafatası
  anatomy: `<path class="b" d="M15 35h18v5.2a3.3 3.3 0 0 1-3.3 3.3H18.3a3.3 3.3 0 0 1-3.3-3.3Z"/>
    <path class="a" d="M24 4.5C13.2 4.5 6.5 11.6 6.5 20.6c0 5 2 8.6 5.2 11v3.1a2.8 2.8 0 0 0 2.8 2.8h19a2.8 2.8 0 0 0 2.8-2.8v-3.1c3.2-2.4 5.2-6 5.2-11 0-9-6.7-16.1-17.5-16.1Z"/>
    <circle class="h" cx="16.8" cy="22.3" r="4.7"/><circle class="h" cx="31.2" cy="22.3" r="4.7"/><path class="h" d="M24 27.2 26.7 32h-5.4Z"/>
    <path class="lh" d="M20 37.5v5.8M28 37.5v5.8M24 37.5v5.8" stroke-width="1.8"/><path class="lc" d="m13.5 12.3 3.3 2.2 1.7-3.2 3 2.3" stroke-width="2.2"/>`,
  // Kalp ve ritim
  physiology: `<path class="b" d="M24 42.5C13 35 5 27.8 5 18.7 5 12 10 7.5 15.7 7.5c3.5 0 6.5 1.7 8.3 4.5 1.8-2.8 4.8-4.5 8.3-4.5C38 7.5 43 12 43 18.7c0 9.1-8 16.3-19 23.8Z"/>
    <path class="l" d="M3.5 25h10.3l3.7-8.5 6.3 17 5-12.5 2.4 4h6.3" stroke-width="3.2"/><circle class="c" cx="41" cy="25" r="3.6"/>`,
  // Dört hücreli embriyo
  'histology-embryology': `<circle class="l" cx="24" cy="24" r="19.5" stroke-width="3"/>
    <circle class="b" cx="17" cy="17.6" r="8.3"/><circle class="b" cx="31" cy="30.4" r="8.3"/><circle class="a" cx="31" cy="17.2" r="8"/><circle class="a" cx="17" cy="30.8" r="8"/>
    <circle class="a" cx="16.4" cy="17" r="3"/><circle class="a" cx="31.6" cy="31" r="3"/><circle class="h" cx="31.6" cy="16.6" r="3"/><circle class="c" cx="16.4" cy="31.4" r="3.2"/>`,
  // Erlenmeyer
  'medical-biochemistry': `<path class="b" d="M18.5 7h11v11.5l9.7 17.3A4.8 4.8 0 0 1 35 43H13a4.8 4.8 0 0 1-4.2-7.2l9.7-17.3Z"/>
    <path class="a" d="M14.2 26.2c3.6-2.3 6.5-1.8 9.8 0s6.3 2.2 9.8 0l5.4 9.6A4.8 4.8 0 0 1 35 43H13a4.8 4.8 0 0 1-4.2-7.2Z"/>
    <rect class="a" x="14.8" y="4" width="18.4" height="5" rx="2.5"/>
    <circle class="h" cx="19" cy="34.5" r="2.6"/><circle class="h" cx="28.5" cy="37" r="1.8"/><circle class="c" cx="24.5" cy="20" r="2.3"/><circle class="c" cx="27" cy="14" r="1.5"/>`,
  // Bakteriyofaj
  'medical-microbiology': `<path class="a" d="M24 3.5 34 9.3v11.4L24 26.5l-10-5.8V9.3Z"/><path class="b" d="M24 3.5 34 9.3 24 15 14 9.3Z"/><path class="lh" d="M24 15v11.5M24 15 14 9.3M24 15l10-5.7" stroke-width="1.6"/>
    <rect class="b" x="21" y="27.5" width="6" height="10.5" rx="1"/><path class="l" d="M21 31h6M21 34.5h6" stroke-width="1.8"/><rect class="a" x="16.5" y="36.5" width="15" height="4" rx="2"/>
    <path class="l" d="M17.5 37 11 29.5 5.5 42.5M30.5 37l6.5-7.5 5.5 13" stroke-width="2.7"/><path class="lc" d="M21 42.5v2M27 42.5v2" stroke-width="2.7"/>`,
  // Mikroskop
  'medical-pathology': `<path class="b" d="M29 14.2c7.5 2 12 7.7 12 14.3 0 5-2.7 9.3-6.8 11.8h-8.4C32 38.8 36 34.5 36 28.8c0-4.4-3.2-7.9-8.2-9Z"/>
    <rect class="a" x="8" y="39" width="33" height="5.5" rx="2.7"/><rect class="a" x="9" y="31" width="17" height="4" rx="2"/>
    <g transform="rotate(-24 21 18)"><rect class="a" x="15.5" y="6.5" width="11" height="18.5" rx="2.6"/><rect class="b" x="17.5" y="2.5" width="7" height="5" rx="1.6"/><path class="a" d="M18 25.5h6v3.2a1.3 1.3 0 0 1-1.3 1.3h-3.4a1.3 1.3 0 0 1-1.3-1.3Z"/><path class="lh" d="M15.5 12.5h11" stroke-width="1.7"/></g>
    <circle class="c" cx="38" cy="10.5" r="3.6"/>`,
  // Kapsül ve tablet
  'medical-pharmacology': `<g transform="rotate(-45 21.5 21.5)"><path class="a" d="M21.5 12.5H11.2a9 9 0 0 0 0 18h10.3Z"/><path class="b" d="M21.5 12.5h10.3a9 9 0 0 1 0 18H21.5Z"/><path class="lh" d="M9 17.5c1-.9 2-1.3 3.4-1.3h3.4" stroke-width="2.2"/></g>
    <circle class="c" cx="35.5" cy="35.5" r="8"/><path class="lh" d="m31.3 39.7 8.4-8.4" stroke-width="2.2"/>`,
  // Stetoskop
  'internal-medicine': `<path class="l" d="M11.5 6H8.3A2.3 2.3 0 0 0 6 8.3v8.2a10.5 10.5 0 0 0 21 0V8.3A2.3 2.3 0 0 0 24.7 6h-3.2" stroke-width="3.5"/>
    <path class="lb" d="M16.5 28.5v4a9.5 9.5 0 0 0 9.5 9.5h1.5a9.5 9.5 0 0 0 9.5-9.5V29" stroke-width="3.5"/><circle class="a" cx="37" cy="21.5" r="7.8"/><circle class="h" cx="37" cy="21.5" r="4.7"/><circle class="c" cx="37" cy="21.5" r="2.9"/>`,
  // Oyuncak ayı
  pediatrics: `<circle class="a" cx="11.5" cy="12" r="7"/><circle class="a" cx="36.5" cy="12" r="7"/><circle class="h" cx="11.5" cy="12" r="3"/><circle class="h" cx="36.5" cy="12" r="3"/>
    <path class="a" d="M24 8.5c10.5 0 18 7 18 17s-7.5 18-18 18-18-8-18-18 7.5-17 18-17Z"/><ellipse class="h" cx="24" cy="32" rx="9" ry="7.3"/><ellipse class="b" cx="24" cy="32" rx="9" ry="7.3"/>
    <circle class="h" cx="15.8" cy="22.5" r="2.3"/><circle class="h" cx="32.2" cy="22.5" r="2.3"/><path class="c" d="M24 31.8c-2 0-3.5-1.2-3.5-2.5S22 27.2 24 27.2s3.5.8 3.5 2.1-1.5 2.5-3.5 2.5Z"/><path class="l" d="M20.7 34.5c1.8 1.5 4.8 1.5 6.6 0" stroke-width="1.9"/>`,
  // Bistüri ve dikiş
  'general-surgery': `<path class="b" d="M43.5 4.5c.3 6.5-2.5 13.7-9.5 20.7l-6.7-6.7L41 4.8a1.4 1.4 0 0 1 2.5-.3Z"/><path class="a" d="m25.3 16.5 10.7 10.7-3 3L22.3 19.5Z"/><path class="a" d="m20.7 21 10.8 10.8L16.6 41.3a4.5 4.5 0 0 1-5.6-.6 4.5 4.5 0 0 1-.6-5.6Z"/><path class="lh" d="m18 31 3.5 3.5" stroke-width="2"/>
    <path class="lc" d="M4.5 20.5 18 7M6 13l5.5 5.5M12 7l5.5 5.5" stroke-width="2.7"/>`,
  // Rahim ve yumurtalıklar
  'obstetrics-gynecology': `<path class="l" d="M17 12.5C11.5 8 6.5 10 6.5 16M31 12.5C36.5 8 41.5 10 41.5 16" stroke-width="3.3"/>
    <path class="a" d="M14.5 9.5c6-1.7 13-1.7 19 0 2 .6 2.9 2.5 2.3 4.5-1.9 6.4-4.5 11.8-6.3 15.5l-.6 11.7a2.8 2.8 0 0 1-2.8 2.7h-4.2a2.8 2.8 0 0 1-2.8-2.7l-.6-11.7C16.7 25.8 14.1 20.4 12.2 14c-.6-2 .3-3.9 2.3-4.5Z"/>
    <path class="hb" d="M18.5 14.5h11c-1.3 5-3 8.7-5.5 12.7-2.5-4-4.2-7.7-5.5-12.7Z"/><path class="lh" d="M24 31.5V40" stroke-width="2.2"/><ellipse class="c" cx="6.8" cy="20.3" rx="4" ry="4.8"/><ellipse class="c" cx="41.2" cy="20.3" rx="4" ry="4.8"/>`,
  // Göz, damla, kemik ve refleks çekici: dört ayrı staj
  'minor-rotations': `<path class="a" d="M3.5 13.5C6 8.7 9.3 6.3 13 6.3s7 2.4 9.5 7.2c-2.5 4.8-5.8 7.2-9.5 7.2s-7-2.4-9.5-7.2Z"/><circle class="h" cx="13" cy="13.5" r="4.3"/><circle class="c" cx="13" cy="13.5" r="2.5"/>
    <path class="b" d="M35.5 3.5c4.8 5.5 7.3 9 7.3 12a7.3 7.3 0 0 1-14.6 0c0-3 2.5-6.5 7.3-12Z"/><path class="l" d="M39 15.8a3.6 3.6 0 0 1-3.4 3.4" stroke-width="2"/>
    <g transform="rotate(-45 13 35)"><rect class="b" x="6" y="32.4" width="14" height="5.2"/><circle class="b" cx="5.5" cy="32" r="3.3"/><circle class="b" cx="5.5" cy="38" r="3.3"/><circle class="b" cx="20.5" cy="32" r="3.3"/><circle class="b" cx="20.5" cy="38" r="3.3"/></g>
    <g transform="rotate(38 35.5 35)"><path class="a" d="M28 27.5h15a1.6 1.6 0 0 1 1.3 2.5l-2.5 3.6a1.6 1.6 0 0 1-1.3.7h-10a1.6 1.6 0 0 1-1.3-.7L26.7 30a1.6 1.6 0 0 1 1.3-2.5Z"/><path class="l" d="M35.5 35v10" stroke-width="3"/></g>`,
  // Vaka kartları ve şimşek
  'tus-spot-olgular': `<rect class="b" x="5" y="9" width="27" height="33" rx="5" transform="rotate(-9 18.5 25.5)"/><rect class="a" x="14" y="6.5" width="28" height="35" rx="5.5"/>
    <path class="c" d="M30.3 11.5 19.8 25.3a1 1 0 0 0 .8 1.6h5.7l-1.7 9a.8.8 0 0 0 1.4.6l10.3-13.8a1 1 0 0 0-.8-1.6h-5.6l1.8-9a.8.8 0 0 0-1.4-.6Z"/>`,
};

/** KlinikIQ simgesi: halka Q'dur, içindeki K'nin bacağı halkadan çıkıp Q'nun kuyruğu olur. 64×64. */
export const brandMark = `<defs><mask id="kiq-gap" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64"><rect width="64" height="64" fill="#fff"/><path d="M33 32 57 56" stroke="#000" stroke-width="14" stroke-linecap="round"/></mask></defs>
  <circle class="mark-ring" cx="29.5" cy="29.5" r="24.5" fill="none" stroke-width="6" mask="url(#kiq-gap)"/>
  <path class="mark-tail" d="M27.5 26.5 57.5 56.5" fill="none" stroke-width="6.8" stroke-linecap="round"/>
  <path class="mark-k" d="M20.5 17v25M20.5 33.5 37 17" fill="none" stroke-width="6.8" stroke-linecap="round" stroke-linejoin="round"/>`;

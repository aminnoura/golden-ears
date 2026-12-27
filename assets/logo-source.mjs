// Regenerates the app icons and splash image: `npm i -D sharp && node assets/logo-source.mjs assets`

import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const OUT = process.argv[2];
mkdirSync(OUT, { recursive: true });

const NAVY = '#0B0F1A';
const NAVY2 = '#1B2440';

const defs = `
<defs>
  <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#FFE27A"/>
    <stop offset="0.5" stop-color="#F5B700"/>
    <stop offset="1" stop-color="#D98E00"/>
  </linearGradient>
  <radialGradient id="bg" cx="0.5" cy="0.42" r="0.75">
    <stop offset="0" stop-color="${NAVY2}"/>
    <stop offset="1" stop-color="${NAVY}"/>
  </radialGradient>
  <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#F5B700" stop-opacity="0.28"/>
    <stop offset="1" stop-color="#F5B700" stop-opacity="0"/>
  </radialGradient>
</defs>`;

/**
 * The glyph, drawn in a 1024 box centred on (512,512), spanning roughly
 * x 250..800, y 230..800. `paint` is a fill/stroke colour or gradient ref.
 */
function glyph(paint, { glow = true } = {}) {
  const s = `stroke="${paint}" stroke-linecap="round" stroke-linejoin="round" fill="none"`;
  return `<g transform="translate(-88 0)">
  ${glow ? `<circle cx="480" cy="512" r="330" fill="url(#glow)"/>` : ''}
  <g transform="translate(-40 0)">
    <!-- outer helix of the ear -->
    <path ${s} stroke-width="58"
      d="M 395 735 C 345 690 318 610 318 520 C 318 370 420 268 548 268
         C 676 268 768 362 768 482 C 768 572 722 610 684 646
         C 640 688 650 742 604 784 C 560 824 488 818 452 776"/>
    <!-- inner fold -->
    <path ${s} stroke-width="50"
      d="M 450 520 C 450 438 500 392 556 392 C 616 392 656 436 656 488
         C 656 540 618 556 590 584"/>
    <!-- canal dot -->
    <circle cx="548" cy="520" r="30" fill="${paint}"/>
  </g>
  <!-- incoming high-frequency waves -->
  <g ${s}>
    <path stroke-width="34" d="M 812 430 Q 842 512 812 594"/>
    <path stroke-width="30" d="M 872 380 Q 916 512 872 644" opacity="0.75"/>
    <path stroke-width="26" d="M 932 330 Q 990 512 932 694" opacity="0.5"/>
  </g></g>`;
}

/** Scales the glyph around the centre so it fits a given fraction of the canvas. */
const scaled = (inner, k) =>
  `<g transform="translate(512 512) scale(${k}) translate(-512 -512)">${inner}</g>`;

const svg = (body, bg = true) => `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
${defs}
${bg ? `<rect width="1024" height="1024" fill="url(#bg)"/>` : ''}
${body}
</svg>`;

const render = (s, file, size = 1024) =>
  sharp(Buffer.from(s)).resize(size, size).png().toFile(`${OUT}/${file}`);

await Promise.all([
  // iOS / general icon: full bleed.
  render(svg(scaled(glyph('url(#gold)'), 0.86)), 'icon.png'),
  // Android adaptive: foreground must sit inside the central ~66% safe zone.
  render(svg(scaled(glyph('url(#gold)'), 0.64), false), 'android-icon-foreground.png'),
  render(svg(''), 'android-icon-background.png'),
  render(svg(scaled(glyph('#FFFFFF', { glow: false }), 0.64), false), 'android-icon-monochrome.png'),
  // Splash: glyph only, on transparent; background colour comes from config.
  render(svg(scaled(glyph('url(#gold)'), 0.9), false), 'splash-icon.png'),
  render(svg(scaled(glyph('url(#gold)'), 0.9)), 'favicon.png', 48),
]);
console.log('ok');

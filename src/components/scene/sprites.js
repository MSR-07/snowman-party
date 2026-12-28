'use strict';

/* ───────────────────────── sprites ───────────────────────── */
function sprite(size, paint) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  paint(c.getContext('2d'), size); return c;
}
const ballSprite = sprite(256, (g, s) => {
  const gr = g.createRadialGradient(s * .62, s * .32, s * .04, s * .5, s * .48, s * .52);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(.5, '#f6f9ff'); gr.addColorStop(.8, '#dfe9fc'); gr.addColorStop(1, '#a3b8e8');
  g.fillStyle = gr; g.beginPath(); g.arc(s / 2, s / 2, s / 2 - 2, 0, TAU); g.fill();
  g.strokeStyle = '#8199d6'; g.lineWidth = 3; g.stroke();
});
const BULB_COLORS = ['255,96,92', '255,205,92', '94,226,140', '104,182,255', '255,140,214'];
const glowSprites = BULB_COLORS.map(c => sprite(64, (g, s) => {
  const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  gr.addColorStop(0, `rgba(${c},.85)`); gr.addColorStop(.25, `rgba(${c},.4)`); gr.addColorStop(1, `rgba(${c},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, s, s);
}));

const bulbSprites = BULB_COLORS.map(c => sprite(32, (g, s) => {
  g.fillStyle = `rgb(${c})`; g.beginPath(); g.arc(s / 2, s / 2, s / 2 - 1, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,.65)'; g.beginPath(); g.arc(s / 2, s / 2, s * .2, 0, TAU); g.fill();
}));
const flakeSprite = sprite(24, (g, s) => {
  g.fillStyle = '#fff'; g.beginPath(); g.arc(s / 2, s / 2, s / 2 - 1.5, 0, TAU); g.fill();
});

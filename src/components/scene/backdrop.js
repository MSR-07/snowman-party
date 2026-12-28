'use strict';

/* ───────────────────────── painted backdrop ───────────────────────── */
const canvas = $('c'), ctx = canvas.getContext('2d'), party = ctx;
// sky, fireworks, land and party are stacked canvases: only what moves is redrawn
const fxCanvas = $('fxC'), fx = fxCanvas.getContext('2d');
let bulbs = [], stars = [];
const layer = id => {
  const c = $(id);
  c.width = canvas.width; c.height = canvas.height;
  const g = c.getContext('2d'); g.setTransform(DPR, 0, 0, DPR, 0, 0);
  return g;
};
// repeatable randomness, so the scenery does not reshuffle on resize
function seeded(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

const farHill = x => horizon - H * .055 + Math.sin(x / W * 5 + .6) * H * .028 + Math.sin(x / W * 11) * H * .008;
const midHill = x => horizon - H * .012 + Math.sin(x / W * 4.2 + 3.4) * H * .022;
const nearHill = x => horizon + H * .022 + Math.sin(x / W * 3.1 + 5.4) * H * .014;

function paintScene() {
  const r = seeded(20261);
  const fxH = Math.ceil(horizon + H * .05);
  fxCanvas.width = canvas.width; fxCanvas.height = Math.round(fxH * DPR); fxCanvas.style.height = fxH + 'px';
  let g = layer('skyC');
  let grad = g.createLinearGradient(0, 0, 0, horizon + 20);
  grad.addColorStop(0, '#0b1437'); grad.addColorStop(.5, '#1f2c68'); grad.addColorStop(.85, '#4a4d94'); grad.addColorStop(1, '#7a6cae');
  g.fillStyle = grad; g.fillRect(0, 0, W, H);

  stars = [];
  const area = W * horizon, nStars = clamp(Math.round(area / 3800), 50, 190);
  for (let i = 0; i < nStars; i++) {
    const s = { x: r() * W, y: r() * horizon * .92, r: .5 + r() * 1.1, p: r() * TAU, v: .5 + r() };
    if (i % 4 === 0) { s.r += .5; stars.push(s); continue; }
    g.globalAlpha = .3 + r() * .5; g.fillStyle = '#fff';
    g.beginPath(); g.arc(s.x, s.y, s.r, 0, TAU); g.fill();
  }
  g.globalAlpha = 1;

  // moon
  const narrow = W < 700, mr = narrow ? 19 : clamp(Math.min(W, H) * .065, 22, 50);
  const mx = narrow ? W * .73 : W * .81, my = narrow ? 28 : Math.max(mr + 34, horizon * .3);
  grad = g.createRadialGradient(mx, my, mr * .8, mx, my, mr * 4.5);
  grad.addColorStop(0, 'rgba(255,240,200,.36)'); grad.addColorStop(1, 'rgba(255,240,200,0)');
  g.fillStyle = grad; g.fillRect(mx - mr * 5, my - mr * 5, mr * 10, mr * 10);
  g.fillStyle = '#fff1cd'; g.beginPath(); g.arc(mx, my, mr, 0, TAU); g.fill();
  g.fillStyle = 'rgba(214,186,140,.38)';
  for (const [dx, dy, cr] of [[-.35, -.25, .2], [.3, .12, .26], [-.15, .45, .15], [.2, -.5, .11]]) {
    g.beginPath(); g.arc(mx + dx * mr, my + dy * mr, cr * mr, 0, TAU); g.fill();
  }

  // land
  g = layer('landC');
  const hill = (fn, top, bottom, end) => {
    const gr = g.createLinearGradient(0, horizon - H * .08, 0, end);
    gr.addColorStop(0, top); gr.addColorStop(1, bottom);
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W + 8; x += 8) g.lineTo(x, fn(x));
    g.lineTo(W, H); g.fill();
  };
  hill(farHill, '#7484c2', '#6a7abb', horizon + 40);
  hill(midHill, '#9cb0e0', '#8498cf', horizon + 60);

  bulbs = [];
  const unit = clamp(Math.min(H, W * 1.5), 300, 900);
  const trees = [
    [.60, 0], [.405, .06], [.715, .24], [.285, .3], [.845, .56], [.165, .62], [.045, .9], [.96, 1]
  ].map(([x, d]) => ({
    x: x * W, d, h: lerp(.12, .37, d) * unit,
    y: d < .1 ? midHill(x * W) + 5 : lerp(nearHill(x * W) + 6, Math.max(treeLine, nearHill(x * W) + 8), d)
  }));
  trees.filter(t => t.d < .1).forEach(t => paintTree(g, t, r));
  hill(nearHill, '#d3e0f8', '#8ea6db', H);
  // soft drifts on the near snow
  g.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const x = r() * W, y = lerp(horizon + H * .1, H * .95, r()), w = lerp(60, 200, r());
    g.fillStyle = 'rgba(255,255,255,.13)';
    g.beginPath(); g.ellipse(x, y, w, w * .07, 0, 0, TAU); g.fill();
  }
  trees.filter(t => t.d >= .1).sort((a, b) => a.y - b.y).forEach(t => paintTree(g, t, r));
}

function paintTree(g, t, r) {
  const { x, y, h, d } = t, w = h * .33, tiers = h > 110 ? 4 : 3;
  g.save(); g.translate(x, y);
  g.fillStyle = 'rgba(60,80,150,.28)';
  g.beginPath(); g.ellipse(-w * .25, 1, w * 1.05, h * .035, 0, 0, TAU); g.fill();
  g.fillStyle = '#5b4038'; g.fillRect(-h * .035, -h * .14, h * .07, h * .15);
  const mix = (a, b) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], d))).join(',')})`;
  const green = mix([70, 112, 128], [32, 92, 82]), dark = mix([56, 94, 116], [20, 66, 66]);
  // lowest tier first so upper ones overlap it
  for (let i = tiers - 1; i >= 0; i--) {
    const y0 = -h + (h * .86) * (i / tiers) * .86, y1 = -h + h * .86 * ((i + 1) / tiers) + h * .03;
    const hw = w * ((i + 1.15) / (tiers + .15)), th = y1 - y0;
    const shape = () => {
      g.beginPath(); g.moveTo(0, y0);
      g.quadraticCurveTo(hw * .34, y0 + th * .62, hw, y1);
      const n = 5;
      for (let j = 0; j < n; j++) {
        const xa = hw - (2 * hw) * (j / n), xb = hw - (2 * hw) * ((j + 1) / n);
        g.quadraticCurveTo((xa + xb) / 2, y1 + th * .17, xb, y1 - (j === n - 1 ? 0 : th * .02));
      }
      g.quadraticCurveTo(-hw * .34, y0 + th * .62, 0, y0);
    };
    const gr = g.createLinearGradient(-hw, 0, hw, 0);
    gr.addColorStop(0, dark); gr.addColorStop(.75, green);
    g.fillStyle = gr; shape(); g.fill();
    // snow resting on the branches
    g.save(); shape(); g.clip();
    g.fillStyle = d < .1 ? '#c9d7f4' : '#eef4ff';
    g.beginPath(); g.moveTo(-hw, y0 - 2); g.lineTo(hw, y0 - 2);
    const sy = y0 + th * (i ? .56 : .5);
    g.lineTo(hw, sy);
    for (let j = 0; j < 6; j++) {
      const xa = hw * .66 - hw * 1.32 * (j / 6), xb = hw * .66 - hw * 1.32 * ((j + 1) / 6);
      if (!j) g.lineTo(xa, sy);
      g.quadraticCurveTo((xa + xb) / 2, sy + th * (.1 + r() * .22), xb, sy + (r() - .5) * th * .06);
    }
    g.lineTo(-hw, sy); g.fill();
    for (const side of [-1, 1]) {
      g.beginPath(); g.ellipse(side * hw * .84, y1 - th * .1, hw * .24, th * .1, side * .5, 0, TAU); g.fill();
    }
    g.restore();
    // garland bulbs, drawn live only when the lights are on
    const n = Math.max(2, Math.round(hw / clamp(h * .062, 7, 14)));
    for (let j = 0; j <= n; j++) {
      const u = j / n * 2 - 1;
      bulbs.push({ x: x + u * hw * .8, y: y + y1 - th * .2 + (1 - u * u) * th * .22, r: clamp(h * .017, 1.7, 4.2), c: (j + i * 2 + Math.round(d * 7)) % 5 });
    }
  }
  g.restore();
}

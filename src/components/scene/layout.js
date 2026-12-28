'use strict';

/* ───────────────────────── layout ─────────────────────────
   Every snowman owns a BOX_W × BOX_H cell that contains its hat, arms, jump
   and sign, so neighbours can never touch. */
const BOX_W = 150, BOX_H = 240, FOOT = 22;
const stage = { top: 0, bottom: 0, left: 0, right: 0 };
let horizon = 0, treeLine = 0;

function slotsFor(n) {
  if (!n) return [];
  const aw = stage.right - stage.left, ah = stage.bottom - stage.top;
  let best = null;
  for (let r = 1; r <= Math.min(n, 4); r++) {
    const cols = Math.ceil(n / r);
    if (n > 1 && cols < 2) continue;
    const k = Math.min(aw / (cols * BOX_W), ah / (r * BOX_H), 1.5);
    // on wide screens one long row looks best, so only stack when it really helps
    if (!best || k > best.k * (W > H ? 1.3 : 1.04)) best = { r, cols, k };
  }
  const { r, cols, k } = best;
  const rowH = BOX_H * k, spare = Math.max(0, ah - r * rowH);
  const gap = Math.min(spare / (r + 1), rowH * .2);
  const lift = Math.min(spare * .3, 46);
  const colW = Math.min(aw / cols, BOX_W * k * 1.22);
  const slots = [];
  let rest = n;
  const counts = [];
  for (let i = r; i > 0; i--) { const c = Math.floor(rest / i); counts.push(c); rest -= c; }
  counts.forEach((c, row) => {
    const y = stage.bottom - Math.max(FOOT * k, 26 - 9 * k) - lift - (r - 1 - row) * (rowH + gap);
    const depth = 1 - .05 * (r - 1 - row);
    for (let i = 0; i < c; i++) slots.push({ x: (stage.left + stage.right) / 2 + (i - (c - 1) / 2) * colW, y, k: k * depth, row });
  });
  return slots;
}

function relayout() {
  slotsFor(snowmen.length).forEach((slot, i) => {
    const s = snowmen[i];
    s.home = slot; s.to = slot;
    if (!s.placed) { s.x = slot.x; s.y = slot.y; s.k = slot.k; s.placed = true; }
  });
  $('count').textContent = snowmen.length;
  placeHeadline();
}
// the New Year message sits in the sky, above the snowmen's heads whenever there is room
function placeHeadline() {
  const heads = snowmen.length ? Math.min(...snowmen.map(s => s.home.y - 218 * s.home.k)) : horizon;
  const room = Math.max(heads, stage.top + H * .16) - stage.top;
  const size = clamp(Math.min(W * .118, room / 2.5), 34, 124);
  $('headline').style.fontSize = `${size}px`;
  $('headline').style.top = `${stage.top + Math.max(0, (room - size * 2.4) / 2)}px`;
}

let maxDPR = 2;
function resize(keepPlaces) {
  W = window.innerWidth; H = window.innerHeight;
  DPR = Math.min(window.devicePixelRatio || 1, maxDPR);
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
  const top = $('countdown').getBoundingClientRect(), dock = $('dock').getBoundingClientRect();
  stage.top = top.bottom + 4; stage.bottom = dock.top - 6;
  stage.left = 6; stage.right = W - 6;
  $('toast').style.bottom = `${H - dock.top + 12}px`;
  let firstFeet = Infinity;
  for (let n = 1; n <= MAX; n++) firstFeet = Math.min(firstFeet, slotsFor(n)[0].y);
  horizon = clamp(firstFeet - 54, H * .2, H * .52);
  treeLine = Math.min(firstFeet - 10, horizon + H * .12);
  paintScene();
  if (keepPlaces === true) { if (craft) layoutCraft(); return; }
  endShake();
  snowmen.forEach(s => { s.placed = false; s.vx = s.vy = s.vk = 0; });
  relayout();
  seedSnow();
  if (craft) layoutCraft(true);
}

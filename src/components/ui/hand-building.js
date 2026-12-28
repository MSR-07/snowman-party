'use strict';

/* ───────────────────────── building by hand ─────────────────────────
   roll → stack (drag) → hop, three times, then name. The others watch from the hill. */
let craft = null;
const BALL_R = [40, 29.5, 25], BALL_Y = [-36, -92, -134];

function startCraft() {
  if (craft) return;
  if (snowmen.length >= MAX) { say('The party is full with 8 snowmen. Click one to remove it and make room.'); return; }
  endShake(); hush(); hushVoices(); toggleMenu(false);
  if (document.activeElement) document.activeElement.blur();
  craft = { phase: 'roll', i: 0, ball: null, placed: 0, trail: [], cheer: 0, aim: null, hand: null, down: false, held: false,
    size: Math.round(rand(.88, 1) * 100) / 100, touch: coarse.matches, s: null, t: 0 };
  $('dock').classList.add('crafting'); $('craft').hidden = false; $('craft').classList.remove('naming');
  $('craftForm').hidden = true; $('craftHint').hidden = false; $('hits').hidden = true;
  layoutCraft(); newBall();
  $('craftCancel').focus({ preventScroll: true });
}
function endCraft() {
  if (!craft) return;
  if (craft.s && craft.s.draft) craft.s.btn.remove();
  craft = null;
  $('dock').classList.remove('crafting'); $('craft').hidden = true; $('hits').hidden = false;
  $('app').classList.remove('rolling', 'holding');
  snowmen.forEach(s => { s.to = s.home; s.faceTo = Math.sign(s.faceTo) || 1; });
}

// the building spot in front, and a row for the audience along the hill
function layoutCraft(snap) {
  const ay = horizon + H * .05, old = craft.spot;
  let k = clamp(Math.min((stage.bottom - stage.top - 34) / 215, W / 290), .5, 1.4);
  // on small phones, build a little smaller so the audience fits in one row behind
  if (W < H) k = Math.min(k, Math.max(.64, (stage.bottom - 28 - ay - 28) / 200));
  const spot = craft.spot = { x: W / 2, y: stage.bottom - Math.max(FOOT * k, 26 - 9 * k) - 4, k, row: 0 };
  craft.top = Math.min(ay + 34, spot.y - 34); craft.bottom = stage.bottom - 4;
  const n = snowmen.length, gap = spot.y - 200 * k < ay + 26 ? 170 * k : 0;
  const perSide = gap ? Math.ceil(n / 2) : n, room = gap ? (W - 12 - gap) / 2 : W - 12;
  const ak = Math.min(room / (perSide * BOX_W), (ay - stage.top) / 205, .6), cell = Math.min(room / perSide, BOX_W * ak * 1.3);
  snowmen.forEach((s, i) => {
    let x;
    if (!gap) x = W / 2 + (i - (n - 1) / 2) * cell;
    else x = i < perSide ? W / 2 - gap / 2 - (perSide - i - .5) * cell : W / 2 + gap / 2 + (i - perSide + .5) * cell;
    s.to = { x, y: ay, k: ak };
    if (snap) { s.x = x; s.y = ay; s.k = ak; }
  });
  const b = craft.ball;
  if (b && old) {
    b.R = BALL_R[craft.i] * k * craft.size; b.r = b.R * lerp(.3, 1, b.grown);
    b.x = clamp(b.x + spot.x - old.x, b.R, W - b.R); b.y = clamp(b.y + spot.y - old.y, craft.top - b.r, craft.bottom - b.r * .9);
  }
  if (craft.s) { craft.s.home = craft.s.to = spot; if (snap) { craft.s.x = spot.x; craft.s.y = spot.y; craft.s.k = k; } }
}
const slotOf = i => ({ x: craft.spot.x, y: craft.spot.y + BALL_Y[i] * craft.spot.k * craft.size });

function newBall() {
  const { spot, i } = craft, R = BALL_R[i] * spot.k * craft.size, side = i % 2 ? 1 : -1;
  const x = clamp(spot.x + side * Math.min(W * .3, 290), R + 6, W - R - 6);
  craft.ball = { x, y: spot.y - R * .27, R, r: R * .3, grown: 0, rot: 0, vy: 0, t: 0 };
  craft.phase = 'roll'; craft.trail = []; craft.aim = null; craft.held = false;
  craftHint();
}
function craftHint(text) {
  const n = craft.i + 1;
  $('craftHint').textContent = text || (craft.phase === 'roll'
    ? `Ball ${n} of 3: ${craft.touch ? 'drag your finger' : 'move your mouse'} over the snow to roll it bigger`
    : ['Nice and round! Drag it onto the dotted circle', 'Now drag it on top of the first ball', 'Last one! Drag the head on top'][craft.i]);
}

function stepCraft(dt) {
  const c = craft;
  if (!c) return;
  c.cheer = Math.max(0, c.cheer - dt); c.t += dt;
  const b = c.ball;
  $('app').classList.toggle('rolling', c.phase === 'roll' || c.phase === 'stack');
  $('app').classList.toggle('holding', c.held);
  for (const s of snowmen) if (Math.abs((b ? b.x : c.spot.x) - s.x) > 20) s.faceTo = Math.sign((b ? b.x : c.spot.x) - s.x);
  if (c.s) { stepSnowman(c.s, dt); return; }
  if (!b) return;
  b.t += dt;
  if (c.phase === 'roll') {
    if (!c.aim) return;
    const tx = clamp(c.aim.x, b.r, W - b.r), ty = clamp(c.aim.y, c.top - b.r * .9, c.bottom - b.r * .9);
    const e = 1 - Math.exp(-dt * 9), dx = (tx - b.x) * e, dy = (ty - b.y) * e, dist = Math.hypot(dx, dy);
    if (dist < .05) return;
    b.x += dx; b.y += dy;
    b.grown = Math.min(1, b.grown + dist / (clamp(W * 1.2, 520, 1500) * [1, .8, .7][c.i]));
    b.r = b.R * lerp(.3, 1, b.grown);
    b.rot += (Math.abs(dx) > Math.abs(dy) * .3 ? Math.sign(dx) : Math.sign(dy)) * dist / b.r;
    const last = c.trail[c.trail.length - 1];
    if (!last || Math.hypot(last.x - b.x, last.y - b.y - b.r * .8) > 7) { c.trail.push({ x: b.x, y: b.y + b.r * .8, r: b.r, t: c.t }); if (c.trail.length > 150) c.trail.shift(); }
    if (Math.random() < dist * .03) puff(b.x, b.y + b.r * .8, .7, 1);
    if (b.grown >= 1) {
      c.phase = 'stack'; b.vy = 0; b.t = 0; twinkle(b.x, b.y, b.r); craftHint();
      if (c.down) { c.held = c.dragged = true; c.off = { x: b.x - c.aim.x, y: b.y - c.aim.y }; c.hand = c.aim; }
    }
  } else if (c.phase === 'stack') {
    if (c.held) {
      const e = 1 - Math.exp(-dt * 28);
      b.x += (clamp(c.hand.x + c.off.x, b.r, W - b.r) - b.x) * e;
      b.y += (clamp(c.hand.y + c.off.y, b.r, c.bottom - b.r * .9) - b.y) * e;
      b.vy = 0;
    } else {
      // let go in the air: it drops back to the snow
      const land = Math.max(b.y, (b.y + b.r * .9 < c.top ? c.spot.y : 0) - b.r * .9);
      b.floor = b.floor === undefined ? land : b.floor;
      if (b.y < b.floor) {
        b.vy += 2600 * dt; b.y = reduced ? b.floor : Math.min(b.floor, b.y + b.vy * dt);
        if (b.y >= b.floor) { b.vy = 0; puff(b.x, b.y + b.r * .9, 1, 9); }
      }
    }
  } else if (c.phase === 'hop') {
    const q = reduced ? 1 : Math.min(1, b.t / .32), to = slotOf(c.i), z = easeInOut(q);
    b.x = lerp(b.from.x, to.x, z); b.y = lerp(b.from.y, to.y, z) - Math.sin(q * Math.PI) * 22;
    if (q >= 1) {
      puff(to.x, to.y + b.r * .8, c.spot.k, 10); c.placed++; c.cheer = 1.1;
      if (!reduced) snowmen.forEach(s => { s.act = { type: 'cheer', t0: T, dur: 1.2 }; });
      if (c.placed < 3) { c.i++; newBall(); } else meetSnowman();
    }
  }
}
function twinkle(x, y, r) {
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * TAU, q = reduced ? r * 1.25 : r;
    emit({ kind: 'star', x: x + Math.cos(a) * q, y: y + Math.sin(a) * q, vx: reduced ? 0 : Math.cos(a) * 60, vy: reduced ? 0 : Math.sin(a) * 60, drag: 2, r: rand(4, 7), color: pick(['#ffd166', '#fff6dc']), life: .9 });
  }
}
const nearSlot = () => {
  const b = craft.ball, to = slotOf(craft.i), k = craft.spot.k;
  return Math.hypot(b.x - to.x, b.y - to.y) < 78 * k || (craft.i > 0 && Math.abs(b.x - to.x) < 56 * k && b.y < craft.spot.y - 30 * k);
};
function dropBall() {
  const c = craft, b = c.ball;
  c.held = false;
  // the drawn ball trails the hand slightly, so judge by where the hand really is
  b.x = clamp(c.hand.x + c.off.x, b.r, W - b.r); b.y = clamp(c.hand.y + c.off.y, b.r, c.bottom - b.r * .9);
  if (nearSlot()) { c.phase = 'hop'; b.t = 0; b.from = { x: b.x, y: b.y }; }
  else { b.floor = undefined; craftHint(c.i ? 'Almost! Let it go on top of the snowman' : 'Almost! Let it go on the dotted circle'); }
}

// three balls stacked: the face pops on and the snowman asks for a name
function meetSnowman() {
  const c = craft, s = makeSnowman('', { size: c.size });
  c.phase = 'name'; c.ball = null;
  Object.assign(s, { draft: true, build: 2.56, puffs: 3, placed: true, x: c.spot.x, y: c.spot.y, k: c.spot.k, home: c.spot, to: c.spot, face: 1, faceTo: 1 });
  s.btn.hidden = true;
  s.bubble = { text: 'What’s my name?', t0: T + .9, dur: Infinity };
  c.s = s;
  $('craft').classList.add('naming'); $('craftHint').hidden = true; $('craftForm').hidden = false;
  $('craftName').value = ''; showLook('craftLook', 'classic');
  if (!coarse.matches) $('craftName').focus();
}
function previewName() {
  const s = craft && craft.s; if (!s) return;
  hush();
  s.name = cleanName($('craftName').value);
  if (s.lookAuto) showLook('craftLook', lookFor(s.name));
  setLook(s, chosenLook('craftLook'));
  s.bubble.text = s.name ? `Hi, I'm ${s.name}!` : 'What’s my name?';
}
$('craftName').addEventListener('input', previewName);
document.querySelectorAll('input[name="craftLook"]').forEach(r => r.addEventListener('change', () => { if (craft && craft.s) { craft.s.lookAuto = false; previewName(); } }));
$('craftForm').addEventListener('submit', e => {
  e.preventDefault();
  const s = craft && craft.s; if (!s) return;
  previewName();
  const problem = nameProblem(s.name);
  if (problem) { say(problem); $('craftName').focus(); return; }
  s.draft = false; s.build = Infinity; s.btn.hidden = false; labelHit(s);
  $('craftName').blur();
  snowmen.push(s);
  endCraft(); relayout(); save(); hush(); greet(s); introduce([s]);
});
$('roll').addEventListener('click', startCraft);
$('craftCancel').addEventListener('click', () => { endCraft(); $('roll').focus({ preventScroll: true }); });

const onUi = e => e.target.closest && e.target.closest('#dock, #settings, dialog');
window.addEventListener('pointermove', e => {
  if (!craft || !craft.ball || !e.isPrimary) return;
  const p = { x: e.clientX, y: e.clientY };
  if (craft.phase === 'roll' && (e.pointerType === 'mouse' || craft.down)) craft.aim = p;
  if (craft.held) { craft.hand = p; if (Math.hypot(p.x - craft.from.x, p.y - craft.from.y) > 6) craft.dragged = true; }
});
window.addEventListener('pointerdown', e => {
  if (!craft || !craft.ball || !e.isPrimary || e.button || onUi(e)) return;
  const p = { x: e.clientX, y: e.clientY }, b = craft.ball;
  craft.touch = e.pointerType !== 'mouse'; craft.down = true; craft.from = p;
  if (craft.phase === 'roll') { craft.aim = p; craftHint(); }
  else if (craft.phase === 'stack') {
    if (craft.held) { craft.hand = p; dropBall(); }            // second click of click, move, click
    else if (Math.hypot(p.x - b.x, p.y - b.y) < b.r + 16) {
      craft.held = true; craft.dragged = false; b.floor = undefined; craft.hand = p; craft.off = { x: b.x - p.x, y: b.y - p.y }; craftHint();
    }
  }
});
document.addEventListener('touchmove', e => { if (craft && craft.ball && !onUi(e)) e.preventDefault(); }, { passive: false });
const letGo = e => {
  if (!craft || !e.isPrimary) return;
  craft.down = false;
  if (craft.held && craft.dragged) dropBall();
};
window.addEventListener('pointerup', letGo);
window.addEventListener('pointercancel', letGo);
document.addEventListener('keydown', e => {
  if (!craft) return;
  if (e.key === 'Escape') { endCraft(); $('roll').focus({ preventScroll: true }); return; }
  const b = craft.ball, step = { ArrowLeft: [-90, 0], ArrowRight: [90, 0], ArrowUp: [0, -45], ArrowDown: [0, 45] }[e.key];
  if (!b || !step) return;
  e.preventDefault();
  if (craft.phase === 'roll') craft.aim = { x: clamp(b.x + step[0], b.r, W - b.r), y: b.y + step[1] };
  else if (craft.phase === 'stack' && !craft.held) { craft.phase = 'hop'; b.t = 0; b.from = { x: b.x, y: b.y }; }
});

function ballShadow(x, y, r) { ctx.fillStyle = 'rgba(52,72,146,.3)'; ctx.beginPath(); ctx.ellipse(x - r * .12, y, r * 1.05, r * .2, 0, 0, TAU); ctx.fill(); }
function drawCraftGround() {
  const c = craft;
  if (!c.trail.length) return;
  // the track the ball leaves in the snow: one smooth ribbon that slowly fills in again
  ctx.fillStyle = 'rgba(116,141,208,.34)'; ctx.beginPath();
  let a = null;
  for (const p of c.trail) {
    const w = p.r * .45 * (1 - clamp((c.t - p.t) / 7, 0, 1));
    if (w < .3) { a = null; continue; }
    ctx.moveTo(p.x + w, p.y); ctx.arc(p.x, p.y, w, 0, TAU);
    if (a) {
      const d = Math.hypot(p.x - a.x, p.y - a.y) || 1, nx = (p.y - a.y) / d, ny = -(p.x - a.x) / d;
      ctx.moveTo(a.x + nx * a.w, a.y + ny * a.w); ctx.lineTo(p.x + nx * w, p.y + ny * w);
      ctx.lineTo(p.x - nx * w, p.y - ny * w); ctx.lineTo(a.x - nx * a.w, a.y - ny * a.w); ctx.closePath();
    }
    a = { x: p.x, y: p.y, w };
  }
  ctx.fill();
}
function drawCraft() {
  const c = craft, b = c.ball;
  if (c.s) { drawSnowman(c.s); return; }
  const u = c.spot.k * c.size;
  const behind = b && c.phase === 'roll' && b.y + b.r * .9 < c.spot.y - 4;
  const paint = () => {
    const g = b.y + b.r * .9, ground = c.phase === 'roll' ? g : Math.max(g, b.floor || 0, g < c.top || c.phase === 'hop' ? c.spot.y : 0);
    ballShadow(b.x, ground, b.r * clamp(1 - (ground - g) / 700, .5, 1));
    if (c.phase === 'roll') dashed(b.x, b.y, b.R + 3, .55);
    paintBall(b.x, b.y, b.r * Math.min(1, .4 + b.t * 4 + (c.phase === 'roll' ? 0 : 1)), b.rot, 1);
  };
  if (behind) paint();
  if (c.placed) ballShadow(c.spot.x, c.spot.y, BALL_R[0] * u);
  for (let i = 0; i < c.placed; i++) { const p = slotOf(i); paintBall(p.x, p.y, BALL_R[i] * u, 0, 0); }
  if (c.phase !== 'hop') {
    const to = slotOf(c.i), ready = c.phase === 'stack';
    const near = c.held && nearSlot();
    dashed(to.x, to.y, BALL_R[c.i] * u, ready ? (near ? 1 : reduced ? .85 : .7 + .2 * Math.sin(T * 3)) : .4, near ? '#ffd166' : ready ? '#fff6dc' : '#6c83c6', near);
  }
  if (!behind) paint();
}
function dashed(x, y, r, a, color = '#6c83c6', fill) {
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.setLineDash([2, 9]); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  if (fill) { ctx.globalAlpha = .25; ctx.fillStyle = color; ctx.fill(); ctx.globalAlpha = a; }
  ctx.stroke(); ctx.restore();
}

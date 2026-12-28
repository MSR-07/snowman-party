'use strict';

/* ───────────────────────── drawing a snowman ─────────────────────────
   Units: feet at (0,0), up is negative; about 197 tall with a hat. */
const COAL = '#26294a';
function drawSnowman(s) {
  const t = s.build, u = s.k * s.size;
  let sx = 1, sy = 1, alpha = s.alpha;
  if (s.leave >= 0) { const m = easeInOut(clamp(s.leave / .8, 0, 1)); sy = 1 - m * .92; sx = 1 + m * .35; alpha = 1 - prog(s.leave, .5, .3); }

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(s.x, s.y);

  // shadow stays on the ground
  const grown = t === Infinity ? 1 : easeOut(prog(t, 0, .9));
  ctx.fillStyle = 'rgba(52,72,146,.32)';
  ctx.beginPath(); ctx.ellipse(-6 * u, 1, 46 * u * grown * (1 - s.jump * .008) * sx, 8 * u * grown, 0, 0, TAU); ctx.fill();

  ctx.save();
  ctx.scale(u * sx, u * sy);
  ctx.translate(0, -s.jump);
  ctx.rotate(s.lean);
  ctx.scale(2 - s.stretch, s.stretch);

  // arms first, tucked behind the body
  const arms = pop(t, 3.6);
  if (arms > 0) { drawArm(-20, -98, s.lh, arms, -1); drawArm(20, -98, s.rh, arms, 1); }

  drawRolled(s, t, 0, 40, -36, -1);
  drawRolled(s, t, 1, 29.5, -92, 1);

  const coat = pop(t, 3.1);
  if (coat > 0) {
    ctx.fillStyle = COAL;
    for (const by of [-90, -78, -52]) { ctx.beginPath(); ctx.arc(2 * s.face, by, 2.7 * Math.min(coat, 1.15), 0, TAU); ctx.fill(); }
    drawScarfTail(s, coat);
  }
  const hat = pop(t, 3.35), fresh = reduced ? 1 : .55 + .45 * backOut(clamp((T - s.lookAt) / .4, 0, 1));
  if (hat > 0 && s.look === 'woman') drawLongHair(s, hat * fresh);
  drawRolled(s, t, 2, 25, -134, -1);
  if (hat > 0 && s.look !== 'classic') drawFringe(s, hat);
  drawFace(s, t);
  if (hat > 0 && s.look !== 'classic') drawLookFace(s, Math.min(1, hat) * fresh);
  if (coat > 0) drawScarf(s, coat);
  if (hat > 0) {
    const p = s.party, swap = Math.abs(1 - 2 * p);
    ctx.save(); ctx.translate(0, -152); ctx.rotate(-.07 * s.face);
    const z = hat * fresh * (p > 0 && p < 1 ? .15 + .85 * swap : 1); ctx.scale(z, z);
    (p > .5 ? partyHat : hats[(s.look === 'woman' && WOMAN_HAT[s.hat]) || s.hat])(s);
    ctx.restore();
    if (s.look === 'woman') drawBow(s, hat * fresh);
  }
  ctx.restore();

  const board = pop(t, 3.9);
  if (board > 0 && s.name) drawSign(s, board, sy);
  ctx.restore();
}

// a ball of snow; while building it rolls in, grows, and hops into place
function drawRolled(s, t, i, r, cy, side) {
  let x = 0, y = cy, rr = r, rot = 0, specks = 0;
  if (t !== Infinity) {
    const start = [0, .85, 1.8][i];
    if (t < start) return;
    if (i === 0) {
      const p = easeOut(prog(t, start, .95));
      rr = r * lerp(.25, 1, p); x = side * lerp(92, 0, p); y = -rr * .9; rot = x / rr; specks = 1 - prog(t, start + .8, .3);
    } else {
      const d = i === 1 ? 1.1 : .75, p = prog(t, start, d), roll = easeOut(clamp(p / .55, 0, 1)), hop = prog(p, .5, .5);
      rr = r * lerp(.3, 1, roll);
      const gx = side * lerp(92, 60, roll);
      x = lerp(gx, 0, easeInOut(hop)); y = lerp(-rr * .9, cy, easeInOut(hop)) - Math.sin(hop * Math.PI) * 34;
      rot = x / rr; specks = 1 - prog(t, start + d, .25);
    }
  }
  paintBall(x, y, rr, rot, specks);
}
function paintBall(x, y, rr, rot, specks) {
  ctx.drawImage(ballSprite, x - rr, y - rr, rr * 2, rr * 2);
  if (specks > 0) {
    const base = ctx.globalAlpha;
    ctx.globalAlpha = base * specks * .7; ctx.fillStyle = '#9fb5e2';
    for (let j = 0; j < 6; j++) {
      const a = rot + j * 2.1, q = rr * (.35 + .4 * ((j * .37) % 1));
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * q, y + Math.sin(a) * q, rr * .07, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = base;
  }
}

function drawArm(x, y, hand, z, side) {
  const hx = lerp(x, hand[0], z), hy = lerp(y, hand[1], z);
  const mx = (x + hx) / 2 + side * 3, my = (y + hy) / 2 + 9;
  ctx.strokeStyle = '#6b4a3a'; ctx.lineCap = 'round';
  ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(mx, my, hx, hy); ctx.stroke();
  const a = Math.atan2(hy - my, hx - mx);
  ctx.lineWidth = 2.4; ctx.beginPath();
  for (const off of [-.75, 0, .75]) { ctx.moveTo(hx, hy); ctx.lineTo(hx + Math.cos(a + off) * 8 * z, hy + Math.sin(a + off) * 8 * z); }
  ctx.stroke();
}

function drawFace(s, t) {
  const f = s.face, cx = f * 4, cy = -134, eye = pop(t, 2.6), nose = pop(t, 2.85), base = ctx.globalAlpha;
  if (eye > 0) {
    // rosy cheeks
    ctx.globalAlpha = base * Math.min(1, eye) * (.32 + .34 * s.smile); ctx.fillStyle = '#ff9aa8';
    for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + d * 13, cy + 5.5, 4.6, 3.2, 0, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = base;
    for (const d of [-1, 1]) {
      ctx.save(); ctx.translate(cx + d * 8.5, cy - 4); ctx.scale(eye, eye * Math.max(.1, 1 - s.blink));
      ctx.fillStyle = COAL; ctx.beginPath(); ctx.ellipse(0, 0, 3.3, 3.9, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(1.1, -1.4, 1.15, 0, TAU); ctx.fill();
      ctx.restore();
    }
    // mouth: a small curve that opens into a grin
    const m = s.smile, w = lerp(5.5, 9, m), my = cy + 9.5 - m;
    if (m > .15) {
      ctx.fillStyle = '#8c2f3f'; ctx.beginPath(); ctx.moveTo(cx - w, my);
      ctx.quadraticCurveTo(cx, my + 2, cx + w, my);
      ctx.quadraticCurveTo(cx, my + 17 * m, cx - w, my); ctx.fill();
    }
    ctx.strokeStyle = COAL; ctx.lineWidth = 1.9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - w, my); ctx.quadraticCurveTo(cx, my + lerp(4, 2, m), cx + w, my); ctx.stroke();
  }
  if (nose > 0) {
    ctx.save(); ctx.translate(cx + f, cy + 2); ctx.scale(nose, nose);
    const tip = f * 21;
    const gr = ctx.createLinearGradient(0, -4, 0, 5); gr.addColorStop(0, '#ffa04f'); gr.addColorStop(1, '#ec6a23');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(0, -4.2);
    ctx.quadraticCurveTo(tip * .5, -3, tip, 3); ctx.quadraticCurveTo(tip * .45, 5.5, 0, 4.4);
    ctx.quadraticCurveTo(-f * 4, 0, 0, -4.2); ctx.fill();
    ctx.restore();
  }
}

// long hair falls behind the head, over the shoulders
function drawLongHair(s, z) {
  const sw = s.lean * 40;
  ctx.save(); ctx.translate(0, -140); ctx.scale(lerp(.7, 1, z), z);
  ctx.fillStyle = s.hair;
  ctx.beginPath(); ctx.moveTo(0, -19);
  ctx.bezierCurveTo(27, -21, 31, 0, 30, 14);
  ctx.bezierCurveTo(29, 28, 38 - sw, 34, 35 - sw, 47); ctx.quadraticCurveTo(24 - sw, 50, 14, 38);
  ctx.lineTo(-14, 38); ctx.quadraticCurveTo(-24 - sw, 50, -35 - sw, 47);
  ctx.bezierCurveTo(-38 - sw, 34, -29, 28, -30, 14);
  ctx.bezierCurveTo(-31, 0, -27, -21, 0, -19); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(27, 8); ctx.quadraticCurveTo(26, 26, 30 - sw, 40); ctx.moveTo(-27, 8); ctx.quadraticCurveTo(-26, 26, -30 - sw, 40); ctx.stroke();
  ctx.restore();
}
// hair at the front: a parted fringe for women, short sides for men
function drawFringe(s, z) {
  ctx.save(); ctx.globalAlpha *= Math.min(1, z);
  ctx.beginPath(); ctx.arc(0, -134, 25.2, 0, TAU); ctx.clip();
  ctx.fillStyle = s.hair;
  const f = s.face * 4;
  if (s.look === 'woman') {
    ctx.beginPath(); ctx.moveTo(-28, -162); ctx.lineTo(28, -162); ctx.lineTo(28, -128);
    ctx.quadraticCurveTo(18 + f, -146, 3 + f, -150); ctx.quadraticCurveTo(-14 + f, -146, -28, -128); ctx.fill();
  } else {
    for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(d * 28, -160); ctx.lineTo(d * 15 + f * .5, -152); ctx.quadraticCurveTo(d * 21 + f * .5, -145, d * 21.5 + f * .3, -133); ctx.lineTo(d * 28, -133); ctx.fill(); }
  }
  ctx.restore();
}
function drawLookFace(s, z) {
  const cx = s.face * 4, cy = -134;
  ctx.save(); ctx.lineCap = 'round';
  if (s.look === 'man') {
    ctx.strokeStyle = s.hair; ctx.lineWidth = 2.8; ctx.beginPath();
    for (const d of [-1, 1]) { ctx.moveTo(cx + d * 4.8, cy - 10.4 - s.smile); ctx.quadraticCurveTo(cx + d * 9, cy - 12.8 - s.smile, cx + d * 13, cy - 9.6 - s.smile); }
    ctx.stroke();
    // a proud moustache between nose and mouth
    ctx.translate(cx, cy + 7.2); ctx.scale(z, z); ctx.fillStyle = s.hair;
    ctx.beginPath(); ctx.moveTo(0, -1.6);
    ctx.bezierCurveTo(5, -4.4, 10, -1.5, 15.5, -4); ctx.bezierCurveTo(14.5, 3.4, 5, 5.2, 0, 1.6);
    ctx.bezierCurveTo(-5, 5.2, -14.5, 3.4, -15.5, -4); ctx.bezierCurveTo(-10, -1.5, -5, -4.4, 0, -1.6); ctx.fill();
  } else {
    // lashes, lips and earrings
    ctx.strokeStyle = COAL; ctx.lineWidth = 1.5; ctx.beginPath();
    for (const d of [-1, 1]) for (const [a, l] of [[-.25, 4], [-.75, 4.2], [-1.2, 3.4]]) {
      const c = Math.cos(a) * d, n = Math.sin(a), x = cx + d * 8.5, y = cy - 4 + s.blink * 2;
      ctx.moveTo(x + c * 3.1, y + n * 3.6 * (1 - s.blink)); ctx.lineTo(x + c * (3.1 + l), y + n * (3.6 + l) * (1 - s.blink * .7));
    }
    ctx.stroke();
    if (s.smile < .4) {
      ctx.globalAlpha *= 1 - s.smile / .4; ctx.fillStyle = '#dd4b68';
      ctx.beginPath(); ctx.moveTo(cx - 5.2, cy + 10.4); ctx.quadraticCurveTo(cx - 2, cy + 8.4, cx, cy + 9.8); ctx.quadraticCurveTo(cx + 2, cy + 8.4, cx + 5.2, cy + 10.4);
      ctx.quadraticCurveTo(cx, cy + 16.4, cx - 5.2, cy + 10.4); ctx.fill();
    }
  }
  ctx.restore();
}
function drawBow(s, z) {
  const d = -Math.sign(s.face || 1);
  ctx.save(); ctx.translate(d * 20, -151); ctx.rotate(d * .35); ctx.scale(z, z);
  ctx.fillStyle = '#ff6f9f';
  for (const q of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(q * 6, -10, q * 13, -7); ctx.quadraticCurveTo(q * 15, 0, q * 13, 7); ctx.quadraticCurveTo(q * 6, 9, 0, 0); ctx.fill(); }
  dot(0, 0, 3.8, '#e34f84');
  ctx.restore();
}

function drawScarf(s, z) {
  ctx.save(); ctx.translate(0, -112); ctx.scale(z, z);
  ctx.fillStyle = s.scarf;
  ctx.beginPath(); ctx.moveTo(-23, -5); ctx.quadraticCurveTo(0, 5, 23, -5);
  ctx.quadraticCurveTo(28, 0, 24, 5); ctx.quadraticCurveTo(0, 15, -24, 5); ctx.quadraticCurveTo(-28, 0, -23, -5); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2.6; ctx.lineCap = 'butt';
  ctx.beginPath();
  for (const x of [-16, -6, 5, 16]) { const y = 5 - (x / 23) ** 2 * 5; ctx.moveTo(x - 1, y - 5); ctx.lineTo(x + 1, y + 4.6); }
  ctx.stroke();
  ctx.restore();
}
function drawScarfTail(s, z) {
  ctx.save(); ctx.translate(-13 * Math.sign(s.face || 1), -108); ctx.rotate(s.lean * 1.6 + .1 * Math.sign(s.face || 1)); ctx.scale(z, z);
  ctx.fillStyle = s.scarf; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-6, 0, 12, 31, 3) : ctx.rect(-6, 0, 12, 31); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(-6, 0, 12, 7);
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(-6, 20, 12, 3); ctx.fillRect(-6, 25, 12, 2);
  ctx.strokeStyle = s.scarf; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath();
  for (const x of [-4.5, -1.5, 1.5, 4.5]) { ctx.moveTo(x, 30); ctx.lineTo(x, 35); }
  ctx.stroke(); ctx.restore();
}

function rr(x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
const dot = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
const WOMAN_HAT = { top: 'cloche', bowler: 'cloche', bucket: 'beanie' };
const hats = {
  cloche(s) {
    ctx.fillStyle = s.scarf; ctx.beginPath(); ctx.moveTo(-21, 0); ctx.bezierCurveTo(-23, -32, 23, -32, 21, 0); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.moveTo(-21, -7); ctx.quadraticCurveTo(0, -2, 21, -7); ctx.lineTo(21, -1); ctx.quadraticCurveTo(0, 4, -21, -1); ctx.fill();
    ctx.fillStyle = s.scarf; ctx.beginPath(); ctx.moveTo(-21, -2); ctx.quadraticCurveTo(0, 3, 21, -2); ctx.quadraticCurveTo(32, 3, 31, 7); ctx.quadraticCurveTo(0, 8, -31, 7); ctx.quadraticCurveTo(-32, 3, -21, -2); ctx.fill();
  },
  top(s) {
    ctx.fillStyle = '#2b2d55'; ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(-17, -29); ctx.quadraticCurveTo(0, -33, 17, -29); ctx.lineTo(15, 0); ctx.fill();
    ctx.fillStyle = s.scarf; ctx.fillRect(-15.6, -9, 31.2, 7);
    ctx.fillStyle = '#23254a'; ctx.beginPath(); ctx.ellipse(0, 0, 26, 5.5, 0, 0, TAU); ctx.fill();
  },
  beanie(s) {
    ctx.fillStyle = s.hatColor; ctx.beginPath(); ctx.moveTo(-22, 2); ctx.bezierCurveTo(-23, -30, 23, -30, 22, 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 2; ctx.beginPath();
    for (const x of [-11, 0, 11]) { ctx.moveTo(x, 0); ctx.quadraticCurveTo(x * .9, -14, x * .4, -21); } ctx.stroke();
    ctx.fillStyle = '#f3e6cf'; rr(-24, -4, 48, 10, 5); ctx.fill();
    dot(0, -26, 7.5, '#f3e6cf'); dot(1.8, -28, 4, '#fffaf0');
  },
  santa() {
    ctx.fillStyle = '#d8393a'; ctx.beginPath(); ctx.moveTo(-21, 1); ctx.quadraticCurveTo(-14, -34, 8, -33);
    ctx.quadraticCurveTo(26, -30, 28, -9); ctx.quadraticCurveTo(20, -19, 14, -17); ctx.quadraticCurveTo(19, -8, 21, 1); ctx.fill();
    ctx.fillStyle = '#fbf7ee'; rr(-24, -4, 48, 10, 5); ctx.fill();
    dot(28, -6, 6, '#fbf7ee');
  },
  bucket() {
    const g = ctx.createLinearGradient(-20, 0, 20, 0); g.addColorStop(0, '#6d86a6'); g.addColorStop(.65, '#c4d4e6'); g.addColorStop(1, '#8ea5c1');
    ctx.strokeStyle = '#5b7190'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-20, -4); ctx.quadraticCurveTo(-2, 16, 20, -4); ctx.stroke();
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-22, 1); ctx.lineTo(-15, -28); ctx.quadraticCurveTo(0, -31, 15, -28); ctx.lineTo(22, 1); ctx.quadraticCurveTo(0, 6, -22, 1); ctx.fill();
    ctx.fillStyle = 'rgba(60,80,110,.35)'; ctx.beginPath(); ctx.moveTo(-20.5, -5); ctx.quadraticCurveTo(0, 0, 20.5, -5); ctx.lineTo(21, -2.5); ctx.quadraticCurveTo(0, 2.5, -21, -2.5); ctx.fill();
  },
  bowler(s) {
    ctx.fillStyle = s.hatColor; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.bezierCurveTo(-19, -31, 19, -31, 18, 0); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.fillRect(-18, -7, 36, 5);
    ctx.fillStyle = s.hatColor; ctx.beginPath(); ctx.moveTo(-28, -4); ctx.quadraticCurveTo(0, 9, 28, -4); ctx.quadraticCurveTo(25, 6, 0, 6); ctx.quadraticCurveTo(-25, 6, -28, -4); ctx.fill();
  }
};
function partyHat(s) {
  const c2 = '#ffd166';
  ctx.save();
  ctx.beginPath(); ctx.moveTo(-17, 2); ctx.lineTo(0, -37); ctx.lineTo(17, 2); ctx.quadraticCurveTo(0, 7, -17, 2); ctx.closePath();
  ctx.fillStyle = s.scarf; ctx.fill(); ctx.clip();
  ctx.strokeStyle = c2; ctx.lineWidth = 5; ctx.beginPath();
  for (let y = -34; y < 24; y += 13) { ctx.moveTo(-22, y + 6); ctx.lineTo(22, y - 8); } ctx.stroke();
  ctx.restore();
  dot(0, -37, 5.6, '#fff6dc'); dot(-2, -39, 2.6, c2); dot(3, -36, 2.2, '#ff8cd6');
}

/* wooden sign: sized in real pixels so the name stays readable on phones */
const FONT = getComputedStyle(document.documentElement).getPropertyValue('--font');
function signFor(s, k) {
  const c = s.signCache;
  if (c && c.k === k && c.name === s.name) return c;
  const max = 122 * k - 4, pad = 8;
  let px = clamp(15 * k, 12, 20), text = s.name;
  const measure = () => { ctx.font = `700 ${px}px ${FONT}`; return ctx.measureText(text).width; };
  let w = measure();
  while (w > max - pad * 2 && px > 9.5) { px -= .5; w = measure(); }
  if (w > max - pad * 2) {
    const chars = [...s.name];
    while (chars.length > 1 && w > max - pad * 2) { chars.pop(); text = chars.join('').trimEnd() + '…'; w = measure(); }
  }
  return s.signCache = { k, name: s.name, text, px, w: clamp(w + pad * 2, 46 * k, max), h: Math.max(21 * k, px + 8) };
}
function drawSign(s, z, squash) {
  const g = signFor(s, s.to.k), f = s.k / s.to.k * z;
  ctx.save(); ctx.scale(f, f * squash);
  const top = -9 * s.to.k, w = g.w, h = g.h;
  ctx.fillStyle = 'rgba(52,72,146,.3)'; ctx.beginPath(); ctx.ellipse(0, top + h + 4, w * .4, 2.6, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#6e452c';
  for (const x of [-w * .3, w * .3]) ctx.fillRect(x - 2, top - 3, 4, h + 7);
  const gr = ctx.createLinearGradient(0, top, 0, top + h); gr.addColorStop(0, '#dba36b'); gr.addColorStop(1, '#bd8049');
  ctx.fillStyle = gr; rr(-w / 2, top, w, h, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(110,69,44,.4)'; ctx.lineWidth = 1; ctx.beginPath();
  ctx.moveTo(-w / 2 + 5, top + h * .24); ctx.lineTo(w * .2, top + h * .2); ctx.moveTo(-w * .1, top + h * .84); ctx.lineTo(w / 2 - 5, top + h * .8); ctx.stroke();
  ctx.fillStyle = '#f4f8ff'; ctx.beginPath(); ctx.ellipse(-w * .22, top + .5, w * .22, 2.4, 0, 0, TAU); ctx.ellipse(w * .28, top + .5, w * .14, 2, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#3a2113'; ctx.font = `700 ${g.px}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(g.text, 0, top + h / 2 + 1);
  ctx.restore();
}

function drawBubble(s) {
  const b = s.bubble; if (!b) return;
  const q = T - b.t0, z = reduced ? 1 : q < .35 ? backOut(q / .35) : 1, a = Math.min(1, (b.dur - q) / .3);
  const px = W < 700 ? 15 : 17;
  ctx.save(); ctx.font = `700 ${px}px ${FONT}`;
  const w = Math.min(ctx.measureText(b.text).width + 28, W - 16), h = px + 19;
  const tipY = s.y - (196 * s.size + s.jump) * s.k - 2;
  const cx = clamp(s.x, 8 + w / 2, W - 8 - w / 2);
  const by = Math.max(tipY - 9 - h, stage.top - h * .55);
  const tx = clamp(s.x, cx - w / 2 + 20, cx + w / 2 - 20);
  ctx.globalAlpha = clamp(a, 0, 1);
  ctx.translate(tx, by + h + 9); ctx.scale(z, z); ctx.translate(-tx, -(by + h + 9));
  ctx.shadowColor = 'rgba(11,20,55,.35)'; ctx.shadowBlur = 12 * DPR; ctx.shadowOffsetY = 3 * DPR;
  ctx.fillStyle = '#fff'; rr(cx - w / 2, by, w, h, h / 2); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.beginPath(); ctx.moveTo(tx - 8, by + h - 2); ctx.lineTo(tx, by + h + 9); ctx.lineTo(tx + 8, by + h - 2); ctx.fill();
  ctx.fillStyle = '#17204a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(b.text, cx, by + h / 2 + 1, w - 20);
  ctx.restore();
}

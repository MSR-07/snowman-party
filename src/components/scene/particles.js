'use strict';

/* ───────────────────────── snow & particles ───────────────────────── */
let flakes = [];
function seedSnow() {
  const n = clamp(Math.round(W * H / 7500), 50, 150);
  flakes = Array.from({ length: n }, (_, i) => {
    const z = Math.random();
    return { x: Math.random() * W, y: Math.random() * H, r: lerp(1, 3.1, z), v: lerp(16, 46, z), p: Math.random() * TAU, front: i % 3 === 0, a: lerp(.45, .9, z) };
  });
}
function drawSnow(front, dt) {
  for (const f of flakes) {
    if (f.front !== front) continue;
    if (!reduced) {
      f.y += f.v * dt; f.x += Math.sin(T * .7 + f.p) * 9 * dt;
      if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; }
      if (f.x < -5) f.x = W + 5; else if (f.x > W + 5) f.x = -5;
    }
    ctx.globalAlpha = f.a;
    ctx.drawImage(flakeSprite, f.x - f.r * 1.1, f.y - f.r * 1.1, f.r * 2.2, f.r * 2.2);
  }
  ctx.globalAlpha = 1;
}

const particles = [];
const CONFETTI = ['#ff6b5e', '#ffd166', '#5ee28c', '#68b6ff', '#ff8cd6', '#fff6dc'];
function emit(p) { if (particles.length < 900) particles.push(Object.assign({ vx: 0, vy: 0, g: 0, drag: 0, t: 0, rot: 0, vr: 0 }, p)); }

function puff(x, y, k, n = 8) {
  if (reduced) return;
  for (let i = 0; i < n; i++) emit({ kind: 'puff', x: x + rand(-20, 20) * k, y: y + rand(-3, 3), vx: rand(-55, 55) * k, vy: rand(-45, -8) * k, g: 90 * k, r: rand(2, 6) * k, life: rand(.4, .8) });
}
function launchFirework() {
  const narrow = W < 700;
  const x = rand(W * .08, W * .92), y = rand(horizon * .16, horizon * (narrow ? .7 : .62));
  const a = pick(BULB_COLORS), b = pick(BULB_COLORS);
  if (reduced) { fireworkSound('burst', x); emit({ kind: 'still', party: 1, x, y, r: clamp(Math.min(W, horizon) * .16, 34, 90), color: a, life: 5 }); return; }
  const dur = 1;
  fireworkSound('launch', x);
  emit({ kind: 'rocket', party: 1, x, y: horizon + 10, vy: (y - horizon - 10) / dur, life: dur, color: a, color2: b });
}
function burst(p) {
  fireworkSound('burst', p.x);
  const n = W < 700 ? 34 : 54, power = clamp(Math.min(W, H) * .24, 90, 190);
  for (let i = 0; i < n; i++) {
    const ang = i / n * TAU + rand(-.05, .05), sp = power * (i % 3 === 0 ? rand(.35, .6) : rand(.85, 1.05));
    emit({ kind: 'spark', party: 1, x: p.x, y: p.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, g: 42, drag: 1.5, r: rand(1.8, 3), color: i % 3 === 0 ? p.color2 : p.color, life: rand(1.5, 2.3) });
  }
}
function throwConfetti() {
  emit({ kind: 'confetti', party: 1, x: rand(0, W), y: -12, vx: rand(-22, 22), vy: rand(70, 130), r: rand(3.5, 6), rot: rand(0, TAU), vr: rand(-3, 3), p: rand(0, TAU), color: pick(CONFETTI), life: 30 });
}

function heartPath(g, r) {
  g.beginPath(); g.moveTo(0, r * .9);
  g.bezierCurveTo(-r * 1.5, -r * .1, -r * .75, -r * 1.15, 0, -r * .4);
  g.bezierCurveTo(r * .75, -r * 1.15, r * 1.5, -r * .1, 0, r * .9);
}
function starPath(g, r) {
  g.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8, q = i % 2 ? r * .34 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
  g.closePath();
}

const isSky = p => p.kind === 'rocket' || p.kind === 'spark' || p.kind === 'still';
function stepParticles(dt) {
  for (let i = particles.length; i--;) {
    const p = particles[i];
    p.t += dt;
    if (p.t >= p.life || p.y > H + 30) {
      particles.splice(i, 1);
      if (p.kind === 'rocket') burst(p);
      continue;
    }
    p.vy += p.g * dt;
    if (p.drag) { const f = Math.exp(-p.drag * dt); p.vx *= f; p.vy *= f; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    if (p.kind === 'confetti') p.x += Math.sin(T * 1.6 + p.p) * 26 * dt;
  }
}
function drawParticles(sky) {
  const ctx = sky ? fx : party;
  ctx.lineCap = 'round';
  for (const p of particles) {
    if (isSky(p) !== sky) continue;
    const u = p.t / p.life;
    if (p.kind === 'rocket') {
      ctx.globalAlpha = .8; ctx.strokeStyle = '#ffe9b8'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y + 14); ctx.stroke();
    } else if (p.kind === 'spark') {
      ctx.globalAlpha = Math.min(1, p.t / .12) * (1 - u) ** 1.3;
      ctx.strokeStyle = `rgb(${p.color})`; ctx.lineWidth = p.r * 1.5;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * .1, p.y - p.vy * .1); ctx.stroke();
    } else if (p.kind === 'still') {
      ctx.globalAlpha = Math.sin(u * Math.PI) * .9;
      ctx.strokeStyle = `rgb(${p.color})`; ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * TAU, c = Math.cos(a), s = Math.sin(a), q = i % 2 ? .75 : 1;
        ctx.moveTo(p.x + c * p.r * .35, p.y + s * p.r * .35); ctx.lineTo(p.x + c * p.r * q, p.y + s * p.r * q);
      }
      ctx.stroke();
    } else {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      if (p.kind === 'confetti') {
        ctx.globalAlpha = .95; ctx.fillStyle = p.color;
        ctx.scale(1, .3 + .7 * Math.abs(Math.cos(T * 2 + p.p)));
        ctx.fillRect(-p.r, -p.r * .6, p.r * 2, p.r * 1.2);
      } else if (p.kind === 'puff') {
        ctx.globalAlpha = .9 * (1 - u); ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(0, 0, p.r, 0, TAU); ctx.fill();
      } else {
        const z = Math.min(1, p.t / .2); ctx.scale(z, z);
        ctx.globalAlpha = Math.min(1, (1 - u) * 2.2); ctx.fillStyle = p.color;
        if (p.kind === 'heart') heartPath(ctx, p.r); else starPath(ctx, p.r);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
}
// confetti lying on the snow, used instead of falling confetti with reduced motion
function drawRestingConfetti() {
  const r = seeded(77);
  for (let i = 0; i < 90; i++) {
    ctx.save();
    ctx.translate(r() * W, lerp(horizon + H * .1, H, r())); ctx.rotate(r() * TAU); ctx.scale(1, .55);
    ctx.fillStyle = CONFETTI[i % CONFETTI.length]; ctx.globalAlpha = .85;
    ctx.fillRect(-4.5, -3, 9, 6); ctx.restore();
  }
}

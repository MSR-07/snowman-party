'use strict';

/* ───────────────────────── snowman behaviour ───────────────────────── */
const BUILD_END = 4.25;
const REST_L = [-62, -104], REST_R = [62, -104];

function greet(s, bubble = true, type = 'greet') {
  if (s.build < BUILD_END) s.build = Infinity;
  s.act = { type, t0: T, dur: type === 'greet' ? 3.4 : 3.2 };
  if (bubble) s.bubble = { text: `Hi, I'm ${s.name}!`, t0: T, dur: 3.8 };
}

function smoothDamp(s, prop, vel, target, time, dt) {
  const o = 2 / time, x = o * dt, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x);
  const c = s[prop] - target, tmp = (s[vel] + o * c) * dt;
  s[vel] = (s[vel] - o * tmp) * e;
  s[prop] = target + (c + tmp) * e;
}

function stepSnowman(s, dt) {
  // travel
  const to = s.to;
  if (reduced) {
    if (Math.abs(s.x - to.x) + Math.abs(s.y - to.y) > .5) s.alpha = 0;
    s.x = to.x; s.y = to.y; s.k = to.k; s.vx = s.vy = s.vk = 0;
    s.alpha = Math.min(1, s.alpha + dt / .5);
  } else {
    smoothDamp(s, 'x', 'vx', to.x, .42, dt);
    smoothDamp(s, 'y', 'vy', to.y, .42, dt);
    smoothDamp(s, 'k', 'vk', to.k, .42, dt);
    s.alpha = 1;
    if (Math.abs(s.vx) > 90 && Math.random() < dt * 14) puff(s.x, s.y, s.k * .7, 1);
  }

  // building
  if (s.build < BUILD_END) {
    if (reduced) s.build = Infinity;
    else {
      s.build += dt;
      const lands = [.9, 1.95, 2.55];
      while (s.puffs < 3 && s.build >= lands[s.puffs]) {
        puff(s.x, s.y - [4, 70, 116][s.puffs] * s.k * s.size, s.k, 9);
        s.puffs++;
      }
    }
    if (s.build >= BUILD_END) { s.build = Infinity; if (!s.draft) { greet(s, true, 'wave'); if (!talking && !rec && !dictating) introduce([s]); } }
  }

  // pose targets
  let smile = 0, jump = 0, stretch = 1, l = REST_L, r = REST_R, face = s.faceTo;
  if (s.act && T - s.act.t0 > s.act.dur) s.act = null;
  const inShake = shake && (shake.a === s || shake.b === s);
  if (inShake) {
    const other = shake.a === s ? shake.b : shake.a, side = Math.sign(other.to.x - s.to.x) || 1;
    face = side; smile = 1;
    if (shake.phase === 'shake') {
      const u = s.k * s.size;
      const hand = [(shake.px - s.x) / u, (shake.py - s.y) / u];
      if (side > 0) r = hand; else l = hand;
    }
  } else if (s.act) {
    const q = T - s.act.t0, type = s.act.type;
    smile = 1;
    const wig = reduced ? 0 : Math.sin(q * 11);
    const up = [53 + wig * 9, -146 + Math.abs(wig) * 4];
    if (type === 'cheer') {
      const h = reduced ? 0 : Math.abs(Math.sin((q + (s.id % 4) * .09) * Math.PI / .62));
      jump = h * 21; stretch = reduced ? 1 : .95 + h * .08;
      r = up; l = [-53 + wig * 9, -146 + Math.abs(wig) * 4];
    } else {
      r = up;
      if (type === 'greet' && q < 1.16 && !reduced) {
        const h = Math.abs(Math.sin(q * Math.PI / .58));
        jump = h * 21; stretch = .94 + h * .09;
      }
    }
  } else if (phase === 'newyear' && s.build === Infinity) {
    smile = .8;
    s.nextCheer -= dt;
    if (s.nextCheer <= 0) { s.nextCheer = rand(4, 9); s.act = { type: 'cheer', t0: T, dur: rand(1.86, 2.5) }; }
  }
  const e = reduced ? 1 : 1 - Math.exp(-dt * 13);
  s.jump = lerp(s.jump, jump, reduced ? 1 : 1 - Math.exp(-dt * 40));
  s.stretch = lerp(s.stretch, stretch, reduced ? 1 : 1 - Math.exp(-dt * 30));
  s.smile = lerp(s.smile, smile, e);
  s.face = lerp(s.face, face, reduced ? 1 : 1 - Math.exp(-dt * 8));
  for (let i = 0; i < 2; i++) { s.lh[i] = lerp(s.lh[i], l[i], e); s.rh[i] = lerp(s.rh[i], r[i], e); }

  // idle sway, travel lean, blinking
  const sway = reduced || inShake || s.build < BUILD_END ? 0 : Math.sin(T * s.swaySpeed + s.swayPhase) * .03;
  s.lean = lerp(s.lean, sway + clamp(s.vx * .00022, -.1, .1), reduced ? 1 : 1 - Math.exp(-dt * 7));
  s.nextBlink -= dt;
  if (s.nextBlink < -.17) s.nextBlink = rand(2, 5.5);
  s.blink = s.nextBlink < 0 ? Math.sin(clamp(-s.nextBlink / .17, 0, 1) * Math.PI) : 0;

  // swap everyday hat for party hat and back
  const pg = isParty() ? 1 : 0;
  s.party = reduced ? pg : clamp(s.party + clamp(pg - s.party, -dt / .7, dt / .7), 0, 1);

  if (s.bubble && T - s.bubble.t0 > s.bubble.dur) s.bubble = null;
}

/* handshake: the pair meets in two neighbouring places nearest to their midpoint,
   and anyone standing there steps aside, so nobody is ever covered */
function startShake(a, b) {
  endShake();
  for (const s of [a, b]) { if (s.build < BUILD_END) s.build = Infinity; s.act = null; s.bubble = null; }
  if (a.home.x > b.home.x) [a, b] = [b, a];
  const homes = snowmen.map(s => s.home), mx = (a.home.x + b.home.x) / 2, my = (a.home.y + b.home.y) / 2;
  let best = null;
  for (let i = 0; i + 1 < homes.length; i++) {
    const p = homes[i], q = homes[i + 1];
    if (p.row !== q.row || (a.home.row === b.home.row && p.row !== a.home.row)) continue;
    const cost = Math.hypot((p.x + q.x) / 2 - mx, (p.y + q.y) / 2 - my);
    if (!best || cost < best.cost) best = { p, q, cost };
  }
  if (!best) return;
  const { p, q } = best;
  if (a.home.row === b.home.row) {
    const free = homes.filter(h => h.row === p.row && h !== p && h !== q);
    const others = snowmen.filter(s => s.home.row === p.row && s !== a && s !== b);
    others.forEach((s, i) => { s.to = free[i]; });
  } else {
    const moved = snowmen.filter(s => s !== a && s !== b && (s.home === p || s.home === q));
    const free = [a.home, b.home].filter(h => h !== p && h !== q);
    const d = (s, h) => Math.hypot(s.home.x - h.x, s.home.y - h.y);
    if (moved.length === 2 && d(moved[0], free[0]) + d(moved[1], free[1]) > d(moved[0], free[1]) + d(moved[1], free[0])) free.reverse();
    moved.forEach((s, i) => { s.to = free[i]; });
  }
  const k = p.k, reachA = 66 * a.size, reachB = 66 * b.size;
  const need = Math.max((reachA + reachB) * k, (signFor(a, k).w + signFor(b, k).w) / 2 + 6);
  const cx = clamp((p.x + q.x) / 2, stage.left + need / 2 + 66 * k, stage.right - need / 2 - 66 * k);
  a.to = { x: cx - need / 2, y: p.y, k }; b.to = { x: cx + need / 2, y: p.y, k };
  shake = { a, b, phase: 'approach', t: 0, sparkle: 0,
    cx: a.to.x + need * reachA / (reachA + reachB), cy: p.y - 100 * k * (a.size + b.size) / 2 };
  shake.px = shake.cx; shake.py = shake.cy;
}
function endShake() {
  if (!shake) return;
  shake = null;
  snowmen.forEach(s => { s.to = s.home; });
}
function stepShake(dt) {
  if (!shake) return;
  const { a, b } = shake;
  shake.t += dt;
  if (shake.phase === 'approach') {
    const off = Math.abs(a.x - a.to.x) + Math.abs(b.x - b.to.x) + Math.abs(a.y - a.to.y) + Math.abs(b.y - b.to.y);
    if (off < 5 || shake.t > 4) { shake.phase = 'shake'; shake.t = 0; }
    return;
  }
  shake.px = shake.cx;
  shake.py = shake.cy + (reduced || shake.t < .35 ? 0 : Math.sin((shake.t - .35) * 9) * 6 * a.k);
  shake.sparkle -= dt;
  if (shake.t > .3 && shake.t < 2.9 && shake.sparkle <= 0) {
    shake.sparkle = reduced ? .7 : .13;
    const heart = Math.random() < .62, k = Math.max(a.k, .8);
    emit({
      kind: heart ? 'heart' : 'star', x: shake.cx + rand(-16, 16) * k, y: shake.cy - rand(8, reduced ? 60 : 16) * k,
      vx: reduced ? 0 : rand(-26, 26) * k, vy: reduced ? 0 : rand(-70, -38) * k, r: rand(5, 9) * k,
      rot: heart ? rand(-.3, .3) : rand(0, 1), color: heart ? pick(['#ff5d7a', '#ff8fb0', '#e4483f']) : pick(['#ffd166', '#fff6dc']), life: rand(1.1, 1.7)
    });
  }
  if (shake.t > 3.2) endShake();
}

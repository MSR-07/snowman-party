'use strict';

/* ───────────────────────── main loop ───────────────────────── */
let last = 0, gaps = [], sharpness = { tryFrom: 0, before: 0, done: false };
function watchSpeed(gap) {
  // If this device cannot keep up, draw a little less sharply instead of stuttering.
  // If that does not help (battery saver caps the frame rate, say), go back to sharp.
  if (sharpness.done) return;
  if (gap > 200) { gaps = []; return; }
  gaps.push(gap);
  if (gaps.length < 150) return;
  const typical = gaps.sort((a, b) => a - b)[90];
  gaps = [];
  if (sharpness.tryFrom && typical > sharpness.before * .85) {
    maxDPR = sharpness.tryFrom; sharpness.done = true; resize(true);
  } else if (typical > 22 && DPR > 1) {
    sharpness.tryFrom = DPR; sharpness.before = typical;
    maxDPR = Math.max(1, DPR - .5); resize(true);
  } else sharpness.tryFrom = 0;
}
function frame(ms) {
  watchSpeed(ms - last);
  const dt = clamp((ms - last) / 1000, 0, .1); last = ms;
  step(dt);
  requestAnimationFrame(frame);
}
function step(dt) {
  T += dt;
  updateClock();
  stepShake(dt);
  snowmen.forEach(s => stepSnowman(s, dt));
  stepCraft(dt);
  leaving = leaving.filter(s => (s.leave += dt) < .8);

  if (phase === 'newyear') {
    const intro = wall() - phaseStart < INTRO;
    nextFirework -= dt;
    if (nextFirework <= 0) { launchFirework(); nextFirework = reduced ? 2.5 : intro ? rand(.7, 1.15) : rand(2.2, 4.2); }
    if (!reduced) {
      confettiDebt += dt * (intro ? (W < 700 ? 26 : 48) : 4);
      while (confettiDebt >= 1) { confettiDebt--; throwConfetti(); }
    }
  }
  stepParticles(dt);

  fx.setTransform(DPR, 0, 0, DPR, 0, 0);
  fx.clearRect(0, 0, W, H);
  for (const s of stars) {
    fx.globalAlpha = reduced ? .75 : .55 + .4 * Math.sin(T * s.v + s.p);
    fx.drawImage(flakeSprite, s.x - s.r * 1.1, s.y - s.r * 1.1, s.r * 2.2, s.r * 2.2);
  }
  fx.globalAlpha = 1;
  drawParticles(true);

  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, W, H);
  drawLights(dt);
  if (reduced && phase === 'newyear') drawRestingConfetti();
  drawSnow(false, dt);
  const order = leaving.concat(snowmen).sort((a, b) => a.y - b.y || (shake ? (a === shake.a || a === shake.b) - (b === shake.a || b === shake.b) : 0));
  if (craft) drawCraftGround();
  order.forEach(drawSnowman);
  if (craft) drawCraft();
  drawParticles(false);
  drawSnow(true, dt);
  snowmen.forEach(drawBubble);
  if (craft && craft.s) drawBubble(craft.s);
  snowmen.forEach(placeHit);
}
function placeHit(s) {
  const u = s.k * s.size, w = Math.round(116 * s.k), h = Math.round(196 * u + FOOT * s.k);
  const pos = `translate(${Math.round(s.x - w / 2)}px,${Math.round(s.y - 196 * u)}px)`;
  if (s.hitPos === pos + w + h) return;
  s.hitPos = pos + w + h;
  s.btn.style.transform = pos; s.btn.style.width = w + 'px'; s.btn.style.height = h + 'px';
}

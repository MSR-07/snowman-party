'use strict';

/* ───────────────────────── tree lights ───────────────────────── */
let lightLevel = 0;
function drawLights(dt) {
  const goal = isParty() ? 1 : 0, step = dt / 2.2;
  lightLevel = reduced ? goal : clamp(lightLevel + clamp(goal - lightLevel, -step, step), 0, 1);
  if (lightLevel <= 0) return;
  const level = easeInOut(lightLevel);
  // each colour swells and dims over six seconds, one after another
  const glow = BULB_COLORS.map((_, i) => reduced ? .85 : .22 + .78 * (.5 + .5 * Math.sin(T * TAU / 6 - i * TAU / 5)));
  for (const b of bulbs) {
    const a = glow[b.c] * level, R = b.r * 4.6;
    ctx.globalAlpha = a; ctx.drawImage(glowSprites[b.c], b.x - R, b.y - R, R * 2, R * 2);
    ctx.globalAlpha = level * (.45 + .55 * glow[b.c]);
    ctx.drawImage(bulbSprites[b.c], b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
  }
  ctx.globalAlpha = 1;
}

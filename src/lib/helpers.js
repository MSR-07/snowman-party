'use strict';

/* ───────────────────────── helpers ───────────────────────── */
const $ = id => document.getElementById(id);
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const prog = (t, start, dur) => clamp((t - start) / dur, 0, 1);
const easeOut = t => 1 - (1 - t) ** 3;
const easeInOut = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
const backOut = t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
const pop = (t, start) => t < start ? 0 : backOut(prog(t, start, .32));

const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let reduced = motionQuery.matches;
const onMotionChange = e => { reduced = e.matches; particles.length = 0; };
if (motionQuery.addEventListener) motionQuery.addEventListener('change', onMotionChange);
else motionQuery.addListener(onMotionChange);
const coarse = window.matchMedia('(pointer: coarse)');

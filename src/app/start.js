'use strict';

/* ───────────────────────── start ───────────────────────── */
setMode('real');
load();
resize();
window.addEventListener('resize', () => resize());
requestAnimationFrame(ms => { last = ms; frame(ms); });

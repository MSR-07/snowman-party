'use strict';

/* ───────────────────────── messages ───────────────────────── */
let toastTimer = 0;
function say(text, secs = 4.5, srOnly = false) {
  const t = $('toast');
  t.textContent = text;
  t.classList.toggle('show', !srOnly);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), secs * 1000);
}
const hush = () => $('toast').classList.remove('show');

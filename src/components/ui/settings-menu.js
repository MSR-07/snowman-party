'use strict';

/* ───────────────────────── settings menu ───────────────────────── */
function toggleMenu(open) { $('menu').hidden = !open; $('gear').setAttribute('aria-expanded', String(open)); }
$('gear').addEventListener('click', () => toggleMenu($('menu').hidden));
$('menu').addEventListener('click', e => {
  const b = e.target.closest('button[data-mode]'); if (!b) return;
  setMode(b.dataset.mode); toggleMenu(false); $('gear').focus();
});
document.addEventListener('pointerdown', e => { if (!$('settings').contains(e.target)) toggleMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('menu').hidden) { toggleMenu(false); $('gear').focus(); } });

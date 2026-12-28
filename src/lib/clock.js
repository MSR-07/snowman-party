'use strict';

/* ───────────────────────── clock & New Year phases ───────────────────────── */
let clockOffset = 0, mode = 'real';
const now = () => new Date(Date.now() + clockOffset);

function setMode(m) {
  mode = m;
  const real = new Date(), y = real.getFullYear();
  if (m === 'eve') clockOffset = new Date(y, 11, 31, 20, 0, 0) - real;
  else if (m === 'last15') clockOffset = new Date(y + 1, 0, 1) - 15000 - real;
  else clockOffset = 0;
  phaseKey = '';
  updateClock();
  document.querySelectorAll('#menu button[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
}

const wall = () => performance.now() / 1000;
let phase = 'normal', phaseKey = '', phaseStart = 0, lastSecond = -1, bigShown = 0;
let nextFirework = 0, confettiDebt = 0;
const INTRO = 14;          // seconds of full celebration before it calms down
const isParty = () => phase !== 'normal';

function phaseOf(d) {
  if (d.getMonth() === 11 && d.getDate() === 31) return 'eve';
  if (d.getMonth() === 0 && d.getDate() === 1) return 'newyear';
  return 'normal';
}

function updateClock() {
  const d = now(), year = d.getFullYear();
  const p = phaseOf(d), pk = p + year;
  if (pk !== phaseKey) {
    phaseKey = pk; phase = p; phaseStart = wall(); lastSecond = -1;
    nextFirework = 0; confettiDebt = 0;
    if (p === 'newyear') {
      $('hlYear').textContent = `${year}!`;
      say(`Happy New Year ${year}!`, 1, true);
      countSound(0);
      endShake();
      snowmen.forEach(s => { if (s.build === Infinity) s.act = { type: 'cheer', t0: T, dur: INTRO }; });
    } else {
      snowmen.forEach(s => { if (s.act && s.act.type === 'cheer') s.act = null; });
      for (let i = particles.length; i--;) if (particles[i].party) particles.splice(i, 1);
    }
  }
  $('headline').classList.toggle('show', phase === 'newyear' && wall() - phaseStart < INTRO);

  const left = Math.max(0, Math.ceil((new Date(year + 1, 0, 1) - d) / 1000));
  if (left === lastSecond) return;
  lastSecond = left;
  const pad = n => String(n).padStart(2, '0');
  $('cdD').textContent = Math.floor(left / 86400);
  $('cdH').textContent = pad(Math.floor(left / 3600) % 24);
  $('cdM').textContent = pad(Math.floor(left / 60) % 60);
  $('cdS').textContent = pad(left % 60);
  $('cdLabel').textContent = (mode === 'real' ? '' : 'Preview: ') +
    (phase === 'newyear' ? `Happy New Year ${year}! Next stop, ${year + 1}` : `Countdown to ${year + 1}`);

  const big = $('big'), n = left >= 1 && left <= 10 ? left : 0;
  if (n !== bigShown) {
    bigShown = n;
    big.hidden = !n;
    big.textContent = n || '';
    if (n) countSound(n);
    if (n && !reduced && big.animate) {
      big.animate([
        { transform: 'scale(.8)', opacity: .3 },
        { transform: 'scale(1)', opacity: 1, offset: .25 },
        { transform: 'scale(1.03)', opacity: 1, offset: .75 },
        { transform: 'scale(1.08)', opacity: .3 }
      ], { duration: 1000, easing: 'ease-out' });
    }
  }
}

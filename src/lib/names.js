'use strict';

/* ───────────────────────── names & storage ───────────────────────── */
function cleanName(raw) {
  const s = String(raw).normalize('NFC')
    .replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ')
    .replace(/[\u200b\u200e\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g, '')
    .replace(/\s+/g, ' ').trim();
  return [...s].slice(0, NAME_MAX).join('').trim();
}
const key = s => cleanCall(s).toLowerCase();
function cleanCall(s) { return String(s).normalize('NFC').replace(/[\u200b\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim(); }
const looseKey = s => key(s).replace(/[.,!?;:'"’“”。，！？、；：]/g, '').replace(/\s+/g, ' ').trim();

function nameProblem(name, exceptId) {
  if (!name || !/[\p{L}\p{N}\p{S}\p{P}]/u.test(name)) return 'Please type a name first.';
  if (EVERYONE.test(looseKey(name))) return '“Everyone” calls the whole party, so please pick another name.';
  if (snowmen.some(s => s.id !== exceptId && key(s.name) === key(name))) return `${name} is already here. Please pick another name.`;
  return '';
}

function save() {
  try {
    localStorage.setItem(STORE, JSON.stringify(snowmen.map(({ name, hat, hatColor, scarf, size, hair, look, lookAuto }) => ({ name, hat, hatColor, scarf, size, hair, look, lookAuto }))));
  } catch (e) { /* storage can be blocked; the party still works until the page closes */ }
}
function load() {
  let data = [];
  try { data = JSON.parse(localStorage.getItem(STORE)) || []; } catch (e) { data = []; }
  if (!Array.isArray(data)) return;
  for (const d of data) {
    if (snowmen.length >= MAX || !d || typeof d.name !== 'string') continue;
    const name = cleanName(d.name);
    if (nameProblem(name)) continue;
    snowmen.push(makeSnowman(name, {
      hat: HATS.includes(d.hat) ? d.hat : pick(HATS),
      hatColor: HAT_COLORS.includes(d.hatColor) ? d.hatColor : pick(HAT_COLORS),
      scarf: SCARVES.includes(d.scarf) ? d.scarf : pick(SCARVES),
      size: Number.isFinite(d.size) ? clamp(d.size, .82, 1) : .92,
      hair: HAIR.includes(d.hair) ? d.hair : pick(HAIR),
      look: d.lookAuto === false && LOOKS.includes(d.look) ? d.look : lookFor(name),
      lookAuto: !(d.lookAuto === false && LOOKS.includes(d.look))
    }));
  }
}

function makeSnowman(name, look) {
  const freeScarves = SCARVES.filter(c => !snowmen.some(s => s.scarf === c));
  const freeHats = HATS.filter(h => !snowmen.some(s => s.hat === h));
  const s = Object.assign({
    hat: pick(freeHats.length ? freeHats : HATS), hatColor: pick(HAT_COLORS),
    scarf: pick(freeScarves.length ? freeScarves : SCARVES), size: Math.round(rand(.82, 1) * 100) / 100,
    hair: pick(HAIR), look: lookFor(name), lookAuto: true
  }, look);
  Object.assign(s, {
    id: nextId++, name, x: 0, y: 0, k: 1, vx: 0, vy: 0, vk: 0, placed: false, alpha: 1,
    build: Infinity, puffs: 0, act: null, bubble: null, leave: -1,
    jump: 0, stretch: 1, smile: 0, blink: 0, nextBlink: rand(1, 5), face: Math.random() < .5 ? -1 : 1,
    lh: [-62, -104], rh: [62, -104], swayPhase: rand(0, TAU), swaySpeed: rand(.9, 1.4), lean: 0,
    lookAt: -9, party: isParty() ? 1 : 0, nextCheer: rand(1, 6)
  });
  s.faceTo = s.face;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'hit';
  b.addEventListener('click', () => openEdit(s));
  s.btn = b;
  labelHit(s);
  $('hits').appendChild(b);
  return s;
}
// the look buttons follow the name until someone picks a look themselves
const chosenLook = group => (document.querySelector(`input[name="${group}"]:checked`) || {}).value || 'classic';
const showLook = (group, look) => { document.querySelector(`input[name="${group}"][value="${look}"]`).checked = true; };
const EVERYONE = /^(every ?(one|body)|大家|所有人|每个人|全部人|各位)(好)?$/;
const labelHit = s => s.btn.setAttribute('aria-label', `${s.name}: rename or remove`);

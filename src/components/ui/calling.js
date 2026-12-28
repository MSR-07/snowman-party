'use strict';

/* ───────────────────────── calling names ───────────────────────── */
function editDistance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const nextRow = [i];
    for (let j = 1; j <= b.length; j++) nextRow[j] = Math.min(row[j] + 1, nextRow[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
    row = nextRow;
  }
  return row[b.length];
}
function findByName(text, fuzzy) {
  const k = key(text), l = looseKey(text);
  if (!k) return null;
  let hit = snowmen.find(s => key(s.name) === k) || (l && snowmen.find(s => looseKey(s.name) === l));
  // speech recognition often picks another spelling, such as Sarah for Sara
  if (!hit && fuzzy && l.length >= 3) {
    const near = snowmen.filter(s => looseKey(s.name).length >= 3 && editDistance(looseKey(s.name), l) === 1);
    if (near.length === 1) hit = near[0];
  }
  return hit || null;
}
function understand(raw, fuzzy = false) {
  const text = cleanCall(raw);
  if (!looseKey(text) && !findByName(text)) return { type: 'empty' };
  const one = findByName(text, fuzzy);
  if (one) return { type: 'names', found: [one], missing: [] };
  if (EVERYONE.test(looseKey(text))) return { type: 'everyone' };
  // two names, trying every joining word in case a name itself contains "and"
  const joiner = /\s+and\s+|\s*[&+,，、]\s*(?:and\s+)?|\s*[和跟与]\s*/gi;
  for (const m of text.matchAll(joiner)) {
    const a = findByName(text.slice(0, m.index), fuzzy), b = findByName(text.slice(m.index + m[0].length), fuzzy);
    if (a && b) return { type: 'names', found: a === b ? [a] : [a, b], missing: [] };
  }
  const hello = text.replace(/^(hey|hi|hello|call)[\s,]+/i, '');
  if (hello !== text) return understand(hello, fuzzy);
  const parts = text.split(joiner).map(p => p.trim()).filter(Boolean);
  const found = [], missing = [];
  for (const p of parts) {
    const s = findByName(p, fuzzy);
    if (!s) missing.push(p); else if (!found.includes(s)) found.push(s);
  }
  return { type: 'names', found, missing };
}
function act(order, wait = 0) {
  if (craft) return false;
  if (order.type === 'empty') { say('Type a name to call, like “Ali”, “Ali and Sara” or “Everyone”.'); return false; }
  if (!snowmen.length) { say('Nobody is here yet. Add your first snowman!'); return false; }
  if (order.type === 'everyone') {
    endShake(); hush();
    snowmen.forEach(s => { s.bubble = null; greet(s, false, 'wave'); });
    introduce(snowmen.slice().sort((a, b) => a.home.row - b.home.row || a.home.x - b.home.x), wait);
    return true;
  }
  if (order.missing.length) {
    const who = order.missing.map(m => `“${m.length > 30 ? m.slice(0, 30) + '…' : m}”`).join(' or ');
    say(`Hmm, no snowman called ${who} here. Check the spelling, or add a new friend!`, 5.5);
    return false;
  }
  hush();
  if (order.found.length === 2) startShake(order.found[0], order.found[1]);
  else { endShake(); order.found.forEach(s => greet(s)); }
  introduce(order.found, wait);
  return true;
}
$('callForm').addEventListener('submit', e => {
  e.preventDefault();
  const ok = act(understand($('callIn').value));
  if (ok && coarse.matches) $('callIn').blur(); else $('callIn').select();
});

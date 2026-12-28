'use strict';

/* ───────────────────────── add / rename / remove ───────────────────────── */
function addSnowman(raw) {
  if (snowmen.length >= MAX) { say('The party is full with 8 snowmen. Click one to remove it and make room.'); return false; }
  const name = cleanName(raw), problem = nameProblem(name);
  if (problem) { say(problem); return false; }
  endShake();
  const s = makeSnowman(name);
  s.build = 0;
  snowmen.push(s);
  relayout(); save(); hush();
  return true;
}
function removeSnowman(s) {
  const i = snowmen.indexOf(s);
  if (i < 0) return;
  endShake();
  snowmen.splice(i, 1);
  s.btn.remove(); s.bubble = null; s.leave = 0;
  if (!reduced) { leaving.push(s); puff(s.x, s.y - 30 * s.k, s.k * 1.3, 16); }
  relayout(); save();
  say(`Bye-bye, ${s.name}!`, 3);
}

// some older in-app browsers have no <dialog>
if (!$('edit').showModal) {
  $('edit').classList.add('plain');
  $('edit').showModal = () => $('edit').setAttribute('open', '');
  $('edit').close = () => $('edit').removeAttribute('open');
  document.addEventListener('keydown', e => { if (e.key === 'Escape') $('edit').close(); });
}
let editing = null, editLookAuto = true;
$('editIn').addEventListener('input', () => { if (editLookAuto) showLook('editLook', lookFor(cleanName($('editIn').value))); });
document.querySelectorAll('input[name="editLook"]').forEach(r => r.addEventListener('change', () => { editLookAuto = false; }));
function openEdit(s) {
  if (craft) return;
  editing = s;
  $('editTitle').textContent = s.name;
  $('editIn').value = s.name;
  showLook('editLook', s.look); editLookAuto = s.lookAuto;
  $('editError').textContent = '';
  $('edit').showModal();
  if (!coarse.matches) { $('editIn').focus(); $('editIn').select(); }
}
$('editClose').addEventListener('click', () => $('edit').close());
$('edit').addEventListener('click', e => { if (e.target === $('edit')) $('edit').close(); });
$('editForm').addEventListener('submit', e => {
  e.preventDefault();
  if (!editing) return;
  const name = cleanName($('editIn').value), problem = nameProblem(name, editing.id);
  if (problem) { $('editError').textContent = problem; return; }
  const s = editing;
  s.name = name; s.lookAuto = editLookAuto;
  setLook(s, editLookAuto ? lookFor(name) : chosenLook('editLook'));
  labelHit(s); save();
  $('edit').close();
  endShake(); greet(s); introduce([s]);
});
$('remove').addEventListener('click', () => {
  const s = editing; editing = null;
  $('edit').close();
  if (s) removeSnowman(s);
  if (!coarse.matches) $('nameIn').focus();
});

$('addForm').addEventListener('submit', e => {
  e.preventDefault();
  if (addSnowman($('nameIn').value)) {
    $('nameIn').value = '';
    if (coarse.matches) $('nameIn').blur();
  }
});

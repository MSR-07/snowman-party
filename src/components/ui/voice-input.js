'use strict';

/* ───────────────────────── voice ─────────────────────────
   Two ways, because no single one works everywhere:
   1. the browser's own speech recognition, where it exists and answers (Chrome, Safari);
   2. voice typing from the keyboard (WeChat, Baidu, and whenever 1 fails). The app watches
      the box and calls the name by itself, so nobody needs to press Call. */
const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
const agent = navigator.userAgent;
// these in-app browsers may offer the feature by name, but have no service behind it
const inApp = /MicroMessenger|WeChat|baidu|BIDU|QQ\/|MQQBrowser|Weibo|AliApp/i.test(agent);
const isApple = /Mac|iPhone|iPad/.test(agent), isPhone = /Android|iPhone|iPad|Mobile/i.test(agent) || (coarse.matches && navigator.maxTouchPoints > 1);
const mic = $('mic');
let rec = null, dictating = false, dictateTimer = 0, useKeyboard = !Speech || inApp;

const keyboardTip = () => isPhone ? 'Tap the microphone on your keyboard and say a name.'
  : isApple ? 'In the menu bar choose Edit, then Start Dictation, and say a name.'
  : /Windows/.test(agent) ? 'Press Windows + H and say a name.' : 'Use your keyboard’s voice typing and say a name.';

function startDictation(why) {
  dictating = true;
  $('callIn').value = ''; $('callIn').placeholder = 'Say a name…';
  mic.setAttribute('aria-pressed', 'true');
  $('callIn').focus({ preventScroll: true });
  // a phone only opens its keyboard on a direct tap, so point to the box after a failed try
  say((why ? why + ' ' : '') + (why && isPhone ? 'Tap the “Call a name” box, then the microphone on your keyboard, and say a name.' : keyboardTip()), 10);
}
function stopDictation() {
  if (!dictating) return;
  dictating = false; clearTimeout(dictateTimer);
  mic.setAttribute('aria-pressed', 'false'); $('callIn').placeholder = 'Call a name';
}
function heardTyping() {
  if (!dictating) return;
  clearTimeout(dictateTimer);
  // wait for a short silence, so "Ali and Sara" is not cut off after "Ali"
  dictateTimer = setTimeout(() => {
    const text = $('callIn').value;
    if (!looseKey(text)) return;
    let order = understand(text);
    if (order.type === 'names' && order.missing.length) order = understand(text, true);
    if (order.type === 'names' && order.missing.length && /\s(and|&)?\s*$/i.test(text)) return;
    if (!act(order, 500)) { $('callIn').select(); return; }
    // close voice typing first, or it would hear the snowman answer and call it again
    stopDictation(); $('callIn').blur();
  }, 1300);
}
$('callIn').addEventListener('input', heardTyping);
$('callIn').addEventListener('compositionend', heardTyping);
$('callForm').addEventListener('submit', stopDictation);

// the browser only says "not allowed", so find out who is blocking and how to fix it
async function explainBlock(retried) {
  let problem = null, state = '';
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach(t => t.stop());
  } catch (err) { problem = err || {}; }
  if (craft || rec) return;
  if (!problem) {
    if (!retried) { listen(true); return; }          // allowed just now: carry on listening
    useKeyboard = true; startDictation('Voice calling isn’t available in this browser.');
    return;
  }
  try { state = (await navigator.permissions.query({ name: 'microphone' })).state; } catch (err) { /* not every browser can tell */ }
  if (problem.name === 'NotFoundError') say('No microphone was found. Plug one in, or type a name.', 9);
  else if (/system/i.test(problem.message || '')) say('Your computer is blocking the microphone for this browser. Allow it in your system’s privacy settings, then restart the browser.', 10);
  else if (state === 'prompt') say('Click the microphone again and choose “Allow” when the browser asks.', 9);
  else { useKeyboard = true; startDictation('The microphone is blocked for this page.'); }
}

function listen(retried) {
  const r = rec = new Speech();
  let settled = false, alive = false;
  const finish = () => { settled = true; clearTimeout(silent); if (rec === r) { rec = null; mic.setAttribute('aria-pressed', 'false'); $('callIn').placeholder = 'Call a name'; } };
  const giveUp = why => { finish(); try { r.abort(); } catch (err) { /* already stopped */ } useKeyboard = true; startDictation(why); };
  // some browsers accept the request and then never answer
  const noAnswer = () => { if (!settled) giveUp('Voice calling isn’t answering in this browser.'); };
  let silent = setTimeout(() => { if (alive) silent = setTimeout(noAnswer, 9000); else noAnswer(); }, 6000);
  const named = snowmen.some(s => /[^\u0000-\u024f]/.test(s.name));
  r.lang = /^en/i.test(navigator.language) || named ? navigator.language : 'en-US';
  r.maxAlternatives = 5; r.interimResults = false; r.continuous = false;
  r.onaudiostart = () => { alive = true; };
  r.onresult = e => {
    if (settled) return;
    alive = true;
    const heard = Array.from(e.results[0], a => a.transcript);
    const orders = heard.map(h => understand(h)).concat(heard.map(h => understand(h, true)));
    let i = orders.findIndex(o => o.type === 'everyone' || (o.type === 'names' && !o.missing.length));
    if (i < 0) i = 0;
    $('callIn').value = cleanCall(heard[i % heard.length]);
    act(orders[i], 300);
  };
  r.onerror = e => {
    if (settled || e.error === 'aborted') return;
    if (e.error === 'no-speech') { say('I didn’t hear a name. Try again, or type it.'); return; }
    if (e.error === 'not-allowed') { finish(); explainBlock(retried === true); return; }
    if (e.error === 'audio-capture') { finish(); say('No microphone was found. Plug one in, or type a name.', 9); return; }
    giveUp(e.error === 'network' ? 'This browser can’t reach its voice service.' : 'Voice calling isn’t available in this browser.');
  };
  r.onend = finish;
  try { r.start(); mic.setAttribute('aria-pressed', 'true'); $('callIn').placeholder = 'Listening…'; }
  catch (err) { giveUp('Voice calling isn’t available in this browser.'); }
}
mic.addEventListener('click', () => {
  if (rec) { rec.stop(); return; }
  if (dictating) { stopDictation(); hush(); return; }
  if (useKeyboard) startDictation(); else listen();
});

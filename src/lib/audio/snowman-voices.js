'use strict';

/* ───────────────────────── snowman voices ─────────────────────────
   The device's own reading voices say "Hi, I'm Ali!". Where there are none (some in-app
   browsers), the snowman hums the greeting instead, and its bubble shows the words. */
const synth = window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null;
const WOMAN_VOICE = /female|woman|samantha|karen|moira|tessa|victoria|allison|\bava\b|susan|serena|\bkate\b|fiona|nicky|catherine|martha|zira|aria|jenny|hazel|heera|sonia|libby|ting-?ting|mei-?jia|sin-?ji|huihui|yaoyao|xiao|kyoko|yuna|lekha|milena|婷婷|美佳|善怡/i;
const MAN_VOICE = /\b(male|man)\b|daniel|\balex\b|\bfred\b|\btom\b|aaron|oliver|rishi|arthur|gordon|david|\bmark\b|\bguy\b|george|\bryan\b|ravi|kangkang|yunxi|yunyang|yunjian|otoya|maged|majed|yuri/i;
const SCRIPTS = [[/[\u3040-\u30ff]/, 'ja-JP'], [/[\uac00-\ud7af]/, 'ko-KR'], [/[\u3400-\u9fff]/, 'zh-CN'], [/[\u0600-\u06ff]/, 'ar-SA'], [/[\u0900-\u097f]/, 'hi-IN'], [/[\u0400-\u04ff]/, 'ru-RU']];
let talking = null, talkId = 0, talkTimer = 0, noVoices = !synth, utter = null, primed = false;
if (synth) synth.getVoices();       // starts loading the list

function voiceFor(s) {
  const script = SCRIPTS.find(([re]) => re.test(s.name)), lang = script ? script[1] : 'en-US', base = lang.slice(0, 2);
  const wanted = s.look === 'woman' ? WOMAN_VOICE : s.look === 'man' ? MAN_VOICE : null;
  // voices on the device come first: online ones do not answer on every network
  const all = synth.getVoices().filter(v => v.lang.slice(0, 2).toLowerCase() === base);
  const local = v => v.lang.replace('_', '-') === lang, known = v => WOMAN_VOICE.test(v.name) || MAN_VOICE.test(v.name);
  const best = list => (wanted && (list.find(v => wanted.test(v.name) && local(v)) || list.find(v => wanted.test(v.name))))
    || list.find(v => v.default && local(v)) || list.find(v => known(v) && local(v)) || list.find(v => v.default) || list.find(known) || null;
  const voice = best(all.filter(v => v.localService)) || best(all);
  const fits = !!(voice && wanted && wanted.test(voice.name));
  return { voice, lang: voice ? voice.lang.replace('_', '-') : lang, pitch: s.look === 'man' ? (fits ? .9 : voice ? .6 : .8) : s.look === 'woman' ? (fits ? 1.15 : 1.35) : 1.45 };
}
function hushVoices() {
  const cutOff = !!talking;
  talkId++; clearTimeout(talkTimer); talking = null;
  if (cutOff && synth) synth.cancel();
  return cutOff;
}
function hum(s) {
  if (!canPlay()) return .8;
  const base = s.look === 'man' ? 150 : s.look === 'woman' ? 290 : 400, t0 = audio.ac.currentTime + .02;
  const beats = [[1.25, .2], [1, .16]].concat(Array.from({ length: clamp(Math.ceil(s.name.length / 3), 1, 4) }, (_, i) => [i % 2 ? 1.1 : 1.4, .2]));
  let t = t0;
  for (const [step, secs] of beats) {
    const o = audio.ac.createOscillator(), f = audio.ac.createBiquadFilter(), g = audio.ac.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(base * step * .92, t); o.frequency.linearRampToValueAtTime(base * step, t + secs * .5);
    f.type = 'bandpass'; f.Q.value = 2.2; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(1100, t + secs * .5); f.frequency.linearRampToValueAtTime(600, t + secs);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.5, t + .03); g.gain.linearRampToValueAtTime(.0001, t + secs);
    o.connect(f); f.connect(g); g.connect(placed(audio, 0, .8)); o.start(t); o.stop(t + secs + .02);
    t += secs + .03;
  }
  return t - t0;
}
// one after another; in a group, the bubble follows whoever is speaking
function introduce(list, wait = 0) {
  const busy = hushVoices();
  if (!soundOn) return;
  const id = talkId, group = list.length > 1, queue = list.slice();
  const next = () => {
    if (id !== talkId) return;
    const s = queue.shift();
    if (!s) return;
    if (!snowmen.includes(s)) { next(); return; }
    talking = s;
    let state = 'waiting';
    const text = `Hi, I'm ${s.name}!`;
    const begin = () => { if (group) s.bubble = { text, t0: T, dur: 3.8 }; };
    const end = () => {
      if (id !== talkId || state === 'done') return;
      state = 'done'; clearTimeout(talkTimer); talking = null;
      if (group) s.bubble = null;
      next();
    };
    const fallBack = () => {
      if (id !== talkId || state !== 'waiting') return;
      state = 'humming'; clearTimeout(talkTimer); begin();
      talkTimer = setTimeout(end, Math.max(hum(s) + .25, group ? 1.1 : 0) * 1000);
    };
    if (noVoices) { fallBack(); return; }
    const v = voiceFor(s), u = utter = new SpeechSynthesisUtterance(/^[A-Z][A-Z' -]{2,}$/.test(s.name) ? `Hi, I'm ${s.name.toLowerCase()}!` : text);
    if (v.voice) u.voice = v.voice;
    u.lang = v.lang; u.pitch = v.pitch; u.rate = 1; u.volume = 1;
    u.onstart = () => {
      if (id !== talkId || state !== 'waiting') return;
      state = 'speaking'; clearTimeout(talkTimer); begin();
      talkTimer = setTimeout(end, 7000);
    };
    u.onend = () => { if (state === 'speaking') end(); else fallBack(); };
    u.onerror = () => { if (state === 'speaking') end(); else fallBack(); };
    // some browsers accept the words and never say them
    talkTimer = setTimeout(() => {
      if (id !== talkId || state !== 'waiting') return;
      if (!synth.getVoices().length) noVoices = true;
      fallBack(); synth.cancel();
    }, 2000);
    synth.speak(u);
  };
  if (busy || wait) talkTimer = setTimeout(next, wait || 80); else next();
}
// phones only let a page speak later if it first spoke during a tap,
// and some computers only list their voices after the first words
function primeVoice() {
  if (primed || !synth || !soundOn) return;
  primed = true;
  if (!synth.speaking) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); }
}
document.addEventListener('click', primeVoice, true);
window.addEventListener('pagehide', hushVoices);

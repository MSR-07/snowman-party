'use strict';

/* ───────────────────────── sounds ─────────────────────────
   Made from noise and tones, so there are no sound files. Browsers only allow sound
   after the first tap or key press, so the audio wakes up then. */
const SOUND_STORE = 'snowman-party.sound';
let soundOn = true, audio = null;
try { soundOn = localStorage.getItem(SOUND_STORE) !== 'off'; } catch (e) { /* storage blocked: sound stays on */ }

function makeAudio(ac) {
  const out = ac.createGain(), limit = ac.createDynamicsCompressor();
  out.gain.value = 1.15;
  limit.threshold.value = -14; limit.ratio.value = 8; limit.attack.value = .004; limit.release.value = .25;
  // a soft ceiling: however busy the sky is, the sound rounds off below full volume
  const trim = ac.createGain(), ceiling = ac.createWaveShaper();
  trim.gain.value = .45;
  ceiling.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 1.6) * .9);
  out.connect(limit); limit.connect(trim); trim.connect(ceiling); ceiling.connect(ac.destination);
  const rate = ac.sampleRate;
  const buffer = (secs, fill) => { const b = ac.createBuffer(1, Math.ceil(secs * rate), rate); fill(b.getChannelData(0)); return b; };
  const noise = buffer(2, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
  // crackle: tiny snaps that thin out as the sparks fade
  const crackles = [0, 1, 2].map(() => buffer(1.5, d => {
    for (let n = 0; n < 75; n++) {
      const u = Math.random() ** 1.5, at = Math.floor(u * (d.length - 700)), loud = (1 - u) * rand(.25, 1), len = rand(60, 380);
      for (let i = 0; i < len; i++) d[at + i] += (Math.random() * 2 - 1) * loud * Math.exp(-i / len * 5);
    }
  }));
  return { ac, out, noise, crackles };
}
function placed(a, pan, level) {
  const g = a.ac.createGain(); g.gain.value = level;
  if (a.ac.createStereoPanner) { const p = a.ac.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(a.out); }
  else g.connect(a.out);
  return g;
}
function playLaunch(a, t, pan, level) {
  const { ac } = a, to = placed(a, pan, level), o = ac.createOscillator(), g = ac.createGain(), top = rand(1250, 1750);
  o.type = 'sine'; o.frequency.setValueAtTime(rand(420, 560), t); o.frequency.exponentialRampToValueAtTime(top, t + .92);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.085, t + .12); g.gain.linearRampToValueAtTime(.05, t + .7); g.gain.linearRampToValueAtTime(.0001, t + .98);
  o.connect(g); g.connect(to); o.start(t); o.stop(t + 1);
  const n = ac.createBufferSource(), f = ac.createBiquadFilter(), h = ac.createGain();
  n.buffer = a.noise; f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(2600, t + .9);
  h.gain.setValueAtTime(.0001, t); h.gain.linearRampToValueAtTime(.11, t + .1); h.gain.linearRampToValueAtTime(.0001, t + .95);
  n.connect(f); f.connect(h); h.connect(to); n.start(t, rand(0, .9)); n.stop(t + 1);
}
function playBurst(a, t, pan, level) {
  const { ac } = a, to = placed(a, pan, level), size = rand(.8, 1.2);
  // the thump
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(125 / size, t); o.frequency.exponentialRampToValueAtTime(36, t + .5);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.95, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + .75 * size);
  o.connect(g); g.connect(to); o.start(t); o.stop(t + 1);
  // the boom rolling away
  const n = ac.createBufferSource(), f = ac.createBiquadFilter(), h = ac.createGain();
  n.buffer = a.noise; f.type = 'lowpass'; f.frequency.setValueAtTime(2200, t); f.frequency.exponentialRampToValueAtTime(160, t + .9);
  h.gain.setValueAtTime(.0001, t); h.gain.linearRampToValueAtTime(.8, t + .01); h.gain.exponentialRampToValueAtTime(.14, t + .3); h.gain.exponentialRampToValueAtTime(.002, t + 1.35 * size);
  n.connect(f); f.connect(h); h.connect(to); n.start(t, rand(0, .3)); n.stop(t + 1.65);
  // the sparkle
  const c = ac.createBufferSource(), hp = ac.createBiquadFilter(), cg = ac.createGain();
  c.buffer = pick(a.crackles); c.playbackRate.value = rand(.85, 1.2); hp.type = 'highpass'; hp.frequency.value = 1900; cg.gain.value = 1.1;
  c.connect(hp); hp.connect(cg); cg.connect(to); c.start(t + .2);
}
function wakeAudio() {
  if (!soundOn) return;
  try {
    if (!audio) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; audio = makeAudio(new AC()); }
    if (audio.ac.state !== 'running') { const r = audio.ac.resume(); if (r && r.catch) r.catch(() => {}); }
  } catch (e) { audio = null; }
}
// stay quiet while someone is speaking a name into the microphone
const canPlay = () => soundOn && audio && audio.ac.state === 'running' && !rec && !dictating;

function playBell(a, t, freq, level, secs) {
  const { ac } = a, to = placed(a, 0, level);
  [[1, 1], [2, .5], [2.76, .28], [5.4, .12]].forEach(([ratio, loud]) => {
    const o = ac.createOscillator(), g = ac.createGain(), end = t + secs / Math.sqrt(ratio);
    o.type = 'sine'; o.frequency.value = freq * ratio;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(loud, t + .006); g.gain.exponentialRampToValueAtTime(.0001, end);
    o.connect(g); g.connect(to); o.start(t); o.stop(end + .05);
  });
}
// one bell a second from 10, climbing for 3, 2, 1, then a peal at midnight
function countSound(n) {
  if (!canPlay()) return;
  const t = audio.ac.currentTime + .01;
  if (n > 3) playBell(audio, t, 523.25, .5, .7);
  else if (n) playBell(audio, t, [783.99, 698.46, 659.25][n - 1], .4, .85);
  else [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) => playBell(audio, t + i * .16, f, .32, i > 3 ? 2.6 : 1.8));
}

function fireworkSound(kind, x) {
  if (!canPlay()) return;
  const pan = clamp(x / W * 2 - 1, -1, 1) * .7, level = (wall() - phaseStart < INTRO ? 1 : .4) * (talking ? .4 : 1) * rand(.75, 1);
  (kind === 'launch' ? playLaunch : playBurst)(audio, audio.ac.currentTime + .01, pan, level);
}
function setSound(on) {
  soundOn = on;
  try { localStorage.setItem(SOUND_STORE, on ? 'on' : 'off'); } catch (e) { /* only lasts for this visit */ }
  showSound();
  if (on) { wakeAudio(); if (audio) playBurst(audio, audio.ac.currentTime + .08, 0, .7); }
  else { hushVoices(); if (audio) { audio.ac.close(); audio = null; } }
}
const showSound = () => { $('soundBtn').setAttribute('aria-pressed', String(soundOn)); $('soundBtn').textContent = `Sounds: ${soundOn ? 'on' : 'off'}`; };
$('soundBtn').addEventListener('click', () => setSound(!soundOn));
for (const type of ['pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(type, wakeAudio, true);
document.addEventListener('visibilitychange', () => { if (document.hidden) hushVoices(); if (audio) { if (document.hidden) audio.ac.suspend(); else wakeAudio(); } });
showSound();

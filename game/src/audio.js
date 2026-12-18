// Synthesised sound for Kentongan Clash: no audio files, everything is WebAudio.
// The star is the kentongan itself — a hollow wooden log drum, struck with a
// short filtered burst plus a woody body tone, pitched up as the alarm climbs.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone({ freq = 440, end = null, type = 'sine', gain = 0.15, attack = 0.005, decay = 0.25, delay = 0 }) {
  const ac = audio();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (end) osc.frequency.exponentialRampToValueAtTime(Math.max(30, end), t0 + decay);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + decay + 0.05);
}

function noiseBurst({ gain = 0.12, decay = 0.08, delay = 0, freq = 1800 }) {
  const ac = audio();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const length = Math.max(1, Math.floor(ac.sampleRate * decay));
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = 1.1;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

// One strike of the kentongan log drum. `step` is the alarm count: the drum
// sounds keener with every beat, so the table can hear the village waking.
export function kentonganBeat(step = 0, delay = 0) {
  const base = 210 + step * 16;
  tone({ freq: base, end: base * 0.62, type: 'triangle', gain: 0.34, decay: 0.32, delay });
  tone({ freq: base * 2.76, end: base * 2.1, type: 'sine', gain: 0.12, decay: 0.14, delay });
  noiseBurst({ gain: 0.16, decay: 0.045, delay, freq: 2600 });
}

export function cardPlay() {
  noiseBurst({ gain: 0.08, decay: 0.12, freq: 900 });
  tone({ freq: 520, end: 760, type: 'triangle', gain: 0.06, decay: 0.12 });
}

export function cardDraw() {
  noiseBurst({ gain: 0.05, decay: 0.09, freq: 1400 });
}

export function hitSound(heavy = false) {
  tone({ freq: heavy ? 150 : 190, end: 60, type: 'sawtooth', gain: heavy ? 0.22 : 0.14, decay: 0.22 });
  noiseBurst({ gain: 0.14, decay: 0.1, freq: 700 });
}

export function blockSound() {
  tone({ freq: 340, end: 300, type: 'square', gain: 0.05, decay: 0.12 });
  tone({ freq: 680, type: 'sine', gain: 0.07, decay: 0.18 });
}

export function healSound() {
  [523, 659, 784].forEach((f, i) => tone({ freq: f, type: 'sine', gain: 0.09, decay: 0.35, delay: i * 0.09 }));
}

export function shoutSound() {
  tone({ freq: 392, end: 784, type: 'sawtooth', gain: 0.1, decay: 0.4 });
  tone({ freq: 587, end: 1175, type: 'triangle', gain: 0.12, decay: 0.4, delay: 0.05 });
  for (let i = 0; i < 5; i++) kentonganBeat(8 + i, 0.08 * i);
}

export function villageWakes() {
  for (let i = 0; i < 11; i++) kentonganBeat(i, i * 0.09);
  [262, 330, 392, 523].forEach((f, i) => tone({ freq: f, type: 'triangle', gain: 0.1, decay: 0.8, delay: 0.9 + i * 0.12 }));
}

export function winSound() {
  [392, 523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, type: 'triangle', gain: 0.13, decay: 0.7, delay: i * 0.14 }));
  for (let i = 0; i < 6; i++) kentonganBeat(5 + i, 0.7 + i * 0.11);
}

export function loseSound() {
  [330, 262, 196, 147].forEach((f, i) => tone({ freq: f, end: f * 0.94, type: 'triangle', gain: 0.12, decay: 0.8, delay: i * 0.24 }));
  kentonganBeat(0, 1.1);
}

export function uiClick() {
  tone({ freq: 660, type: 'triangle', gain: 0.07, decay: 0.09 });
}

export function deniedSound() {
  tone({ freq: 160, end: 120, type: 'square', gain: 0.06, decay: 0.16 });
}

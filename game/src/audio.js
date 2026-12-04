// audio.js — every sound is a WebAudio oscillator: no audio files, no
// network, just tones shaped into thrust, pings and fanfares.

let ctx = null;
let master = null;
let thrustNode = null;

function ensureAudio() {
  if (ctx) return true;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return false;
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.25;
    master.connect(ctx.destination);
    return true;
  } catch {
    return false;
  }
}

// Call from any user gesture so the browser unlocks sound.
export function unlockAudio() {
  if (ensureAudio() && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

// A short tone with a pitch slide and a fade.
function blip(freqFrom, freqTo, seconds, type, volume) {
  if (!ensureAudio()) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), now + seconds);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  osc.connect(gain);
  gain.connect(master);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

export function playScanTick() {
  blip(880, 1320, 0.12, 'sine', 0.18);
}

export function playDiscovery() {
  // A little rising fanfare: three notes, then a bright chime.
  if (!ensureAudio()) return;
  const notes = [523, 659, 784, 1046];
  notes.forEach((freq, i) => {
    setTimeout(() => blip(freq, freq, 0.35, 'triangle', 0.3), i * 110);
  });
  setTimeout(() => blip(1568, 2093, 0.5, 'sine', 0.2), 460);
}

export function playFuelPickup() {
  blip(440, 880, 0.25, 'square', 0.15);
}

export function playRefuel() {
  blip(330, 660, 0.4, 'sine', 0.25);
}

export function playDenied() {
  blip(180, 120, 0.2, 'sawtooth', 0.15);
}

export function playComplete() {
  if (!ensureAudio()) return;
  const notes = [523, 659, 784, 1046, 1318];
  notes.forEach((freq, i) => {
    setTimeout(() => blip(freq, freq, 0.4, 'triangle', 0.3), i * 130);
  });
}

// Continuous engine hum while thrusting; silent otherwise.
export function setThrustSound(on) {
  if (!ensureAudio()) return;
  if (on && !thrustNode) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 70;
    gain.gain.value = 0.06;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 300;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    osc.start();
    thrustNode = { osc, gain };
  } else if (!on && thrustNode) {
    const node = thrustNode;
    thrustNode = null;
    node.gain.gain.setValueAtTime(node.gain.gain.value, ctx.currentTime);
    node.gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
    setTimeout(() => { try { node.osc.stop(); } catch { /* already stopped */ } }, 200);
  }
}

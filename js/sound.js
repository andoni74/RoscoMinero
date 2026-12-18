// Sonidos sintetizados con Web Audio: hierro, picos y aire de galería. Sin archivos.

import { load, store } from './storage.js';

let context = null;
let master = null;
let enabled = load('sonido', 'on') === 'on';

/** Los navegadores solo dejan sonar tras un toque: se llama en el primero. */
export function unlock() {
  if (!context) {
    const Audio = window.AudioContext ?? window.webkitAudioContext;
    if (!Audio) return;
    context = new Audio();
    master = context.createGain();
    master.gain.value = 0.5;
    master.connect(context.destination);
  }
  if (context.state === 'suspended') context.resume();
}

export const isEnabled = () => enabled;

export function setEnabled(value) {
  enabled = value;
  store('sonido', value ? 'on' : 'off');
}

function envelope(volume, start, attack, length) {
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  gain.connect(master);
  return gain;
}

function tone({ from, to = from, at = 0, length = 0.2, type = 'sine', volume = 0.3 }) {
  const start = context.currentTime + at;
  const oscillator = context.createOscillator();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, start);
  oscillator.frequency.exponentialRampToValueAtTime(to, start + length);
  oscillator.connect(envelope(volume, start, 0.006, length));
  oscillator.start(start);
  oscillator.stop(start + length + 0.02);
}

function air({ at = 0, length = 0.25, from = 800, to = 2400, volume = 0.3, q = 1.2 }) {
  const start = context.currentTime + at;
  const frames = Math.ceil(context.sampleRate * length);
  const buffer = context.createBuffer(1, frames, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, start);
  filter.frequency.exponentialRampToValueAtTime(to, start + length);
  source.connect(filter).connect(envelope(volume, start, length * 0.25, length));
  source.start(start);
}

/** Golpe metálico: parciales desafinados entre sí, como un pico contra el hierro. */
function strike(base, at = 0, volume = 0.22, length = 0.55) {
  [[1, 1], [2.76, 0.55], [5.4, 0.3], [8.93, 0.14]].forEach(([ratio, level]) => {
    tone({ from: base * ratio, at, length: length / Math.sqrt(ratio), volume: volume * level });
  });
}

const SOUNDS = {
  key: () => tone({ from: 1500, to: 700, length: 0.035, type: 'triangle', volume: 0.1 }),
  lamp: () => tone({ from: 900, to: 1300, length: 0.05, type: 'triangle', volume: 0.06 }),
  count: () => strike(330, 0, 0.2, 0.35),
  go: () => { strike(494, 0, 0.24); strike(740, 0.09, 0.2, 0.7); },
  correct: () => { strike(587, 0); strike(880, 0.1, 0.24, 0.8); },
  wrong: () => {
    tone({ from: 150, to: 48, length: 0.42, type: 'sawtooth', volume: 0.2 });
    air({ length: 0.22, from: 420, to: 110, volume: 0.5, q: 0.7 });
  },
  pass: () => air({ length: 0.3, from: 500, to: 3200, volume: 0.35, q: 2.2 }),
  tick: () => tone({ from: 1050, to: 950, length: 0.05, type: 'square', volume: 0.07 }),
  over: () => [0, 0.42, 0.84].forEach((at) => strike(196, at, 0.3, 1.5)),
  victory: () => [392, 494, 587, 784, 740, 988].forEach((note, i) => strike(note, i * 0.14, 0.2, 1.1)),
};

export function play(name) {
  if (!enabled || !context || context.state !== 'running') return;
  SOUNDS[name]();
}

export function buzz(pattern) {
  if (enabled) navigator.vibrate?.(pattern);
}
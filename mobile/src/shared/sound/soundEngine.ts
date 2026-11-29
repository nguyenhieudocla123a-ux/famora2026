/**
 * UI sounds & gentle warm background music synthesized on the device (react-native-audio-api, Web Audio API)
 * — no external audio files, zero licence issues, deterministic output.
 *
 *   trong    bronze drum strike (ngày giỗ, ngày lễ)
 *   mo       wooden-fish tap (calendar selections)
 *   chuong   temple bell (reminders)
 *   chime    bright three-note bell arpeggio (birthdays, weddings)
 *   tear     paper tear (tear-off calendar)
 *   tap      soft tactile wooden droplet click (buttons, switches, segments)
 *   tab      warm marimba pop (tab bar switches)
 *   success  gentle two-note ascending chime
 *   bgm      16-second seamless warm pentatonic piano/pad family loop
 */
import { AudioBuffer, AudioBufferSourceNode, AudioContext } from 'react-native-audio-api';

export type SoundName = 'trong' | 'mo' | 'chuong' | 'chime' | 'tear' | 'tap' | 'tab' | 'success';

const RATE = 44100;
let ctx: AudioContext | null = null;
const cache = new Map<SoundName, AudioBuffer>();
let bgmBuffer: AudioBuffer | null = null;
let bgmSource: AudioBufferSourceNode | null = null;
let enabled = true;
let musicWanted = false;

/** Deterministic pseudo-random numbers so a sound is identical on every play. */
function seeded(seed: number) {
  const M = 4294967296;
  let s = seed % M;
  return () => {
    s = (s * 1664525 + 1013904223) % M;
    return s / M;
  };
}

function env(t: number, attack: number, decay: number) {
  const e = Math.exp(-t / decay);
  return t < attack ? (e * t) / attack : e;
}

type Synth = (t: number, i: number, rand: () => number) => number;

function render(seconds: number, synth: Synth, peak: number, seed = 7): AudioBuffer {
  const audio = getContext();
  const n = Math.floor(seconds * RATE);
  const buffer = audio.createBuffer(1, n, RATE);
  const data = buffer.getChannelData(0);
  const rand = seeded(seed);
  let max = 1e-9;
  for (let i = 0; i < n; i++) {
    data[i] = synth(i / RATE, i, rand);
    max = Math.max(max, Math.abs(data[i]));
  }
  const fade = Math.floor(0.08 * RATE);
  for (let i = 0; i < n; i++) {
    const tail = i > n - fade ? ((n - i) / fade) ** 2 : 1;
    data[i] = (data[i] / max) * peak * tail;
  }
  return buffer;
}

const recipes: Record<SoundName, () => AudioBuffer> = {
  trong: () => {
    const f0 = 68;
    const partials: [number, number, number][] = [[2.31, 0.35, 0.55], [3.62, 0.22, 0.38], [5.07, 0.14, 0.25], [6.83, 0.08, 0.18]];
    let phase = 0;
    let noise = 0;
    return render(2.4, (t, _i, rand) => {
      phase += (2 * Math.PI * f0 * (1 + 0.35 * Math.exp(-t / 0.05))) / RATE;
      let x = Math.sin(phase) * env(t, 0.004, 0.9);
      for (const [r, a, d] of partials) {
        x += a * Math.sin(2 * Math.PI * f0 * r * t + r) * env(t, 0.002, d);
      }
      noise = noise * 0.9 + (rand() * 2 - 1) * 0.1;
      return x + 0.35 * noise * env(t, 0.001, 0.02);
    }, 0.8);
  },
  mo: () =>
    render(0.3, (t, _i, rand) =>
      Math.sin(2 * Math.PI * 820 * t) * env(t, 0.0008, 0.035) +
      0.6 * Math.sin(2 * Math.PI * 1340 * t) * env(t, 0.0008, 0.02) +
      0.25 * (rand() * 2 - 1) * env(t, 0.0005, 0.004), 0.55),
  chuong: () => {
    const f = 660;
    const partials: [number, number, number][] = [[0.5, 0.35, 1.6], [1, 0.6, 1.2], [1.19, 0.45, 0.9], [1.5, 0.25, 0.7], [2, 0.5, 0.8], [2.51, 0.2, 0.45]];
    return render(2.8, t => partials.reduce((x, [r, a, d]) => x + a * Math.sin(2 * Math.PI * f * r * t) * env(t, 0.003, d), 0), 0.6);
  },
  chime: () => {
    const notes = [880, 1108.7, 1318.5];
    return render(2.2, t =>
      notes.reduce((x, f, k) => {
        const tk = t - k * 0.12;
        if (tk < 0) {
          return x;
        }
        return x + (Math.sin(2 * Math.PI * f * tk) + 0.3 * Math.sin(2 * Math.PI * f * 2.76 * tk)) * env(tk, 0.002, 0.6);
      }, 0), 0.5);
  },
  tear: () => {
    let lp = 0;
    let hp = 0;
    let prev = 0;
    return render(0.42, (t, _i, rand) => {
      const swell = Math.sin(Math.min(1, t / 0.42) * Math.PI);
      const grain = rand() < 0.08 ? 1 : 0.25;
      const n = (rand() * 2 - 1) * grain * swell;
      lp = lp * 0.55 + n * 0.45;
      hp = 0.9 * (hp + lp - prev);
      prev = lp;
      return hp;
    }, 0.5, 11);
  },
  tap: () => {
    let phase = 0;
    return render(0.05, t => {
      const freq = 580 - 200 * (t / 0.05);
      phase += (2 * Math.PI * freq) / RATE;
      return Math.sin(phase) * env(t, 0.001, 0.012);
    }, 0.36);
  },
  tab: () =>
    render(0.08, t =>
      (Math.sin(2 * Math.PI * 740 * t) + 0.28 * Math.sin(2 * Math.PI * 1480 * t)) * env(t, 0.0015, 0.022), 0.34),
  success: () => {
    const notes = [523.25, 783.99]; // C5 -> G5 warm fifth
    return render(0.65, t =>
      notes.reduce((x, f, k) => {
        const tk = t - k * 0.09;
        return tk < 0 ? x : x + (Math.sin(2 * Math.PI * f * tk) + 0.2 * Math.sin(2 * Math.PI * f * 2 * tk)) * env(tk, 0.003, 0.18);
      }, 0), 0.4);
  },
};

/**
 * Renders a 16-second seamless loop of gentle C-major pentatonic felt piano + warm pad chords
 * (C -> Am -> F -> G), tuned so t=0 and t=16 wrap smoothly with zero click.
 */
function buildBgmBuffer(): AudioBuffer {
  const duration = 16;
  const audio = getContext();
  const n = Math.floor(duration * RATE);
  const buffer = audio.createBuffer(1, n, RATE);
  const data = buffer.getChannelData(0);

  // [startSec, freqHz] — C major pentatonic (C, D, E, G, A)
  const melody: [number, number][] = [
    [0.0, 523.25], [1.0, 659.25], [2.0, 783.99], [3.0, 659.25],
    [4.0, 587.33], [5.0, 659.25], [6.0, 880.0], [7.0, 783.99],
    [8.0, 659.25], [9.0, 783.99], [10.0, 880.0], [11.0, 1046.5],
    [12.0, 880.0], [13.0, 783.99], [14.0, 659.25], [15.0, 587.33],
  ];

  // Warm sustained 4-second pad chords: [startSec, rootHz, fifthHz, thirdHz]
  const pads: [number, number, number, number][] = [
    [0, 130.81, 196.0, 329.63],   // C3 + G3 + E4
    [4, 110.0, 164.81, 261.63],   // A2 + E3 + C4
    [8, 174.61, 261.63, 329.63],  // F3 + C4 + E4
    [12, 196.0, 293.66, 392.0],   // G3 + D4 + G4
  ];

  for (const [start, freq] of melody) {
    const startIdx = Math.floor(start * RATE);
    const lenIdx = Math.min(n - startIdx, Math.floor(2.6 * RATE));
    for (let j = 0; j < lenIdx; j++) {
      const t = j / RATE;
      const e = env(t, 0.03, 0.85);
      const tone =
        Math.sin(2 * Math.PI * freq * t) +
        0.24 * Math.sin(2 * Math.PI * freq * 2 * t) +
        0.06 * Math.sin(2 * Math.PI * freq * 3 * t);
      data[startIdx + j] += tone * e * 0.24;
    }
  }

  for (const [start, f1, f2, f3] of pads) {
    const startIdx = Math.floor(start * RATE);
    const lenIdx = Math.min(n - startIdx, Math.floor(4.0 * RATE));
    for (let j = 0; j < lenIdx; j++) {
      const t = j / RATE;
      // Smooth sine arch over 4 seconds so chord transitions never click
      const arch = Math.sin((Math.PI * t) / 4.0);
      const pad =
        0.5 * Math.sin(2 * Math.PI * f1 * t) +
        0.35 * Math.sin(2 * Math.PI * f2 * t) +
        0.25 * Math.sin(2 * Math.PI * f3 * t);
      data[startIdx + j] += pad * arch * 0.14;
    }
  }

  let max = 1e-9;
  for (let i = 0; i < n; i++) {
    max = Math.max(max, Math.abs(data[i]));
  }
  for (let i = 0; i < n; i++) {
    data[i] = (data[i] / max) * 0.45;
  }
  return buffer;
}

function getContext(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext({ sampleRate: RATE });
  }
  return ctx;
}

export function setSoundEnabled(on: boolean) {
  enabled = on;
  if (!on) {
    stopMusicInternal();
  } else if (musicWanted) {
    startMusicInternal();
  }
}

export function isSoundEnabled() {
  return enabled;
}

export function setMusicEnabled(on: boolean) {
  musicWanted = on;
  if (on && enabled) {
    startMusicInternal();
  } else {
    stopMusicInternal();
  }
}

function startMusicInternal(volume = 0.2) {
  if (!enabled || bgmSource) {
    return;
  }
  try {
    const audio = getContext();
    if (!bgmBuffer) {
      bgmBuffer = buildBgmBuffer();
    }
    const source = audio.createBufferSource();
    source.buffer = bgmBuffer;
    source.loop = true;
    const gain = audio.createGain();
    gain.gain.value = volume;
    source.connect(gain);
    gain.connect(audio.destination);
    source.start();
    bgmSource = source;
  } catch (e) {
    if (__DEV__) {
      console.warn('music failed', e);
    }
  }
}

function stopMusicInternal() {
  if (!bgmSource) {
    return;
  }
  try {
    bgmSource.stop();
  } catch {
    // ignore if already stopped
  } finally {
    bgmSource = null;
  }
}

export function playSound(name: SoundName, volume = 1) {
  if (!enabled) {
    return;
  }
  try {
    const audio = getContext();
    let buffer = cache.get(name);
    if (!buffer) {
      buffer = recipes[name]();
      cache.set(name, buffer);
    }
    const source = audio.createBufferSource();
    source.buffer = buffer;
    const gain = audio.createGain();
    gain.gain.value = volume;
    source.connect(gain);
    gain.connect(audio.destination);
    source.start();
  } catch (e) {
    if (__DEV__) {
      console.warn('sound failed', e);
    }
  }
}

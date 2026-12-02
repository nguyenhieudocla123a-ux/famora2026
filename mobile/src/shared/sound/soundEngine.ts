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
 *   splash   1.7-second warm pentatonic intro chord & chime for app launch
 */
import { AppState, NativeModules, Platform } from 'react-native';

interface BackgroundMusicNative {
  setEnabled(enabled: boolean): void;
  setVoiceDucking(ducked: boolean): void;
}

const bgmNative = NativeModules.BackgroundMusic as BackgroundMusicNative | undefined;
import {
  AudioContext,
  type AudioBuffer,
  type AudioBufferSourceNode,
  type GainNode,
} from 'react-native-audio-api';

export type SoundName = 'trong' | 'mo' | 'chuong' | 'chime' | 'tear' | 'tap' | 'tab' | 'success' | 'splash';

const TARGET_RATE = 48000;
let ctx: AudioContext | null = null;
const cache = new Map<SoundName, AudioBuffer>();
let enabled = true;
let appStateSubscribed = false;

/**
 * CRITICAL: In react-native-audio-api v1.0.1, HostNode::~HostNode() calls graph_->removeNode(node_)
 * as soon as Hermes garbage-collects the JS AudioNode wrapper. Keeping active voices in this Set
 * until playback finishes prevents Hermes GC from tearing nodes out of the audio graph mid-sound.
 */
const activeVoices = new Set<{ source: AudioBufferSourceNode; gain: GainNode }>();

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

type Synth = (t: number, i: number, rand: () => number, rate: number) => number;

function render(seconds: number, synth: Synth, peak: number, seed = 7): AudioBuffer {
  const audio = getContext();
  const rate = audio.sampleRate || TARGET_RATE;
  const n = Math.floor(seconds * rate);
  const buffer = audio.createBuffer(2, n, rate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);
  const rand = seeded(seed);
  let max = 1e-9;
  for (let i = 0; i < n; i++) {
    left[i] = synth(i / rate, i, rand, rate);
    max = Math.max(max, Math.abs(left[i]));
  }
  const fade = Math.max(1, Math.min(Math.floor(0.08 * rate), Math.floor(n * 0.2)));
  for (let i = 0; i < n; i++) {
    const tail = i > n - fade ? ((n - i) / fade) ** 2 : 1;
    const sample = (left[i] / max) * peak * tail;
    left[i] = sample;
    right[i] = sample;
  }
  return buffer;
}

const recipes: Record<SoundName, () => AudioBuffer> = {
  trong: () => {
    const f0 = 68;
    const partials: [number, number, number][] = [[2.31, 0.35, 0.55], [3.62, 0.22, 0.38], [5.07, 0.14, 0.25], [6.83, 0.08, 0.18]];
    let phase = 0;
    let noise = 0;
    return render(2.4, (t, _i, rand, rate) => {
      phase += (2 * Math.PI * f0 * (1 + 0.35 * Math.exp(-t / 0.05))) / rate;
      let x = Math.sin(phase) * env(t, 0.004, 0.9);
      for (const [r, a, d] of partials) {
        x += a * Math.sin(2 * Math.PI * f0 * r * t + r) * env(t, 0.002, d);
      }
      noise = noise * 0.9 + (rand() * 2 - 1) * 0.1;
      return x + 0.35 * noise * env(t, 0.001, 0.02);
    }, 0.9);
  },
  mo: () =>
    render(0.28, (t, _i, rand) =>
      Math.sin(2 * Math.PI * 820 * t) * env(t, 0.0008, 0.042) +
      0.6 * Math.sin(2 * Math.PI * 1340 * t) * env(t, 0.0008, 0.025) +
      0.25 * (rand() * 2 - 1) * env(t, 0.0005, 0.004), 0.8),
  chuong: () => {
    const f = 660;
    const partials: [number, number, number][] = [[0.5, 0.35, 1.6], [1, 0.6, 1.2], [1.19, 0.45, 0.9], [1.5, 0.25, 0.7], [2, 0.5, 0.8], [2.51, 0.2, 0.45]];
    return render(2.8, t => partials.reduce((x, [r, a, d]) => x + a * Math.sin(2 * Math.PI * f * r * t) * env(t, 0.003, d), 0), 0.78);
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
      }, 0), 0.72);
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
    }, 0.75, 11);
  },
  tap: () => {
    let phase = 0;
    return render(0.11, (t, _i, _rand, rate) => {
      const freq = 860 - 320 * (t / 0.11);
      phase += (2 * Math.PI * freq) / rate;
      return (Math.sin(phase) + 0.42 * Math.sin(phase * 1.94)) * env(t, 0.0012, 0.036);
    }, 0.9);
  },
  tab: () =>
    render(0.13, t =>
      (Math.sin(2 * Math.PI * 780 * t) + 0.42 * Math.sin(2 * Math.PI * 1560 * t)) * env(t, 0.0015, 0.042), 0.88),
  success: () => {
    const notes = [523.25, 783.99];
    return render(0.65, t =>
      notes.reduce((x, f, k) => {
        const tk = t - k * 0.09;
        return tk < 0 ? x : x + (Math.sin(2 * Math.PI * f * tk) + 0.2 * Math.sin(2 * Math.PI * f * 2 * tk)) * env(tk, 0.003, 0.18);
      }, 0), 0.78);
  },
  splash: () => {
    const chimeNotes = [523.25, 659.25, 783.99, 1046.5];
    return render(1.75, t => {
      const pad =
        (0.45 * Math.sin(2 * Math.PI * 261.63 * t) +
          0.32 * Math.sin(2 * Math.PI * 392.0 * t)) *
        env(t, 0.08, 0.72);
      const arp = chimeNotes.reduce((acc, f, k) => {
        const tk = t - k * 0.14;
        if (tk < 0) {
          return acc;
        }
        return (
          acc +
          (Math.sin(2 * Math.PI * f * tk) + 0.25 * Math.sin(2 * Math.PI * f * 2 * tk)) *
            env(tk, 0.004, 0.48)
        );
      }, 0);
      return pad * 0.5 + arp * 0.42;
    }, 0.75);
  },
};

function ensureAppStateListener() {
  if (appStateSubscribed) {
    return;
  }
  appStateSubscribed = true;
  AppState.addEventListener('change', nextState => {
    if (nextState === 'active' && ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  });
}

function getContext(): AudioContext {
  ensureAppStateListener();
  if (ctx && ctx.state === 'closed') {
    ctx = null;
    cache.clear();
    activeVoices.clear();
  }
  if (!ctx) {
    const created = new AudioContext({ sampleRate: TARGET_RATE });
    created.onerror = () => {
      ctx = null;
      cache.clear();
      activeVoices.clear();
    };
    ctx = created;
  }
  return ctx;
}

export function setSoundEnabled(on: boolean) {
  enabled = on;
  if (Platform.OS === 'android') {
    bgmNative?.setEnabled(on);
  }
}

export function setVoiceDucking(ducked: boolean) {
  if (Platform.OS === 'android') {
    bgmNative?.setVoiceDucking(ducked);
  }
}

export function isSoundEnabled() {
  return enabled;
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
    const resolvedBuffer = buffer;
    const trigger = () => {
      try {
        const source = audio.createBufferSource();
        source.buffer = resolvedBuffer;
        const gain = audio.createGain();
        gain.gain.value = volume;
        source.connect(gain);
        gain.connect(audio.destination);

        const voice = { source, gain };
        activeVoices.add(voice);

        const cleanup = () => {
          if (!activeVoices.delete(voice)) {
            return;
          }
          try {
            source.disconnect();
            gain.disconnect();
          } catch {
            // already detached
          }
        };

        const ttlMs = Math.ceil((resolvedBuffer.duration || 0.2) * 1000) + 250;
        const timer = setTimeout(cleanup, ttlMs);
        (timer as unknown as { unref?: () => void })?.unref?.();

        source.start(audio.currentTime || 0);
      } catch {
        // ignore transient native audio focus hiccups
      }
    };
    if (audio.state === 'suspended') {
      audio
        .resume()
        .then(trigger)
        .catch(trigger);
    } else {
      trigger();
    }
  } catch (e) {
    if (__DEV__) {
      console.warn('sound failed', e);
    }
  }
}

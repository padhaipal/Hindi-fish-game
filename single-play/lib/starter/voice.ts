// ---------------------------------------------------------------------------
// STARTER VOICE — play a recording if it exists, else speak the same text
// with the phone's Hindi text-to-speech. Every call fires `onEnd` exactly once
// (with safety timeouts) so a game never waits forever on audio.
// ---------------------------------------------------------------------------
import { INSTRUCTIONS } from "./content";

let current: HTMLAudioElement | null = null;
const missing = new Set<string>(); // recordings we know aren't there

function synth(): SpeechSynthesis | null {
  if (typeof window === "undefined") return null;
  return window.speechSynthesis ?? null;
}

function hindiVoice(): SpeechSynthesisVoice | null {
  const s = synth();
  if (!s) return null;
  const vs = s.getVoices();
  return vs.find((v) => v.lang === "hi-IN") ?? vs.find((v) => v.lang.startsWith("hi")) ?? vs.find((v) => v.lang === "en-IN") ?? null;
}

export function stopVoice(): void {
  try {
    current?.pause();
  } catch {
    /* ignore */
  }
  current = null;
  try {
    synth()?.cancel();
  } catch {
    /* ignore */
  }
}

// Call from the first tap: unlocks audio + loads the TTS voice list.
export function primeVoice(): void {
  const s = synth();
  if (!s) return;
  try {
    s.getVoices();
    const u = new SpeechSynthesisUtterance(" ");
    u.volume = 0;
    s.speak(u);
  } catch {
    /* ignore */
  }
}

export function speak(text: string, onEnd?: () => void, rate = 0.85): void {
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    onEnd?.();
  };
  const s = synth();
  if (!s) {
    window.setTimeout(finish, 400);
    return;
  }
  try {
    s.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "hi-IN";
    const v = hindiVoice();
    if (v) u.voice = v;
    u.rate = rate;
    u.onend = finish;
    u.onerror = finish;
    window.setTimeout(finish, 1200 + text.length * 110);
    s.speak(u);
  } catch {
    window.setTimeout(finish, 400);
  }
}

// Play `src`; if it's missing or fails, speak `text` instead.
export function say(src: string | null, text: string, onEnd?: () => void): void {
  stopVoice();
  if (typeof window === "undefined") return;
  if (!src || missing.has(src)) {
    speak(text, onEnd);
    return;
  }
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    onEnd?.();
  };
  const fallback = () => {
    if (done) return;
    missing.add(src);
    if (current === el) current = null;
    speak(text, finish);
  };
  const el = new Audio(src);
  current = el;
  el.onended = finish;
  el.onerror = fallback;
  el.play().catch(fallback);
  window.setTimeout(() => {
    if (!done && el.paused && el.currentTime === 0) fallback();
  }, 2500);
  window.setTimeout(finish, 12000);
}

export function sayInstruction(key: string, onEnd?: () => void): void {
  say(`/audio/starter/${key}.mp3`, INSTRUCTIONS[key] ?? "", onEnd);
}

export function sayLetter(id: string, char: string, onEnd?: () => void): void {
  say(`/audio/letters/${id}.mp3`, char, onEnd);
}

export function sayWord(word: string, file?: string, onEnd?: () => void): void {
  say(file ? `/audio/words/${file}.mp3` : null, word, onEnd);
}

// Short synthesized feedback tones (no files needed).
let ctx: AudioContext | null = null;
function tone(f0: number, f1: number, dur: number, type: OscillatorType, vol: number, at = 0): void {
  try {
    if (!ctx) {
      const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!C) return;
      ctx = new C();
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g);
    g.connect(ctx.destination);
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.start(t);
    o.stop(t + dur + 0.02);
  } catch {
    /* ignore */
  }
}
export function dingTone(): void {
  tone(880, 1320, 0.18, "sine", 0.22);
}
export function buzzTone(): void {
  tone(220, 140, 0.25, "sawtooth", 0.14);
}
export function cheerTone(): void {
  tone(523, 523, 0.14, "triangle", 0.2);
  tone(659, 659, 0.14, "triangle", 0.2, 0.13);
  tone(784, 880, 0.22, "triangle", 0.22, 0.26);
}

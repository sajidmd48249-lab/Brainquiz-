/**
 * Synthesized Web Audio sound effects suite for QUIZVERSE.
 * Zero external audio files needed — instant playback on mobile and desktop.
 */
let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  try {
    if (typeof window === 'undefined') return null;
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!audioCtx) audioCtx = new Ctor();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function tone(
  freq: number,
  duration: number,
  volume: number,
  type: OscillatorType = 'triangle',
  delay = 0,
  slideTo?: number
): void {
  const ctx = getCtx();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
  }
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playClick(enabled: boolean): void {
  if (!enabled) return;
  tone(640, 0.055, 0.025, 'sine', 0, 760);
}

export function playCorrect(enabled: boolean, combo = 1): void {
  if (!enabled) return;
  const boost = Math.min(combo - 1, 5) * 45;
  tone(523 + boost, 0.14, 0.055, 'triangle', 0);
  tone(659 + boost, 0.2, 0.06, 'triangle', 0.065);
  if (combo >= 3) {
    tone(784 + boost, 0.26, 0.05, 'triangle', 0.125);
  }
}

export function playWrong(enabled: boolean): void {
  if (!enabled) return;
  tone(260, 0.16, 0.05, 'sawtooth', 0, 200);
  tone(190, 0.25, 0.045, 'sine', 0.08, 150);
}

export function playTick(enabled: boolean): void {
  if (!enabled) return;
  tone(880, 0.045, 0.02, 'sine', 0);
}

export function playLifeline(enabled: boolean): void {
  if (!enabled) return;
  tone(420, 0.14, 0.045, 'triangle', 0, 880);
  tone(680, 0.14, 0.035, 'sine', 0.06, 1120);
}

export function playReward(enabled: boolean): void {
  if (!enabled) return;
  tone(523.25, 0.16, 0.05, 'triangle', 0);
  tone(659.25, 0.16, 0.05, 'triangle', 0.08);
  tone(783.99, 0.18, 0.055, 'triangle', 0.16);
  tone(1046.5, 0.34, 0.06, 'triangle', 0.24);
}

export function playLevelUp(enabled: boolean): void {
  if (!enabled) return;
  const notes = [440, 554.37, 659.25, 880, 1108.73];
  notes.forEach((n, idx) => tone(n, 0.22, 0.055, 'triangle', idx * 0.075));
}

export function playVictory(enabled: boolean): void {
  if (!enabled) return;
  tone(523.25, 0.18, 0.055, 'triangle', 0);
  tone(659.25, 0.18, 0.055, 'triangle', 0.09);
  tone(783.99, 0.2, 0.06, 'triangle', 0.18);
  tone(1046.5, 0.42, 0.065, 'triangle', 0.27);
}

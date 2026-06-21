import { getAudioContext, unlockAudio } from "@/lib/audio-context";

export interface FlipSoundOptions {
  /** GSAP flip duration — shorter = faster flip */
  duration?: number;
}

/** Paper-flip sound with pitch/volume scaled to flip speed. */
export function playFlipSound(options?: FlipSoundOptions): void {
  unlockAudio();
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const duration = options?.duration ?? 0.65;
    const speedRatio = 0.65 / Math.max(0.35, duration);
    const now = ctx.currentTime;

    const startFreq = 180 * (0.8 + Math.min(speedRatio, 1.55) * 0.28);
    const endFreq = 60 * (0.82 + Math.min(speedRatio, 1.35) * 0.18);
    const peakGain = 0.085 * (0.65 + Math.min(speedRatio, 1.65) * 0.5);
    const filterFreq = 800 * (0.88 + Math.min(speedRatio, 1.45) * 0.3);
    const tail = Math.min(0.2, 0.1 + duration * 0.12);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + tail);

    filter.type = "bandpass";
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(0.7 + Math.min(speedRatio, 1.4) * 0.25, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + tail + 0.04);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + tail + 0.05);
  } catch {
    // silently skip
  }
}

/** @deprecated Use unlockAudio from audio-context */
export function unlockFlipAudio(): void {
  unlockAudio();
}

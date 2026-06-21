import { getAudioContext, unlockAudio } from "@/lib/audio-context";

export type UiSoundKind = "ding" | "soft" | "save";

/** Very short UI feedback — star, settings, save, etc. */
export function playUiClick(kind: UiSoundKind = "soft"): void {
  unlockAudio();
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(ctx.destination);

    const playTone = (
      freq: number,
      start: number,
      length: number,
      volume: number,
      type: OscillatorType = "sine",
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      osc.connect(gain);
      gain.connect(master);
      osc.start(start);
      osc.stop(start + length + 0.02);
    };

    switch (kind) {
      case "ding":
        playTone(880, now, 0.1, 0.045);
        playTone(1320, now + 0.02, 0.08, 0.02);
        master.gain.exponentialRampToValueAtTime(1, now + 0.004);
        break;
      case "save":
        playTone(523, now, 0.12, 0.04);
        playTone(659, now + 0.06, 0.14, 0.035);
        master.gain.exponentialRampToValueAtTime(1, now + 0.004);
        break;
      case "soft":
      default: {
        const noise = ctx.createBufferSource();
        const buf = ctx.createBuffer(1, ctx.sampleRate * 0.04, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) {
          data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
        }
        noise.buffer = buf;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.value = 1200;
        filter.Q.value = 0.6;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.06, now + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(master);
        noise.start(now);
        noise.stop(now + 0.06);
        master.gain.exponentialRampToValueAtTime(1, now + 0.004);
        break;
      }
    }
  } catch {
    // silently skip
  }
}

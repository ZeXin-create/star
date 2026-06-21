import { getAudioContext } from "@/lib/audio-context";
import { getAmbientAnalyser } from "@/lib/ambient-sound";

const LOW_BIN_START = 1;
const LOW_BIN_END = 14;
const ATTACHED = new WeakSet<HTMLAudioElement>();

let analyser: AnalyserNode | null = null;
let freqData: Uint8Array<ArrayBuffer> | null = null;
let smoothed = 0;

function ensureAnalyser(ctx: AudioContext): AnalyserNode {
  if (!analyser) {
    analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.82;
    freqData = new Uint8Array(analyser.frequencyBinCount);
  }
  return analyser;
}

/** Attach a playing HTMLAudioElement (BGM) once for beat sync. */
export function attachMediaBeatSource(audio: HTMLAudioElement): void {
  if (ATTACHED.has(audio)) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const node = ensureAnalyser(ctx);
    const src = ctx.createMediaElementSource(audio);
    src.connect(node);
    src.connect(ctx.destination);
    ATTACHED.add(audio);
  } catch {
    /* already connected or CORS */
  }
}

function readAnalyser(a: AnalyserNode, data: Uint8Array<ArrayBuffer>): number {
  a.getByteFrequencyData(data);
  let sum = 0;
  for (let i = LOW_BIN_START; i <= LOW_BIN_END; i++) sum += data[i] ?? 0;
  const bins = LOW_BIN_END - LOW_BIN_START + 1;
  return sum / (bins * 255);
}

/** Poll page for any playing BGM `<audio>` and attach analyser. */
export function scanForPlayingBgm(): void {
  if (typeof document === "undefined") return;
  document.querySelectorAll("audio").forEach((el) => {
    if (!el.paused && el.currentTime > 0 && el.src) {
      attachMediaBeatSource(el);
    }
  });
}

/**
 * Low-frequency beat pulse 0–1 for particle "breathing".
 * Prefers BGM if attached; falls back to ambient analyser.
 */
export function sampleGalaxyBeat(): number {
  scanForPlayingBgm();

  const ambient = getAmbientAnalyser();
  const active = analyser ?? ambient;
  if (!active) {
    smoothed *= 0.96;
    return smoothed;
  }

  if (!freqData || freqData.length !== active.frequencyBinCount) {
    freqData = new Uint8Array(active.frequencyBinCount);
  }

  const raw = readAnalyser(active, freqData);
  smoothed = smoothed * 0.86 + raw * 0.14;
  return Math.min(1, smoothed * 2.4);
}

/** Speed multiplier for link particles: ~0.55 at silence, ~1.35 at peak beat. */
export function beatToFlowMultiplier(beat: number): number {
  return 0.55 + beat * 0.8;
}

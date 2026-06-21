import { getAudioContext, unlockAudio } from "@/lib/audio-context";

const AMBIENT_KEY = "stellar-ambient-enabled";

interface AmbientNodes {
  wind: AudioBufferSourceNode;
  humA: OscillatorNode;
  humB: OscillatorNode;
  shimmer: OscillatorNode;
  master: GainNode;
  windGain: GainNode;
  humGain: GainNode;
  shimmerGain: GainNode;
  analyser: AnalyserNode;
}

let nodes: AmbientNodes | null = null;
let ducked = false;

function createBrownNoiseBuffer(ctx: AudioContext, seconds = 4): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 0.4;
    }
  }
  return buffer;
}

export function isAmbientEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return localStorage.getItem(AMBIENT_KEY) !== "0";
  } catch {
    return true;
  }
}

export function setAmbientEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(AMBIENT_KEY, enabled ? "1" : "0");
  } catch {
    // ignore
  }
  if (!enabled) stopAmbientSound();
}

export function setAmbientDucked(value: boolean): void {
  ducked = value;
  if (nodes) {
    const target = value ? 0.035 : 0.1;
    nodes.master.gain.setTargetAtTime(target, nodes.master.context.currentTime, 0.4);
  }
}

export function startAmbientSound(): boolean {
  unlockAudio();
  const ctx = getAudioContext();
  if (!ctx || nodes) return !!nodes;

  try {
    const master = ctx.createGain();
    master.gain.value = ducked ? 0.035 : 0.1;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.82;
    master.connect(analyser);
    analyser.connect(ctx.destination);

    const windGain = ctx.createGain();
    windGain.gain.value = 0.55;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "lowpass";
    windFilter.frequency.value = 420;
    windFilter.Q.value = 0.4;

    const wind = ctx.createBufferSource();
    wind.buffer = createBrownNoiseBuffer(ctx, 5);
    wind.loop = true;
    wind.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    wind.start();

    const humGain = ctx.createGain();
    humGain.gain.value = 0.35;
    const humA = ctx.createOscillator();
    humA.type = "sine";
    humA.frequency.value = 52;
    const humB = ctx.createOscillator();
    humB.type = "sine";
    humB.frequency.value = 104;
    humA.connect(humGain);
    humB.connect(humGain);
    humGain.connect(master);
    humA.start();
    humB.start();

    const shimmerGain = ctx.createGain();
    shimmerGain.gain.value = 0.0001;
    const shimmer = ctx.createOscillator();
    shimmer.type = "triangle";
    shimmer.frequency.value = 196;
    shimmer.connect(shimmerGain);
    shimmerGain.connect(master);
    shimmer.start();

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.08;
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain);
    lfoGain.connect(shimmerGain.gain);
    lfo.start();

    nodes = {
      wind,
      humA,
      humB,
      shimmer,
      master,
      windGain,
      humGain,
      shimmerGain,
      analyser,
    };
    return true;
  } catch {
    return false;
  }
}

export function stopAmbientSound(): void {
  if (!nodes) return;
  try {
    nodes.wind.stop();
    nodes.humA.stop();
    nodes.humB.stop();
    nodes.shimmer.stop();
    nodes.master.disconnect();
  } catch {
    // ignore
  }
  nodes = null;
}

export function isAmbientPlaying(): boolean {
  return nodes !== null;
}

export function getAmbientAnalyser(): AnalyserNode | null {
  return nodes?.analyser ?? null;
}

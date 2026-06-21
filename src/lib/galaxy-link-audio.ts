import * as THREE from "three";

/** Web Audio manager for star-chain flow particles. */

export const AUDIO_RANGE = 15;
const MIN_FREQ = 42;
const MAX_FREQ = 280;
const MAX_GAIN = 0.018;

export interface ParticleAudioSlot {
  oscillator: OscillatorNode;
  gain: GainNode;
  active: boolean;
}

export class LinkParticleAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private slots: ParticleAudioSlot[] = [];
  private unlocked = false;

  ensure(count: number): boolean {
    if (typeof window === "undefined") return false;
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.85;
        this.masterGain.connect(this.ctx.destination);
      }
      while (this.slots.length < count) {
        const osc = this.ctx.createOscillator();
        osc.type = "sine";
        const gain = this.ctx.createGain();
        gain.gain.value = 0;
        osc.connect(gain);
        gain.connect(this.masterGain!);
        osc.start();
        this.slots.push({ oscillator: osc, gain, active: false });
      }
      return true;
    } catch {
      return false;
    }
  }

  async unlock(): Promise<void> {
    if (!this.ctx || this.unlocked) return;
    if (this.ctx.state === "suspended") await this.ctx.resume();
    this.unlocked = true;
  }

  updateSlot(index: number, worldPos: THREE.Vector3, cameraPos: THREE.Vector3): void {
    const slot = this.slots[index];
    if (!slot || !this.ctx) return;

    const dist = worldPos.distanceTo(cameraPos);
    if (dist >= AUDIO_RANGE) {
      slot.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
      slot.active = false;
      return;
    }

    const t = 1 - dist / AUDIO_RANGE;
    const freq = MIN_FREQ + t * t * (MAX_FREQ - MIN_FREQ);
    const vol = MAX_GAIN * t * t;

    slot.oscillator.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.03);
    slot.gain.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.03);
    slot.active = true;
  }

  dispose(): void {
    this.slots.forEach((s) => {
      try {
        s.oscillator.stop();
        s.oscillator.disconnect();
        s.gain.disconnect();
      } catch {
        /* already stopped */
      }
    });
    this.slots = [];
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.masterGain = null;
    this.unlocked = false;
  }
}

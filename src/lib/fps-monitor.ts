/** Shared FPS monitor — reduces particle/star counts when below 30fps. */

const FPS_TARGET = 30;
const FPS_RECOVER = 48;
const MIN_SCALE = 0.2;
const SAMPLE_SIZE = 36;

class FpsMonitor {
  private samples: number[] = [];
  private lastTime = 0;
  private scale = 1;

  tick(now: number = performance.now()): void {
    if (this.lastTime > 0) {
      const dt = now - this.lastTime;
      if (dt > 0 && dt < 200) {
        this.samples.push(1000 / dt);
        if (this.samples.length > SAMPLE_SIZE) this.samples.shift();
      }

      if (this.samples.length >= 18) {
        const avg = this.samples.reduce((sum, fps) => sum + fps, 0) / this.samples.length;
        if (avg < FPS_TARGET) {
          this.scale = Math.max(MIN_SCALE, this.scale - 0.12);
        } else if (avg > FPS_RECOVER && this.scale < 1) {
          this.scale = Math.min(1, this.scale + 0.04);
        }
      }
    }
    this.lastTime = now;
  }

  getScale(): number {
    return this.scale;
  }

  scaledCount(base: number, min = 8): number {
    return Math.max(min, Math.floor(base * this.scale));
  }
}

export const fpsMonitor = typeof window !== "undefined" ? new FpsMonitor() : null;

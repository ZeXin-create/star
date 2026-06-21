let audioCtx: AudioContext | null = null;
let unlocked = false;
let listenersAttached = false;

function attachUnlockListeners() {
  if (listenersAttached || typeof window === "undefined") return;
  listenersAttached = true;

  const tryUnlock = () => {
    unlockAudio();
    if (unlocked) {
      window.removeEventListener("pointerdown", tryUnlock);
      window.removeEventListener("keydown", tryUnlock);
      window.removeEventListener("touchstart", tryUnlock);
    }
  };

  window.addEventListener("pointerdown", tryUnlock, { passive: true });
  window.addEventListener("keydown", tryUnlock);
  window.addEventListener("touchstart", tryUnlock, { passive: true });
}

/** Unlock Web Audio after a user gesture (browser autoplay policy). */
export function unlockAudio(): boolean {
  attachUnlockListeners();
  if (unlocked) return true;

  try {
    if (!audioCtx) {
      audioCtx = new AudioContext();
    }
    if (audioCtx.state === "suspended") {
      void audioCtx.resume().then(() => {
        unlocked = audioCtx?.state === "running";
      });
    } else {
      unlocked = audioCtx.state === "running";
    }
    return unlocked;
  } catch {
    return false;
  }
}

export function getAudioContext(): AudioContext | null {
  if (!unlocked || !audioCtx || audioCtx.state !== "running") return null;
  return audioCtx;
}

export function isAudioUnlocked(): boolean {
  return unlocked && audioCtx?.state === "running";
}

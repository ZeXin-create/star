const HAPTIC_FLIP_KEY = "stellar-haptic-flip";

export function isHapticFlipEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const stored = localStorage.getItem(HAPTIC_FLIP_KEY);
    if (stored === "0") return false;
  } catch {
    // ignore
  }
  return typeof navigator !== "undefined" && "vibrate" in navigator;
}

export function setHapticFlipEnabled(enabled: boolean) {
  try {
    localStorage.setItem(HAPTIC_FLIP_KEY, enabled ? "1" : "0");
  } catch {
    // ignore
  }
}

function vibrate(pattern: number | number[]) {
  if (!isHapticFlipEnabled()) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // unsupported or blocked
  }
}

/** Light haptic feedback for supported devices */
export function hapticSuccess(pattern: number | number[] = 50) {
  vibrate(pattern);
}

/** Gentle tick on a normal page turn */
export function hapticFlipLight() {
  vibrate(10);
}

/** Light tick when long-press gesture begins */
export function hapticLongPressStart() {
  vibrate(8);
}

/** Confirm pulse when long-press menu opens */
export function hapticLongPressConfirm() {
  vibrate([12, 36, 18]);
}

/** Rapid pulses when swiping quickly through pages */
export function hapticFlipFast() {
  vibrate([8, 24, 8, 24, 8]);
}

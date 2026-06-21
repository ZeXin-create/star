export type CoupleRitualStep = "constellation" | "voice" | "mosaic" | "done";

export interface CoupleRitualProgress {
  constellation: boolean;
  voice: boolean;
  mosaic: boolean;
  dismissed: boolean;
  updatedAt: string;
}

const KEY_PREFIX = "stellar-couple-ritual:";

function storageKey(albumId: string) {
  return `${KEY_PREFIX}${albumId}`;
}

export function loadCoupleRitual(albumId: string): CoupleRitualProgress {
  if (typeof window === "undefined") {
    return emptyProgress();
  }
  try {
    const raw = localStorage.getItem(storageKey(albumId));
    if (!raw) return emptyProgress();
    return { ...emptyProgress(), ...JSON.parse(raw) };
  } catch {
    return emptyProgress();
  }
}

export function saveCoupleRitual(albumId: string, patch: Partial<CoupleRitualProgress>) {
  const next = {
    ...loadCoupleRitual(albumId),
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(storageKey(albumId), JSON.stringify(next));
  return next;
}

export function ritualStep(progress: CoupleRitualProgress): CoupleRitualStep {
  if (!progress.constellation) return "constellation";
  if (!progress.voice) return "voice";
  if (!progress.mosaic) return "mosaic";
  return "done";
}

export function ritualCompleteRatio(progress: CoupleRitualProgress): number {
  const done = [progress.constellation, progress.voice, progress.mosaic].filter(
    Boolean,
  ).length;
  return done / 3;
}

function emptyProgress(): CoupleRitualProgress {
  return {
    constellation: false,
    voice: false,
    mosaic: false,
    dismissed: false,
    updatedAt: "",
  };
}

export function shouldShowRitualWizard(albumId: string, hasPartner: boolean): boolean {
  if (!hasPartner) return false;
  const p = loadCoupleRitual(albumId);
  return !p.dismissed && ritualStep(p) !== "done";
}

export const COUPLE_RITUAL_START_EVENT = "stellar:couple-ritual-start";

export function dispatchCoupleRitualStart(albumId: string) {
  if (typeof window === "undefined") return;
  saveCoupleRitual(albumId, { dismissed: false });
  window.dispatchEvent(
    new CustomEvent(COUPLE_RITUAL_START_EVENT, { detail: { albumId } }),
  );
}

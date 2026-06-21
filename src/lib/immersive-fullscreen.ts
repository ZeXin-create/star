const IMMERSIVE_CLASS = "immersive-fullscreen-active";

type FullscreenElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

/** Enter fullscreen and request immersive mobile chrome hiding where supported. */
export async function enterImmersiveFullscreen(element: HTMLElement): Promise<void> {
  const el = element as FullscreenElement;

  try {
    if (el.requestFullscreen) {
      await el.requestFullscreen();
    } else if (el.webkitRequestFullscreen) {
      await el.webkitRequestFullscreen();
    }
  } catch {
    return;
  }

  element.classList.add(IMMERSIVE_CLASS);
  document.documentElement.classList.add(IMMERSIVE_CLASS);

  try {
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (orientation: string) => Promise<void>;
    };
    if (orientation?.lock) {
      await orientation.lock("portrait-primary").catch(() => orientation.lock?.("any"));
    }
  } catch {
    // orientation lock requires fullscreen + user gesture; optional
  }
}

export async function exitImmersiveFullscreen(): Promise<void> {
  try {
    screen.orientation?.unlock?.();
  } catch {
    // ignore
  }

  document.querySelector(`.${IMMERSIVE_CLASS}`)?.classList.remove(IMMERSIVE_CLASS);
  document.documentElement.classList.remove(IMMERSIVE_CLASS);

  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    }
  } catch {
    // ignore
  }
}

export function isImmersiveFullscreenActive(): boolean {
  return !!document.fullscreenElement;
}

"use client";

/**
 * @react-three/fiber v9 still uses deprecated THREE APIs (Clock, PCFSoftShadowMap).
 * Filter known-noise warnings via the official setConsoleFunction hook until R3F v10.
 * Must be "use client" — setConsoleFunction only works in the browser.
 */
import { getConsoleFunction, setConsoleFunction } from "three";

const SUPPRESSED_WARN_PREFIXES = [
  "THREE.Clock: This module has been deprecated",
  "THREE.WebGLShadowMap: PCFSoftShadowMap has been deprecated",
] as const;
const PATCHED = Symbol.for("stellar.three.console.warn.filtered");

function shouldSuppressWarn(message: string): boolean {
  return SUPPRESSED_WARN_PREFIXES.some((prefix) => message.startsWith(prefix));
}

if (!(globalThis as Record<symbol, boolean>)[PATCHED]) {
  const previous = getConsoleFunction();

  setConsoleFunction((type, message, ...params) => {
    if (type === "warn" && shouldSuppressWarn(message)) {
      return;
    }

    if (previous) {
      previous(type, message, ...params);
      return;
    }

    if (type === "warn") {
      console.warn(message, ...params);
    } else if (type === "error") {
      console.error(message, ...params);
    } else {
      console.log(message, ...params);
    }
  });

  (globalThis as Record<symbol, boolean>)[PATCHED] = true;
}

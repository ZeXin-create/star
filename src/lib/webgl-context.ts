/** Prevent hard context loss and repaint after the browser restores WebGL. */
export function attachWebGLContextHandlers(
  canvas: HTMLCanvasElement,
  onRestored?: () => void,
): void {
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    onRestored?.();
  });
}

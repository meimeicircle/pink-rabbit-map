// Accumulate actual wheel distance instead of rounding each tiny event up to a zoom level.
export function createWheelZoomAccumulator() {
  let total = 0;
  let lastAt = -Infinity;
  let lastZoomAt = -Infinity;
  let direction = 0;
  return {
    reset() { total = 0; lastAt = -Infinity; lastZoomAt = -Infinity; direction = 0; },
    push(deltaY: number, deltaMode: number, now: number): number {
      const pixels = deltaY * (deltaMode === 1 ? 20 : deltaMode === 2 ? 60 : 1);
      if (!Number.isFinite(pixels) || pixels === 0) return 0;
      const nextDirection = Math.sign(pixels);
      if (now - lastAt > 250 || nextDirection !== direction) total = 0;
      // Allow an intentional direction reversal immediately.
      if (nextDirection !== direction) lastZoomAt = -Infinity;
      direction = nextDirection;
      lastAt = now;
      if (now - lastZoomAt < 250) return 0;
      total += pixels;
      if (Math.abs(total) < 60) return 0;
      total = 0; // Never queue extra zoom steps from one large event.
      lastZoomAt = now;
      return -direction;
    },
  };
}

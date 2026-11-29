export function wheelZoomDelta(deltaY: number, deltaMode: number): number {
  const pixels = deltaY * (deltaMode === 1 ? 20 : deltaMode === 2 ? 60 : 1);
  return Number.isFinite(pixels) ? Math.max(-0.5, Math.min(0.5, -pixels / 240)) : 0;
}
export function smoothZoomStep(current: number, target: number, elapsedMs: number): number {
  if (Math.abs(target - current) < 0.001) return target;
  return current + (target - current) * (1 - Math.exp(-Math.max(0, elapsedMs) / 45));
}

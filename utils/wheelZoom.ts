export function wheelZoomDelta(deltaY: number, deltaMode: number): number {
  const pixels = deltaY * (deltaMode === 1 ? 20 : deltaMode === 2 ? 60 : 1);
  if (!Number.isFinite(pixels) || Math.abs(pixels) < 1) return 0;
  return Math.max(-0.5, Math.min(0.5, -pixels / 240));
}

type Driver = {
  now: () => number;
  requestFrame: (fn: (now: number) => void) => number;
  cancelFrame: (id: number) => void;
  getZoom: () => number;
  minZoom: () => number;
  maxZoom: () => number;
  start: () => void;
  render: (zoom: number) => void;
  end: () => void;
};
// One retargetable gesture, not a queue of independent CSS animations.
export function createContinuousWheelZoom(driver: Driver) {
  let active = false;
  let disposed = false;
  let frame: number | null = null;
  let target = driver.getZoom();
  let lastInput = 0;
  let lastFrame = 0;
  const stop = () => {
    if (frame !== null) driver.cancelFrame(frame);
    frame = null;
    if (active) { active = false; driver.end(); }
  };
  const tick = (now: number) => {
    frame = null;
    if (!active || disposed) return;
    const from = driver.getZoom();
    const idle = now - lastInput;
    const factor = 1 - Math.exp(-Math.min(32, Math.max(0, now - lastFrame)) / 85);
    const next = Math.abs(target - from) < 0.002 ? target : from + (target - from) * factor;
    lastFrame = now;
    if (next !== from) driver.render(next);
    if (idle >= 100 && next === target) { stop(); return; }
    frame = driver.requestFrame(tick);
  };
  return {
    push(delta: number) {
      if (disposed || !Number.isFinite(delta) || delta === 0) return;
      const now = driver.now();
      const from = driver.getZoom();
      if (!active) target = from;
      if (Math.sign(target - from) !== Math.sign(delta)) target = from;
      target = Math.min(driver.maxZoom(), Math.max(driver.minZoom(), target + delta));
      // Bound lag even if input arrives faster than drawing.
      target = Math.min(from + 0.75, Math.max(from - 0.75, target));
      if (!active && Math.abs(target - from) < 0.00001) return;
      lastInput = now;
      if (!active) {
        active = true;
        lastFrame = now;
        driver.start();
        frame = driver.requestFrame(tick);
      }
    },
    stop,
    dispose() { stop(); disposed = true; },
  };
}

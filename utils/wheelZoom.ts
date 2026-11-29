// Keep fractional zoom, but do not promote sub-pixel wheel noise to a zoom step.
export function wheelZoomDelta(deltaY: number, deltaMode: number): number {
  const pixels = deltaY * (deltaMode === 1 ? 20 : deltaMode === 2 ? 60 : 1);
  if (!Number.isFinite(pixels) || Math.abs(pixels) < 1) return 0;
  return Math.max(-0.5, Math.min(0.5, -pixels / 240));
}

type Clock = { now: () => number; later: (fn: () => void, delay: number) => number; cancel: (id: number) => void };
// At most one native map animation at a time; no frame-by-frame setView calls.
export function createWheelZoomQueue(clock: Clock, apply: (delta: number) => boolean) {
  let pending = 0;
  let direction = 0;
  let lastInput = -Infinity;
  let animating = false;
  let timer: number | null = null;
  let disposed = false;
  const reset = () => {
    pending = 0;
    direction = 0;
    lastInput = -Infinity;
    if (timer !== null) clock.cancel(timer);
    timer = null;
  };
  const schedule = (delay = 80) => {
    if (!disposed && !animating && timer === null && Math.abs(pending) >= 0.025) {
      timer = clock.later(flush, delay);
    }
  };
  const flush = () => {
    timer = null;
    if (disposed || animating) return;
    if (clock.now() - lastInput > 250) { reset(); return; }
    if (Math.abs(pending) < 0.025) return;
    const delta = pending;
    pending = 0;
    animating = true;
    if (!apply(delta)) animating = false;
  };
  return {
    push(delta: number) {
      if (disposed || !Number.isFinite(delta) || delta === 0) return;
      const now = clock.now();
      if (now - lastInput > 250 || Math.sign(delta) !== direction) pending = 0;
      direction = Math.sign(delta);
      lastInput = now;
      pending = Math.max(-0.5, Math.min(0.5, pending + delta));
      schedule();
    },
    setAnimating(value: boolean) {
      if (disposed) return;
      animating = value;
      if (!value) schedule(0);
    },
    reset,
    dispose() { disposed = true; reset(); },
  };
}

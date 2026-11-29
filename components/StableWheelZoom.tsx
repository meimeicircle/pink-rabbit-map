import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import { wheelZoomDelta, smoothZoomStep } from '../utils/wheelZoom';
import { recordMapDiagnostic } from './MapDiagnostics';

export default function StableWheelZoom() {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    let frame: number | null = null;
    let target = map.getZoom();
    let anchor = map.getSize().divideBy(2);
    let lastFrame = 0;
    let lastInput = 0;
    const reset = () => {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      target = map.getZoom();
    };
    const tick = (now: number) => {
      frame = null;
      const from = map.getZoom();
      // Bounded easing, not momentum: settle within 250 ms of the last input.
      const next = now - lastInput >= 250 ? target : smoothZoomStep(from, target, now - lastFrame);
      lastFrame = now;
      if (next !== from) map.setZoomAround(anchor, next, { animate: false });
      if (next !== target) frame = requestAnimationFrame(tick);
    };
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey) { reset(); return; }
      if (!event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      event.preventDefault();
      event.stopPropagation();
      const delta = wheelZoomDelta(event.deltaY, event.deltaMode);
      if (!delta) return;
      const now = performance.now();
      if (frame === null) {
        map.stop();
        target = map.getZoom();
        lastFrame = now;
      }
      if (Math.sign(target - map.getZoom()) !== Math.sign(delta)) target = map.getZoom();
      target = Math.min(map.getMaxZoom(), Math.max(map.getMinZoom(), target + delta));
      anchor = map.mouseEventToContainerPoint(event);
      lastInput = now;
      recordMapDiagnostic('smooth-wheel-target', { from: map.getZoom(), target, delta, version: 3 });
      if (frame === null) frame = requestAnimationFrame(tick);
    };
    container.addEventListener('wheel', onWheel, { passive: false });
    container.addEventListener('pointerleave', reset);
    container.addEventListener('pointerdown', reset);
    container.addEventListener('keydown', reset);
    window.addEventListener('blur', reset);
    recordMapDiagnostic('wheel-filter-enabled', { version: 3, pixelsPerLevel: 240, maxSettleMs: 250 });
    return () => {
      reset();
      container.removeEventListener('wheel', onWheel);
      container.removeEventListener('pointerleave', reset);
      container.removeEventListener('pointerdown', reset);
      container.removeEventListener('keydown', reset);
      window.removeEventListener('blur', reset);
    };
  }, [map]);
  return null;
}

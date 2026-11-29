import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import { createWheelZoomAccumulator } from '../utils/wheelZoom';
import { recordMapDiagnostic } from './MapDiagnostics';

export default function StableWheelZoom() {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    const accumulator = createWheelZoomAccumulator();
    const onWheel = (event: WheelEvent) => {
      // Keep browser Ctrl/Command-wheel and trackpad pinch behavior available.
      if (event.ctrlKey || event.metaKey) { accumulator.reset(); return; }
      if (!event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      event.preventDefault();
      event.stopPropagation();
      const step = accumulator.push(event.deltaY, event.deltaMode, performance.now());
      if (!step) return;
      map.stop();
      const from = map.getZoom();
      const to = Math.min(map.getMaxZoom(), Math.max(map.getMinZoom(), from + step));
      recordMapDiagnostic('filtered-wheel-step', { from, to, step, version: 2 });
      if (to !== from) map.setZoomAround(map.mouseEventToContainerPoint(event), to, { animate: false });
    };
    const reset = () => accumulator.reset();
    container.addEventListener('wheel', onWheel, { passive: false });
    container.addEventListener('pointerleave', reset);
    container.addEventListener('pointerdown', reset);
    recordMapDiagnostic('wheel-filter-enabled', { version: 2, thresholdPx: 60, idleMs: 250, cooldownMs: 250 });
    return () => {
      container.removeEventListener('wheel', onWheel);
      container.removeEventListener('pointerleave', reset);
      container.removeEventListener('pointerdown', reset);
    };
  }, [map]);
  return null;
}

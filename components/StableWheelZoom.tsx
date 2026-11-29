import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import { wheelZoomDelta, createWheelZoomQueue } from '../utils/wheelZoom';
import { recordMapDiagnostic } from './MapDiagnostics';

export default function StableWheelZoom() {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    let anchor = map.getSize().divideBy(2);
    const queue = createWheelZoomQueue({
      now: () => performance.now(),
      later: (fn, delay) => window.setTimeout(fn, delay),
      cancel: id => window.clearTimeout(id),
    }, delta => {
      const from = map.getZoom();
      const to = Math.min(map.getMaxZoom(), Math.max(map.getMinZoom(), from + delta));
      if (Math.abs(to - from) < 0.0001) return false;
      recordMapDiagnostic('native-wheel-animation', { from, to, delta, version: 4 });
      // Leaflet transforms existing tiles during its animation and commits once at the end.
      map.setZoomAround(anchor, to, { animate: true });
      return true;
    });
    const start = () => queue.setAnimating(true);
    const end = () => queue.setAnimating(false);
    const reset = () => queue.reset();
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey) { reset(); return; }
      if (!event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      event.preventDefault();
      event.stopPropagation();
      anchor = map.mouseEventToContainerPoint(event);
      queue.push(wheelZoomDelta(event.deltaY, event.deltaMode));
    };
    map.on('zoomstart', start);
    map.on('zoomend', end);
    container.addEventListener('wheel', onWheel, { passive: false });
    container.addEventListener('pointerleave', reset);
    container.addEventListener('pointerdown', reset);
    container.addEventListener('keydown', reset);
    window.addEventListener('blur', reset);
    recordMapDiagnostic('wheel-filter-enabled', { version: 4, batchMs: 80, expireMs: 250, pixelsPerLevel: 240 });
    return () => {
      queue.dispose();
      map.off('zoomstart', start);
      map.off('zoomend', end);
      container.removeEventListener('wheel', onWheel);
      container.removeEventListener('pointerleave', reset);
      container.removeEventListener('pointerdown', reset);
      container.removeEventListener('keydown', reset);
      window.removeEventListener('blur', reset);
    };
  }, [map]);
  return null;
}

import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import { wheelZoomDelta, createContinuousWheelZoom } from '../utils/wheelZoom';
import { recordMapDiagnostic } from './MapDiagnostics';

// Leaflet 1.9.4's own TouchZoom and flyTo use this continuous-motion path.
// Keep this adapter isolated: public setView per frame emits viewprereset and
// clears tiles; public setZoomAround queues separate CSS zoom transitions.
interface ContinuousMap extends L.Map {
  _stop(): L.Map;
  _moveStart(zoomChanged: boolean, noMoveStart?: boolean): L.Map;
  _move(center: L.LatLng, zoom: number, data?: { pinch: boolean; round: boolean }): L.Map;
  _moveEnd(zoomChanged: boolean): L.Map;
  _animatingZoom?: boolean;
  _onZoomTransitionEnd(): void;
}

export default function StableWheelZoom() {
  const map = useMap();
  useEffect(() => {
    const movingMap = map as ContinuousMap;
    const container = map.getContainer();
    let anchor = map.getSize().divideBy(2);
    let anchorLatLng = map.containerPointToLatLng(anchor);
    let gestureFrames = 0;
    let gestureActive = false;
    const controller = createContinuousWheelZoom({
      now: () => performance.now(),
      requestFrame: fn => requestAnimationFrame(fn),
      cancelFrame: id => cancelAnimationFrame(id),
      getZoom: () => map.getZoom(),
      minZoom: () => map.getMinZoom(),
      maxZoom: () => map.getMaxZoom(),
      start: () => {
        movingMap._stop();
        gestureFrames = 0;
        gestureActive = true;
        recordMapDiagnostic('continuous-wheel-start', { zoom: map.getZoom(), version: 8 });
        movingMap._moveStart(true, false);
      },
      render: zoom => {
        const offset = anchor.subtract(map.getSize().divideBy(2));
        const center = map.unproject(map.project(anchorLatLng, zoom).subtract(offset), zoom);
        // pinch flag retains the existing tile level throughout the gesture.
        movingMap._move(center, zoom, { pinch: true, round: false });
        gestureFrames++;
      },
      end: () => {
        gestureActive = false;
        // Commit tile selection once, without emitting viewprereset.
        map.fire('zoom');
        movingMap._moveEnd(true);
        recordMapDiagnostic('continuous-wheel-end', { zoom: map.getZoom(), frames: gestureFrames, version: 8 });
      },
    });
    const reset = () => controller.stop();
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey) { reset(); return; }
      if (!event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      event.preventDefault();
      event.stopPropagation();
      const delta = wheelZoomDelta(event.deltaY, event.deltaMode);
      if (!delta) return;
      // Complete any existing native double-click zoom before taking control.
      if (movingMap._animatingZoom) movingMap._onZoomTransitionEnd();
      // Keep the geographic anchor fixed for the whole gesture. Re-reading it
      // through Leaflet's rounded pixel origin on every wheel event drifts.
      if (!gestureActive) {
        anchor = map.mouseEventToContainerPoint(event);
        anchorLatLng = map.unproject(map.project(map.getCenter()).add(anchor).subtract(map.getSize().divideBy(2)));
      }
      controller.push(delta);
    };
    container.addEventListener('wheel', onWheel, { passive: false });
    container.addEventListener('pointerleave', reset);
    container.addEventListener('pointerdown', reset);
    container.addEventListener('keydown', reset);
    window.addEventListener('blur', reset);
    const visibility = () => { if (document.hidden) reset(); };
    document.addEventListener('visibilitychange', visibility);
    recordMapDiagnostic('wheel-filter-enabled', { version: 8, pixelsPerLevel: 240, smoothingMs: 85, maxFrameStepMs: 32, leafletVersion: L.version });
    return () => {
      controller.dispose();
      container.removeEventListener('wheel', onWheel);
      container.removeEventListener('pointerleave', reset);
      container.removeEventListener('pointerdown', reset);
      container.removeEventListener('keydown', reset);
      window.removeEventListener('blur', reset);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [map]);
  return null;
}

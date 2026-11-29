import L from 'leaflet';
import { createElementObject, createLayerComponent, extendContext } from '@react-leaflet/core';
import type { MarkerProps } from 'react-leaflet';

// Leaflet 1.9.4 rounds marker positions twice. Keep fractional coordinates
// during continuous zoom so slow movement does not hop between whole pixels.
class FractionalMarker extends L.Marker {
  update(): this {
    const internal = this as unknown as {
      _map?: L.Map;
      _icon?: HTMLElement;
      _setPos(point: L.Point): void;
    };
    if (internal._map && internal._icon) {
      internal._setPos(internal._map.project(this.getLatLng()).subtract(internal._map.getPixelOrigin()));
    }
    return this;
  }
}

export const SmoothMarker = createLayerComponent<L.Marker, MarkerProps>(
  ({ position, ...options }, context) => {
    const marker = new FractionalMarker(position, options);
    return createElementObject(marker, extendContext(context, { overlayContainer: marker }));
  },
  (marker, props, previous) => {
    if (props.position !== previous.position) marker.setLatLng(props.position);
    if (props.icon && props.icon !== previous.icon) marker.setIcon(props.icon);
    if (props.zIndexOffset != null && props.zIndexOffset !== previous.zIndexOffset) marker.setZIndexOffset(props.zIndexOffset);
    if (props.opacity != null && props.opacity !== previous.opacity) marker.setOpacity(props.opacity);
    if (marker.dragging && props.draggable !== previous.draggable) {
      if (props.draggable) marker.dragging.enable(); else marker.dragging.disable();
    }
  },
);

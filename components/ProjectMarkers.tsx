import React, { useEffect, useReducer, useState } from 'react';
import L from 'leaflet';
import { useMap, Tooltip } from 'react-leaflet';
import { SmoothMarker } from './SmoothMarker';
import { EstateProject } from '../types';
import { recordMapDiagnostic } from './MapDiagnostics';

// Rebuild only after movement ends: no React work on animation frames.
export default function ProjectMarkers({ projects, selectedId, children }: {
  projects: EstateProject[];
  selectedId: string | null;
  children: (project: EstateProject) => React.ReactNode;
}) {
  const map = useMap();
  // Match the application's md breakpoint; update on rotation/window resize.
  const [desktop, setDesktop] = useState(() => window.matchMedia('(min-width: 768px)').matches);
  useEffect(() => {
    const media = window.matchMedia('(min-width: 768px)');
    const update = () => setDesktop(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const [, refresh] = useReducer(n => n + 1, 0);
  useEffect(() => {
    const update = () => refresh();
    map.on('moveend resize', update);
    return () => { map.off('moveend resize', update); };
  }, [map]);
  const bounds = map.getBounds().pad(0.35);
  const zoom = map.getZoom();
  const groups = new Map<string, EstateProject[]>();
  for (const project of projects) {
    if (project.id !== selectedId && !bounds.contains([project.lat, project.lng])) continue;
    const point = map.project([project.lat, project.lng], Math.floor(zoom));
    const key = !desktop || zoom >= 15 || project.id === selectedId
      ? `project-${project.id}` : `cell-${Math.floor(point.x / 80)}-${Math.floor(point.y / 80)}`;
    const group = groups.get(key) ?? [];
    group.push(project);
    groups.set(key, group);
  }
  const visibleCount = [...groups.values()].reduce((sum, group) => sum + group.length, 0);
  useEffect(() => {
    recordMapDiagnostic('marker-budget', { projects: projects.length, visibleProjects: visibleCount, drawnMarkers: groups.size, zoom, desktop });
  }, [projects.length, visibleCount, groups.size, zoom, desktop]);
  return <>{[...groups].map(([key, group]) => {
    if (group.length === 1) return <React.Fragment key={key}>{children(group[0])}</React.Fragment>;
    const center = L.latLngBounds(group.map(p => L.latLng(p.lat, p.lng))).getCenter();
    const icon = L.divIcon({
      className: 'rabbit-project-cluster', iconSize: [48, 48], iconAnchor: [24, 24],
      html: `<div style="width:48px;height:48px;border:3px solid white;border-radius:50%;background:#ec4899;color:white;display:flex;align-items:center;justify-content:center;font-family:'jf-openhuninn',sans-serif;font-size:16px;font-weight:bold;box-shadow:0 2px 5px #0003">${group.length}</div>`,
    });
    return <SmoothMarker key={key} position={center} icon={icon} eventHandlers={{ click: () => {
      map.fitBounds(L.latLngBounds(group.map(p => L.latLng(p.lat, p.lng))), { padding: [60, 60], maxZoom: 16, animate: true });
    } }}><Tooltip>{group.length} 個建案，點擊展開</Tooltip></SmoothMarker>;
  })}</>;
}

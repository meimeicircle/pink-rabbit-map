import {Places,transport} from './Places';
import 'leaflet/dist/leaflet.css';
import {Walker, house} from './Town';

import React, { useEffect } from 'react';
import ProjectMarkers from './ProjectMarkers';
import StableWheelZoom from './StableWheelZoom';
import { SmoothMarker as Marker } from './SmoothMarker';
import { MapContainer, Pane, TileLayer, useMap, Tooltip } from 'react-leaflet';
import L from 'leaflet';
import { EstateProject } from '../types';
import { getVerdictStyle, RABBIT_AVATAR_URL, SUNGLASSES_URL, MRT_STATIONS } from '../constants';
import { ThemeColor } from '../App';
import { getFluentEmojiHtml } from '../utils/fluentEmoji';

// Fix for default leaflet marker icons in React
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

interface RabbitMapProps {
  onLayerPick?: () => void;
  projects: EstateProject[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  mobileView?: 'list' | 'map';
  compareList: EstateProject[];
  onAddToCompare: (project: EstateProject) => void;
  onRemoveFromCompare: (id: string) => void;
  onArrival?: (id:string) => void;
  onToggleStation?: () => void;
  showMRT: boolean;
  themeColor: ThemeColor;
}

const MapResizer: React.FC<{ layoutTrigger?: string }> = ({ layoutTrigger }) => {
  const map = useMap();
  useEffect(() => {
    const timer = setTimeout(() => map.invalidateSize(), 200);
    return () => clearTimeout(timer);
  }, [layoutTrigger, map]);
  return null;
};

const MapController: React.FC<{ selectedProject: EstateProject | undefined; mobileView?: 'list' | 'map' }> = ({ selectedProject, mobileView }) => {
  const map = useMap();
  useEffect(() => {
    if (selectedProject) {
      const performFly = () => {
        map.invalidateSize();
        const mapSize = map.getSize();
        if (mapSize.x === 0 || mapSize.y === 0) return;
        const targetZoom = 16; 
        const isMobile = window.innerWidth < 768;
        const offsetY = isMobile ? mapSize.y * 0.06 : 0; 
        const targetLatLng = L.latLng(selectedProject.lat, selectedProject.lng);
        const targetPoint = map.project(targetLatLng, targetZoom);
        const newCenterPoint = L.point(targetPoint.x, targetPoint.y + offsetY); 
        const newCenterLatLng = map.unproject(newCenterPoint, targetZoom);
        map.flyTo(newCenterLatLng, targetZoom, { animate: true, duration: isMobile ? 0.65 : 1.0 });
      };
      const delay = window.innerWidth < 768 ? 60 : mobileView === 'map' ? 300 : 0;
      const timer = setTimeout(performFly, delay);
      return () => clearTimeout(timer);
    }
  }, [selectedProject, map, mobileView]);
  return null;
};

const tileUrl = "https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=cb1_31t5_1_da9a51a59d4f4ea9f8ab44a8";

const AutoFitBounds: React.FC<{ projects: EstateProject[] }> = ({ projects }) => {
  const map = useMap();
  useEffect(() => {
    if (projects.length === 0) return;
    const bounds = L.latLngBounds(projects.map(p => [p.lat, p.lng]));
    if (bounds.isValid()) {
       const timer = setTimeout(() => {
         if (projects.length === 1) map.setView([projects[0].lat, projects[0].lng], 15, { animate: false });
         else map.fitBounds(bounds, { paddingBottomRight: [36, 70], paddingTopLeft: [36, 100], maxZoom: 16, animate: false });
       }, 160);
       return () => clearTimeout(timer);
    }
  }, [projects, map]);
  return null;
};

const futureStation = (s: typeof MRT_STATIONS[number]) => ['萬大中和線','桃捷綠線'].includes(s.lineName);
const dots=MRT_STATIONS.map(s=>L.divIcon({
 className:'station-dot',iconSize:[10,10],iconAnchor:[5,5],
 html:'<div style="background:'+ (futureStation(s)?'#c2c6cb':s.lineColor) +';border:1.5px solid white;border-radius:50%;width:10px;height:10px;box-shadow:0 1px 3px #0003"></div>'
}));
function StationLayer(){
 const map=useMap();
 const [,refresh]=React.useReducer(n=>n+1,0);
 const detailed=map.getZoom()>=15,bounds=map.getBounds().pad(.35);
 useEffect(()=>{
  const update=()=>refresh();
  map.on('moveend resize',update);
  return ()=>{map.off('moveend resize',update)};
 },[map]);
 return <>{MRT_STATIONS.map((station, idx) => bounds.contains([station.lat,station.lng]) && (
          <Marker key={`mrt-${idx}-${detailed}`} position={[station.lat, station.lng]} icon={detailed ? transport(station.lineName==='台鐵',futureStation(station)) : dots[idx]} zIndexOffset={-100}>
            <Tooltip direction="top" offset={[0, detailed ? -36 : -6]} opacity={1} className="rabbit-mrt-tooltip">
              <div className="flex flex-col items-center p-1 font-sans min-w-[90px]">
                 <div className="text-2xl mb-1 filter drop-shadow-sm animate-bounce" dangerouslySetInnerHTML={{ __html: getFluentEmojiHtml('🚉', 32) }}></div>
                 <div className="font-bold text-sm text-stone-700 mb-1">{station.name}</div>
                 <div className="text-[10px] px-2 py-0.5 rounded-full text-white font-bold shadow-sm tracking-wide" style={{ backgroundColor: futureStation(station)?'#717780':station.lineColor }}>{station.lineName}{futureStation(station) ? ' · 未通車（站位約略）' : ''}</div>
              </div>
            </Tooltip>
          </Marker>
        ))}</>;
}
const RabbitMap: React.FC<RabbitMapProps> = ({ 
  projects, 
  selectedId, 
  onSelect, 
  mobileView,
  compareList,
  onAddToCompare,
  onRemoveFromCompare,
  onLayerPick, onArrival, onToggleStation, showMRT,
  themeColor
}) => {
  
  const defaultCenter: [number, number] = [25.045, 121.45]; 
  const selectedProject = projects.find(p => p.id === selectedId);

  return (
    <div className={`h-full w-full rounded-3xl overflow-hidden shadow-inner border-4 ${themeColor === 'pink' ? 'border-white' : themeColor === 'sky' ? 'border-sky-50' : 'border-night-800 bg-night-800'} ${onLayerPick ? "map-with-detail" : "z-0"} relative`}>
      <MapContainer center={defaultCenter} zoom={11} style={{ height: '100%', width: '100%' }} zoomControl={true} scrollWheelZoom={false} zoomSnap={0} zoomDelta={0.5}>
        {/* Reuse overview tiles while detailed tiles are in flight. */}
        <TileLayer url={tileUrl} minZoom={10} maxNativeZoom={9} maxZoom={19} zIndex={1} />
        <TileLayer zIndex={2}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url={tileUrl}
          maxZoom={19}
          updateWhenZooming updateWhenIdle={false}
        />
        <Places onLayerPick={onLayerPick} projects={projects} selected={selectedProject} station={showMRT} toggleStation={onToggleStation}/><Walker theme={themeColor} project={selectedProject} onArrival={onArrival}/><StableWheelZoom /><MapResizer layoutTrigger={mobileView} />
        <AutoFitBounds projects={projects} />
        <MapController selectedProject={selectedProject} mobileView={mobileView} />
        {showMRT && <StationLayer/>}
        <Pane name="projectPins" style={{zIndex:610}}>
        <ProjectMarkers projects={projects} selectedId={selectedId}>{(project) => {
          const isSelected = selectedId === project.id;
          return (
            <Marker 
              pane="projectPins" key={project.id} 
              position={[project.lat, project.lng]} 
              icon={house(project, isSelected)} 
              zIndexOffset={isSelected ? 1000 : 0} 
              eventHandlers={{ 
                click: (e) => { L.DomEvent.stopPropagation(e); onSelect(project.id); } 
              }}
              alt={project.name}
            />
          );
        }}</ProjectMarkers>
        </Pane>
      </MapContainer>
      
      {/* Dark Mode Overlay Tint - REMOVED for clarity based on user feedback */}
    </div>
  );
};

export default RabbitMap;

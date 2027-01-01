import type {EstateProject} from '../types';
import malls from '../utils/malls.json';
import {Roads} from './Roads';
import L from 'leaflet';
import {useEffect,useState,useRef,useReducer} from 'react';
import {useMap,Tooltip} from 'react-leaflet';
import {SmoothMarker} from './SmoothMarker';
import rows from '../utils/places.json';
const mallSize=52;
const townUrl=(k:string)=>'/town-'+k+'.svg?v='+(k==='train'?'choco1':k==='mall'?'tomato1':'soft3');
const icon=(k:string,n:number,future=false)=>L.icon({iconUrl:townUrl(k),iconSize:[n,n],iconAnchor:[n/2,n-2],className:future?'poi-pin station-future':'poi-pin'});
const icons:Record<string,L.Icon>={mall:icon('mall',mallSize),shop:icon('shop',30),park:icon('park',28),school:icon('school',31),metro:icon('metro',36),train:icon('train',36)};
const futureMetro=icon('metro',36,true);
export const transport=(train:boolean,future:boolean)=>future?futureMetro:icons[train?'train':'metro'];
export function Places({station,toggleStation,projects,selected}:{projects:EstateProject[];selected?:EstateProject;station:boolean;toggleStation?:()=>void}){
 const map=useMap(),ref=useRef<HTMLDivElement>(null);
 const [on,set]=useState<string[]>([]);
 const [,refresh]=useReducer(x=>x+1,0);
 useEffect(()=>{
  L.DomEvent.disableClickPropagation(ref.current!);
  L.DomEvent.disableScrollPropagation(ref.current!);
  const update=()=>refresh();
  map.on('moveend resize',update);
  return ()=>{map.off('moveend resize',update)};
 },[map]);
 const bounds=map.getBounds(),near=map.getZoom()>=15;
 function focusNearby(z:number) {
   const center = map.getCenter();
   let anchor = selected;
   if (!anchor) {
     let best = Infinity;
     for (const p of projects) {
       const distance = center.distanceTo([p.lat,p.lng]);
       if (distance < best) { best = distance; anchor = p; }
     }
   }
   map.setView(anchor ? [anchor.lat,anchor.lng] : center,z);
 }
 const visible=near?rows.filter(r=>on.includes(r.type)&&bounds.contains([r.lat,r.lng])):[];
 if(on.includes('mall')&&map.getZoom()>=13)visible.push(...malls.filter(r=>bounds.contains([r.lat,r.lng])));
 return <><div ref={ref} className="poi-controls">
 {toggleStation && <button type="button" aria-pressed={station} onClick={toggleStation}><img src="/town-metro.svg?v=soft3" alt=""/>車站</button>}
 {Object.entries({shop:'超市',mall:'商場',park:'公園',school:'學校'}).map(([k,title])=><button type="button" key={k} aria-pressed={on.includes(k)} onClick={()=>{set(old=>old.includes(k)?old.filter(t=>t!==k):[...old,k]);const z=k==='mall'?13:15;if(!selected&&map.getZoom()<z&&!on.includes(k))focusNearby(z)}}><img src={townUrl(k)} alt=""/>{title}</button>)}
 <Roads/>{!near&&on.some(k=>k!=='mall'||map.getZoom()<13)&&<button type="button" onClick={()=>focusNearby(15)}>放大查看</button>}
 </div>
 {visible.map(r=><SmoothMarker key={[r.type,r.lat,r.lng,r.name].join(':')} position={[r.lat,r.lng]} icon={icons[r.type]} zIndexOffset={r.type==='mall'?-240:-500} title={r.name}><Tooltip direction="top" offset={[0,r.type==='mall'?-mallSize:-30]}>{r.name}</Tooltip></SmoothMarker>)}</>
}


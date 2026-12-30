import type {ThemeColor} from '../App';

import L from 'leaflet';
import {useMap} from 'react-leaflet';
import {useEffect} from 'react';
import {EstateProject} from '../types';
import './town.css';
export function house(p:EstateProject, active:boolean){
 const n=p.score??0, type=n>=90?'rose':n>=80?'tea':'mist';
 const size=active?56:52;
 const label=L.DomUtil.create('span');
 label.textContent=p.name;
 return L.divIcon({className:'v2pin '+(p.annualSales?'unvisited':type)+(active?' chosen':''),iconSize:[size,size],iconAnchor:[size/2,size],html:label.outerHTML+'<img alt="" src="/'+type+'.svg"/>'});
}
export function Walker({project:p,onArrival,theme}:{theme:ThemeColor;project?:EstateProject;onArrival?:(id:string)=>void}){
 const map=useMap();
 useEffect(()=>{
 if(!p)return;
 const node=L.DomUtil.create('div','fenwalk',map.getContainer());
 node.innerHTML='<svg width="180" height="98"><path d="M8 86 Q28 45 87 58 T174 8" fill="none" stroke="#ed527c" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 9"/></svg><div><img alt=""/></div>';
 const img=node.querySelector('img')!;
 const teacher=theme==='sky'?'/bing-guide.png':theme==='dark'?'/sun-guide.png':'/guide.png';
 img.src=theme==='sky'?'/score-run/bing-0.png':theme==='dark'?'/fen-sun.png':'/fen.png';
 new Image().src=teacher;
 const draw=()=>{
 const a=map.latLngToContainerPoint([p.lat,p.lng]);
 node.style.transform='translate('+(a.x-174)+'px,'+(a.y-8)+'px)';
 };
 draw();
 map.on('move resize',draw);
 let timer=0;
 const stop=()=>{clearTimeout(timer);map.off('move resize',draw);node.remove()};
 node.hidden=true;
 timer=window.setTimeout(()=>{
  draw();node.hidden=false;node.classList.add('go');
  const arrive=()=>{
   img.src=teacher;node.classList.add('arrived');
   if((p.score??0)>=90)node.classList.add('bravo');
   timer=window.setTimeout(()=>{
    onArrival?.(p.id);
    node.style.transition='opacity 300ms';node.style.opacity='0';
    timer=window.setTimeout(stop,310);
   },onArrival ? 300 : 1100);
  };
  if(onArrival) node.querySelector("div")!.addEventListener("animationend", e=>{if(e.animationName==="travelFen") arrive()});
  else timer=window.setTimeout(arrive,1450);
 },onArrival ? 760 : 1350);
 return stop;
 },[map,theme,onArrival,p?.id,p?.lat,p?.lng]);
 return null;
}

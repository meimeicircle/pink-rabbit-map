import L from 'leaflet';
import {useEffect,useState} from 'react';
import {useMap} from 'react-leaflet';

type Road={kind:'free'|'fast';bridge:boolean;z:number;box:number[];pts:[number,number][]};
const colors={free:['#b87444','#efac68'],fast:['#387f83','#63b7b7']};
let cache:Promise<Road[]>|undefined;
function load(){
 return cache??=fetch('/roads.json').then(r=>{if(!r.ok)throw Error();return r.json()}).catch(e=>{cache=undefined;throw e});
}
export function Roads(){
 const map=useMap();
 const [on,toggle]=useState(false);
 const [error,setError]=useState(false);
 useEffect(()=>{
 if(!on)return;
 const canvas=L.DomUtil.create('canvas','leaflet-layer leaflet-zoom-hide',map.getPanes().overlayPane);
 canvas.style.pointerEvents='none';
 let rows:Road[]=[],alive=true;
 function paint(){
 const zoom=map.getZoom();
 canvas.hidden=zoom<11;
 if(canvas.hidden)return;
 const size=map.getSize(),d=Math.min(2,devicePixelRatio||1);
 canvas.width=size.x*d;canvas.height=size.y*d;
 canvas.style.width=size.x+'px';canvas.style.height=size.y+'px';
 L.DomUtil.setPosition(canvas,map.containerPointToLayerPoint([0,0]));
 const ctx=canvas.getContext('2d')!;
 ctx.scale(d,d);ctx.lineCap='round';ctx.lineJoin='round';
 const b=map.getBounds().pad(.03),width=Math.min(21,3.5*Math.pow(1.34,zoom-11));
 const groups=new Map<string,{path:Path2D;road:Road}>();
 for(const road of rows){
 const [s,w,n,e]=road.box;
 if(n<b.getSouth()||s>b.getNorth()||w>b.getEast()||e<b.getWest())continue;
 const key=road.z+road.kind+road.bridge;
 if(!groups.has(key))groups.set(key,{path:new Path2D(),road});
 const path=groups.get(key)!.path;
 road.pts.forEach((point,i)=>{const p=map.latLngToContainerPoint(point);if(i)path.lineTo(p.x,p.y);else path.moveTo(p.x,p.y)});
 }
 for(const {path,road} of groups.values()){
 const [edge,fill]=colors[road.kind],a=width,h=a*(road.bridge?.34:.13);
 function stroke(color:string,line:number,y=0,x=0){
 ctx.save();ctx.translate(x,y);ctx.lineWidth=line;ctx.strokeStyle=color;ctx.stroke(path);ctx.restore();
 }
 stroke('#583e3738',a+2,h+1,h*.6);stroke(edge,a+1,h);stroke(edge,a+1);stroke('#fff5df',a);stroke(fill,a*.79);
 if(a>=7){ctx.setLineDash([a*.48,a*.56]);stroke('#fff9e9',1.15);ctx.setLineDash([])}
 }
 }
 function hide(){canvas.hidden=true}
 map.on('zoomstart',hide);map.on('moveend resize',paint);
 load().then(data=>{if(alive){rows=data;paint()}}).catch(()=>{if(alive)setError(true)});
 return ()=>{alive=false;map.off('zoomstart',hide);map.off('moveend resize',paint);canvas.remove()};
 },[map,on]);
 return <button type="button" aria-pressed={on} title="橘色高速公路、藍綠色快速道路" onClick={()=>{setError(false);toggle(!on)}}>{error?'道路載入失敗': <><img src="/town-road.svg?v=soft2" alt=""/>立體道路</>}</button>
}

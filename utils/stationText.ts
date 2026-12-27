import L from 'leaflet';
import {MRT_STATIONS} from '../constants';
import type {EstateProject} from '../types';
import rows from './places.json';

const stations=MRT_STATIONS.filter(s=>!['桃捷綠線','萬大中和線'].includes(s.lineName)&&!s.lineName.includes('輕軌'))
 .map(s=>({...s,name:(s.lineName==='台鐵'?'台鐵':'捷運')+s.name+(s.name.endsWith('站')?'':'站')}));
export const categories=[
 {key:'shop',label:'超市',places:rows.filter(r=>r.type==='shop')},
 {key:'school',label:'學校',places:rows.filter(r=>r.type==='school')},
 {key:'metro',label:'捷運／台鐵',places:stations}
];
function calculate(p:EstateProject){
 const from=L.latLng(p.lat,p.lng);
 return categories.map(({key,label,places})=>{
 const rail=key==='metro';
 const outside=!rail&&(p.lat<24.85||p.lat>25.22||p.lng<121.1||p.lng>121.7);
 let best=rail?Infinity:3000,name='';
 if(!outside)for(const s of places){
  if(!rail&&(Math.abs(s.lat-p.lat)>.03||Math.abs(s.lng-p.lng)>.04))continue;
  const d=from.distanceTo([s.lat,s.lng]);
  if(d<=best){best=d;name=s.name}
 }
 return {key,label,name,distance:name?'約 '+Math.round(best).toLocaleString('zh-TW')+' 公尺':outside?'尚未涵蓋':rail?'暫無站點資料':'3 公里內暫無收錄'};
 });
}
const cache=new WeakMap<EstateProject,ReturnType<typeof calculate>>();
export function nearby(p:EstateProject){
 let result=cache.get(p);
 if(!result){result=calculate(p);cache.set(p,result)}
 return result;
}

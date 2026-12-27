import React, { useEffect, useRef } from 'react';
import { latLng } from 'leaflet';
import type { EstateProject as Project } from '../types';

function nearby(selected: Project[], projects: Project[]) {
  const origin = selected[0];
  const valid = (p: Project) => Number.isFinite(p.lat) && Number.isFinite(p.lng) &&
    Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180 && !!(p.lat || p.lng);
  if (!valid(origin)) return [];
  const here = latLng(origin.lat, origin.lng);
  return projects.filter(p => !selected.some(item => item.id === p.id) && valid(p))
    .map(p => ({ p, meters: here.distanceTo([p.lat, p.lng]) }))
    .filter(row => row.meters <= 3000)
    .sort((a,b) => a.meters - b.meters).slice(0,3-selected.length);
}

export function NearbyChoices({selected, projects, onAdd}: {
  selected: Project[]; projects: Project[]; onAdd: (p: Project) => void;
}) {
  const rows = nearby(selected, projects);
  if (!rows.length) return null;
  return <aside className="mb-3 text-xs">
    <strong>{selected[0].name}附近 · 直線 3 公里內</strong>
    {rows.map(({p, meters}) => <button key={p.id} type="button" onClick={() => onAdd(p)}
      aria-label={'加入 PK ' + p.name}
      className="mt-2 flex w-full items-center justify-between rounded-xl border border-gray-300 bg-gray-100 text-gray-600 shadow-sm hover:bg-gray-200"
      style={{padding:'7px 10px',textAlign:'left'}}>
      <span><b className="block text-sm">{p.name}</b>{p.region} · 約 {Math.round(meters).toLocaleString()} 公尺</span>
      <b className="shrink-0">＋ 加入</b>
    </button>)}
  </aside>;
}

export function SwapChoice({pending, selected, close, replace}: {
  pending: Project; selected: Project[]; close: () => void; replace: (id: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} onCancel={close} aria-labelledby="swap-title"
    className="rounded-3xl border-2 border-pink-100 bg-white p-5 text-stone-700 shadow-xl backdrop:bg-black/40"
    style={{margin:'auto',width:'min(92vw,390px)',maxHeight:'90dvh',overflow:'auto'}}>
    <h2 id="swap-title" className="text-lg font-bold text-pink-600">一次只能選 3 個建案 PK 喔！</h2>
    <p className="my-3 text-sm">想加入「<b>{pending.name}</b>」，要換掉哪一案呢？</p>
    {selected.map(p => <button key={p.id} type="button" onClick={() => replace(p.id)}
      className="mb-3 flex w-full items-center justify-between gap-2 rounded-2xl border border-pink-100 bg-pink-50 p-3 text-left shadow-sm hover:bg-pink-100">
      <span><b className="block">{p.name}</b><small>{p.region}</small></span>
      <b className="shrink-0 text-sm text-pink-600">換掉這案</b>
    </button>)}
    <button type="button" autoFocus className="w-full rounded-xl py-3 font-bold" onClick={close}>取消，保留原清單</button>
  </dialog>;
}

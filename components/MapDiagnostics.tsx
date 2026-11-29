import React, { useEffect, useState } from 'react';
import { useMap } from 'react-leaflet';

type Entry = { ms: number; type: string; detail: Record<string, unknown> };
const started = performance.now();
const entries: Entry[] = [];
let dropped = 0;
export function recordMapDiagnostic(type: string, detail: Record<string, unknown> = {}) {
  entries.push({ ms: Math.round(performance.now() - started), type, detail });
  if (entries.length > 10000) { entries.shift(); dropped++; }
}

export default function MapDiagnostics() {
  const map = useMap();
  const [open, setOpen] = useState(true);
  const [, refresh] = useState(0);
  useEffect(() => {
    const container = map.getContainer();
    let lastWheel: number | null = null;
    const wheel = (event: WheelEvent) => {
      lastWheel = performance.now();
      recordMapDiagnostic('wheel', {
        deltaX: event.deltaX, deltaY: event.deltaY, deltaMode: event.deltaMode,
        ctrlKey: event.ctrlKey, trusted: event.isTrusted, zoom: map.getZoom(),
      });
    };
    let moving = false;
    const zoom = (event: { type: string }) => {
      if (event.type === "movestart") moving = true;
      if (event.type === "moveend") moving = false;
      recordMapDiagnostic(event.type, {
      zoom: map.getZoom(), sinceWheelMs: lastWheel === null ? null : Math.round(performance.now() - lastWheel),
    });
    };
    const input = (event: Event) => recordMapDiagnostic(event.type,
      event instanceof KeyboardEvent ? { key: event.key } : {});
    container.addEventListener('wheel', wheel, { passive: true, capture: true });
    for (const type of ['pointerdown', 'pointerup', 'dblclick', 'keydown']) container.addEventListener(type, input, true);
    map.on('zoomstart zoom zoomend movestart moveend viewreset viewprereset', zoom);
    recordMapDiagnostic('diagnostics-attached', { zoom: map.getZoom(), minZoom: map.getMinZoom(), maxZoom: map.getMaxZoom() });
    const timer = window.setInterval(() => { if (!moving) refresh(n => n + 1); }, 300);
    return () => {
      clearInterval(timer);
      container.removeEventListener('wheel', wheel, true);
      for (const type of ['pointerdown', 'pointerup', 'dblclick', 'keydown']) container.removeEventListener(type, input, true);
      map.off('zoomstart zoom zoomend movestart moveend viewreset viewprereset', zoom);
      recordMapDiagnostic('diagnostics-detached');
    };
  }, [map]);
  const download = () => {
    recordMapDiagnostic('export');
    const data = { version: 8, exportedAt: new Date().toISOString(), userAgent: navigator.userAgent,
      viewport: [innerWidth, innerHeight], devicePixelRatio, dropped, entries };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = `rabbit-map-diagnostic-${Date.now()}.json`; a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const button: React.CSSProperties = { background: '#fff', color: '#831843', border: '1px solid #f9a8d4', borderRadius: 6, padding: '5px 8px', cursor: 'pointer' };
  return <aside aria-label="地圖診斷面板" onWheel={e => e.stopPropagation()} onClick={e => e.stopPropagation()}
    style={{ position: 'fixed', top: 85, right: 18, zIndex: 6000, width: open ? 340 : 'auto', maxWidth: '90vw', background: '#fff7fb', color: '#3f2535', padding: 12, border: '2px solid #ec4899', borderRadius: 12, fontSize: 12, boxShadow: '0 4px 18px #0003' }}>
    <button style={button} onClick={() => setOpen(!open)}>{open ? '收合診斷面板' : '展開診斷面板'}</button>
    {open && <>
      <p style={{ margin: '8px 0' }}>診斷版 v8・連續縮放｜縮放 {map.getZoom().toFixed(2)}｜紀錄 {entries.length} 筆</p>
      <p>先清空 → 滑鼠移到地圖滾一格 → 放手等 5 秒 → 若異常按「標記異常」→ 匯出。</p>
      <p style={{ margin: '6px 0' }}>僅記錄於本頁記憶體；不自動上傳。重新整理會清空。</p>
      <div style={{ display: 'flex', gap: 6, margin: '8px 0' }}>
        <button style={button} onClick={() => { entries.length = 0; dropped = 0; recordMapDiagnostic('clear', { zoom: map.getZoom() }); refresh(n => n + 1); }}>清空</button>
        <button style={button} onClick={() => { recordMapDiagnostic('user-mark-problem', { zoom: map.getZoom() }); refresh(n => n + 1); }}>標記異常</button>
        <button style={button} onClick={download}>匯出紀錄</button>
      </div>
      <pre style={{ maxHeight: 150, overflow: 'auto', whiteSpace: 'pre-wrap', fontSize: 10 }}>{entries.slice(-8).map(e => `${(e.ms / 1000).toFixed(2)}s ${e.type} ${JSON.stringify(e.detail)}`).join('\n')}</pre>
    </>}
  </aside>;
}

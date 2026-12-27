import type {ThemeColor} from '../App';
import GuideHeading from './GuideHeading';
import {useEffect,useRef} from 'react';


export default function LifeGuide({close,theme}:{theme:ThemeColor;close:()=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
  const dialog=ref.current!;
  dialog.showModal();
  return ()=>dialog.close();
 },[]);
 return <dialog ref={ref} aria-labelledby="life-title" onCancel={close} onClick={e=>{if(e.target===ref.current)close()}} className="m-auto rounded-3xl bg-[#fffaf6] text-stone-700 shadow-xl backdrop:bg-black/40" style={{width:'min(420px,92vw)',maxHeight:'90dvh',padding:0}}>
 <GuideHeading theme={theme} kind="life" title="生活機能怎麼看？" close={close}/>
 <div className="px-5 pt-1 pb-5">
 <p className="my-3 rounded-2xl bg-emerald-50 p-3 font-bold text-emerald-800">先挑喜歡的房子，再打開附近的生活機能，才不會找不到小房子喔！</p>
 <p className="text-sm leading-relaxed">地圖預設只開啟車站。點選建案後，資訊卡會列出最近的超市、學校和捷運或台鐵站，不用先開圖層。</p>
 <div className="my-3 space-y-2">{[
 ['metro','車站','放大後，圓點會變成立體列車。淡灰色表示尚未通車。'],
 ['shop','超市、商場','想找買菜、逛街的地方？開這兩項。'],
 ['park','公園、學校','看看附近的綠地和學校位置。']
 ].map(([k,t,d])=><div key={k} className="raised-card rounded-2xl bg-white p-3 flex gap-3 items-center"><img width="32" src={'/town-'+k+'.svg?v=soft2'} alt=""/><div className="text-sm"><b>{t}</b><p>{d}</p></div></div>)}</div>
 <p className="text-sm leading-relaxed">關閉建案卡，點地圖右上角的圖層按鈕，再點一次就能隱藏。也可以開啟立體道路看高速公路和快速道路。</p>
 <p className="text-xs mt-3 text-stone-500">距離依收錄地點直線估算，學校位置不代表學區。生活機能不計入跑分。</p>
 <button type="button" onClick={close} className="w-full mt-4 py-3 rounded-2xl bg-pink-500 text-white font-bold">知道了，去找房子！</button>
 </div></dialog>
}

import {drawAnalysis} from './MarketAnalysis'
import {ChevronRight, X} from 'lucide-react'
import './market.css'
import React from 'react'
import market from './market.json'

export type Room = {priced:number;decor:{count:number;avg:number|null};count:number;unit:number[];total:number[];avg:number|null}
export type Item = Room & {office?:Room;officeHistory?:Room;history:Room[];half:Room[]}
const lookup = (name:string): Item|undefined =>
  Object.prototype.hasOwnProperty.call(market.data,name) ? (market.data as Record<string,Item>)[name] : undefined
// 與房型明細的「全部成交」共用資料，不受近半年成交量限制。
export function matchesMarket(name:string, keyword:string):boolean {
  const key=keyword.trim()
  if(!key) return false
  const item=lookup(name)
  if(!item) return false
  return ('事務所'.includes(key) && (item.officeHistory?.count ?? 0)>0)
    || ('含裝潢'.includes(key) && (item.history.some(room=>room.decor.count>0) || (item.officeHistory?.decor.count ?? 0)>0))
}
export const marketEnd = market.end.replace(/-/g, '/')
export function RecentMarket({name,theme,detail=false}:{name:string;theme:string;detail?:boolean}) {
  const m=lookup(name)
  const ink=theme==='dark'?'#245342':theme==='sky'?'#24557d':'#963456'
  if(detail) return <MarketCard key={name} name={name} m={m} ink="#5C4B47" paper="#F5EFEA"/>
  return <section data-market={name} style={{flexShrink:0,textAlign:'right',lineHeight:1.4,fontSize:12,fontWeight:600,color:'#726460'}}>
    {m?.avg!=null ? <>
      <strong style={{display:'block',fontSize:18,color:ink}}>{m.avg.toFixed(1)}<small style={{fontSize:12}}> 萬/坪</small></strong>
      近半年均價
    </> : <span style={{lineHeight:'25px'}}>{!m?'尚無實登資料':m.count?'暫無一般均價':'近半年無銷售'}</span>}
  </section>
}
export const priceNote='成交含裝潢、特殊交易及露臺戶，均排除於一般行情。含裝潢均價不拆裝潢費，排除特殊交易及露臺戶。解約不計。'
export const hasDecor=(name:string,room:number)=>!!lookup(name)?.history[room-1]?.decor.count
export function roomPrice(name:string,room:number,kind:'count'|'unit'|'total'|'decor') {
  const r=lookup(name)?.history[room-1]
  if(!r) return '尚無行情'
  if(kind==='count') return r.count+' 筆'
  if(kind==='decor') return decorPrice(r)
  const value=kind==='unit'?avgPrice(r.avg):[...new Set(r.total.map(v=>v.toLocaleString('zh-TW',{maximumFractionDigits:2})))].join('～')||'—'
  return <strong style={{fontSize:kind==='unit'?'1.22em':'1.03em',fontVariantNumeric:'tabular-nums'}}>{value}</strong>
}
function decorPrice(r:Room){
  return r.decor.count ? <span style={{color:'#83522c'}}>{avgPrice(r.decor.avg)} <small>（{r.decor.count} 筆）</small></span> : '—'
}
const spanPrice=(pair:number[],unit=false)=>pair.length
  ? [...new Set(pair.map(n=>(unit?Math.floor(n):Math.round(n)).toLocaleString('zh-TW')))].join('～') : '—'
const avgPrice=(v:number|null)=>v==null?'—':v.toFixed(1)

function MarketCard({name,m,ink,paper}:{name:string;m?:Item;ink:string;paper:string}){
  const box=React.useRef<HTMLDialogElement>(null)
  const [recent,setRecent]=React.useState(false)
  const [chart,setChart]=React.useState('')
  const [busy,setBusy]=React.useState(false)
  async function preview(){
    if(!m) return
    setBusy(true)
    try {
      setChart(await drawAnalysis(name,m,marketEnd,avgPrice))
    } catch {
      window.alert('圖卡製作失敗，請確認網路後再試一次。')
    } finally { setBusy(false) }
  }
  const homes=recent?m?.half:m?.history
  const office=recent?m?.office:m?.officeHistory
  const rows=homes && office ? [...homes,office] : homes
  const canOpen=!!m?.officeHistory || m?.history.some(r=>r.count)
  const dates=(recent?market.start.replace(/-/g,'/'):'2020/01/01')+' ～ '+marketEnd
  return <div className="price-panel" style={{'--price':ink,'--tint':paper} as React.CSSProperties}>
    <button type="button" aria-label="近半年實價" aria-haspopup="dialog" disabled={!canOpen}
      onClick={()=>{setChart('');setRecent(false);box.current?.showModal()}} className="price-front">
      <span className="price-heading"><span className="price-icon" aria-hidden="true">📊</span>近半年{m?.officeHistory && "住宅"}成交
        {m && <b className="raised-label">{m.count} 筆</b>}
      </span>
      {m?.count ? <span className="price-grid">
        <span>單價範圍</span><strong>{spanPrice(m.unit,true)} 萬/坪</strong>
        <span>平均單價</span><strong className="price-average">{avgPrice(m.avg)} 萬/坪</strong>
        <span>總價範圍</span><strong>{spanPrice(m.total)} 萬</strong>
        {m.decor.count>0&&<><span>含裝潢均價</span><strong>{avgPrice(m.decor.avg)} 萬/坪（{m.decor.count} 筆）</strong></>}
      </span> : <span className="price-empty">{m?'近半年無符合條件的住宅成交':'尚無可用行情'}</span>}
      {m?.office && m.office.count>0 && <span className="office-summary">
        <span>事務所均價</span><strong>{avgPrice(m.office.avg)} 萬/坪</strong>
        <small>近半年另計 {m.office.count} 筆・依實登用途及格局判定</small>
      </span>}
      <span className="price-foot">實登資料收錄至 {marketEnd.slice(0,7)}{canOpen&&<b>看房型明細 <ChevronRight size={14}/></b>}</span>
    </button>
    <dialog ref={box} aria-label={name+'房型成交明細'} className="price-dialog" onClick={e=>{if(e.target===box.current)box.current.close()}}>
      <div style={{padding:'clamp(12px,4vw,26px)'}}>
        <button type="button" aria-label="關閉房型明細" className="price-x" onClick={()=>box.current?.close()}><X size={20}/></button>
        <div style={{fontWeight:800,fontSize:20,paddingRight:40}}>{name}</div>
        <div style={{color:ink,fontSize:14}}>預售屋房型成交明細</div>
        {chart ? <>
          <div className="analysis-actions">
            <button type="button" onClick={()=>setChart('')}>回房型明細</button>
            <a href={chart} download={name+'-成交分析-'+market.end+'.png'}>下載分析圖卡 PNG</a>
          </div>
          <img src={chart} alt={name+' 各房型全部成交與近半年量價對照'} style={{width:'100%',borderRadius:14}}/>
          <p className="price-help">也可以長按圖片儲存到手機。</p>
        </> : <>
        <div className="analysis-actions">
          <button type="button" disabled={busy} onClick={preview}>{busy?'製作中…':'📊 成交分析圖卡｜全部 vs 近半年'}</button>
        </div>
        <div className="price-tabs">{['全部成交','近半年'].map((label,i)=><button type="button" key={i} aria-pressed={recent===!!i} onClick={()=>setRecent(!!i)}>{label}</button>)}</div>
        <p style={{fontSize:13,marginBottom:12}}>{dates}</p>
        <table aria-label="各房型實價"><thead><tr><th>房型</th>{[1,2,3].map(r=><th key={r}>{r} 房</th>)}{office&&<th>事務所</th>}</tr></thead>
        <tbody>{['成交筆數','一般單價','一般均價','一般總價'].map((label,i)=><tr key={label}><th scope="row">{label}{i>0&&<small>{i===3?'萬':'萬/坪'}</small>}</th>
        {rows?.map((r,j)=><td key={j}>{[r.count+' 筆',spanPrice(r.unit,true),avgPrice(r.avg),<span className="market-range">{spanPrice(r.total).split('～').map((v,k)=><React.Fragment key={k}>{k>0&&<>～<wbr/></>}<span style={{whiteSpace:'nowrap'}}>{v}</span></React.Fragment>)}</span>][i]}</td>)}</tr>)}
        {rows?.some(r=>r.decor.count>0)&&<tr><th scope="row">含裝潢均價<small>萬/坪</small></th>{rows.map((r,j)=><td key={j}>{decorPrice(r)}</td>)}</tr>}
        </tbody></table>
        <p className="price-help">{office&&<>事務所依實登用途及格局判定，與住宅分開統計。<br/></>}{priceNote}<br/>單價扣除車位，總價含所購車位。單價範圍省略小數，均價保留一位。<br/>「—」表示沒有符合條件的價格資料。</p></>}
      </div>
    </dialog>
  </div>
}

import React,{useState} from 'react'
import feed from './salesBoard.json'
import type {EstateProject} from '../types'
import {renderBoard} from './renderBoard'


type RecordRow={limits:number[];city:string;area:string;name:string;all:number;homes:number;avg:number|null;decor:number|null}
const periods:Record<string,RecordRow[]>=feed.periods
const last=feed.end.slice(0,7)
const months=Object.keys(periods).filter(k=>/^\d{4}-/.test(k)).sort().reverse()
const initial=months[feed.partial?1:0]||last
function shift(k:string,n:number){
  const date=new Date(k+'-01T00:00:00Z')
  date.setUTCMonth(date.getUTCMonth()+n)
  return date.toISOString().slice(0,7)
}
function change(now:number,prev:number|null){
  if(!prev)return '—'
  const rate=(now-prev)*100/prev
  return (rate>0?'+':'')+rate.toFixed(1)+'%'
}
type Props={trend:boolean;projects:EstateProject[];compareList:EstateProject[];open:(id:string)=>void;add:(p:EstateProject)=>void;remove:(id:string)=>void}

export default function SalesBoard({trend,projects,compareList,open,add,remove}:Props){
  const [city,setCity]=useState('新北市')
  const [area,setArea]=useState('')
  const [month,setMonth]=useState(initial)
  const [scope,setScope]=useState<'homes'|'all'>('all')
  const [range,setRange]=useState('month')
  const [pictures,setPictures]=useState<string[]>([])
  const [sheet,setSheet]=useState(0)

  const [busy,setBusy]=useState(false)
  const [error,setError]=useState(false)
  const key=trend||range==='month'?month:range
  const partial=feed.partial&&key===last
  const title=city+area
  const scopeText=scope==='all'?'含店辦':'住宅'
  const date=key==='year'?feed.end.slice(0,4)+' 年累計至 '+feed.end:key==='half'?'近半年 '+feed.start+' ～ '+feed.end:key+(partial?'（截至 '+feed.end.slice(8)+' 日）':'')
  const areas=React.useMemo(()=>[...new Set(months.flatMap(m=>periods[m].filter(x=>x.city===city).map(x=>x.area)))].sort(),[city])
  const matches=(x:RecordRow)=>x.city===city&&(!area||area===x.area)
  const count=(k:string)=>periods[k]?.reduce((sum,x)=>sum+(matches(x)?x[scope]:0),0)??null
  const total=count(key)??0
  const byName=new Map(projects.map(p=>[p.name,p]))
  const sorted=periods[key].filter(r=>matches(r)&&r.name&&r[scope]>0).sort((a,b)=>b[scope]-a[scope]||a.name.localeCompare(b.name,'zh-TW'))
  const levels=[...new Set(sorted.map(r=>r[scope]))].slice(0,10)
  const rows=sorted.filter(r=>levels.includes(r[scope])).map(r=>{
    const project=byName.get(r.name)
    const score=project?.score&&!project.annualSales?project.score+' 分':'還沒看'
    const price=r.avg!=null?r.avg.toFixed(1):r.decor!=null?'裝潢 '+r.decor.toFixed(1):'—'
    return {...r,project,score,price,rank:levels.indexOf(r[scope])+1,count:r[scope]}
  })
  const bars=months.filter(m=>m<=month).slice(0,12).reverse().map(m=>({m,n:count(m)??0}))
  const peak=Math.max(1,...bars.map(x=>x.n))
  const metrics=[['成交量',total+' 筆'],['月增率',partial?'未結月':change(total,count(shift(month,-1)))],['年增率',partial?'未結月':change(total,count(shift(month,-12)))]]
  const note=scope==='all'?'預售成交量含店面、事務所，不含廠辦及解約。'+(trend?'':'價格僅統計住宅，排除店面及事務所。'):'預售住宅含 4 房以上，排除一樓、店面、事務所及解約。'
  const prices='住宅均價扣車位，排除特殊交易、露臺及含裝潢。僅有含裝潢均價時另標示。'
  const heading=trend?'成交量趨勢':'預售屋成交王 TOP 10'
  const filename=[title,key,scopeText,heading].join('-')
  async function download(){
    setBusy(true);setError(false)
    try{
      const src=await renderBoard({title,heading,scopeText,date,trend,total,rows,bars,metrics,monthly:range==='month',partial,previous:count(shift(month,-1)),end:feed.end,note,prices})
      const a=document.createElement('a')
      a.download=filename+(src.length>1?'-1':'')+'.png'
      a.href=src[0]
      setSheet(0)
      setPictures(src)
      a.click()
    }catch{setError(true)}finally{setBusy(false)}
  }
  return <div className="sales-board">
    <div className="sb-controls">
      <select aria-label="縣市" value={city} onChange={e=>{setCity(e.target.value);setArea('')}}><option>新北市</option><option>桃園市</option></select>
      <select aria-label="行政區" value={area} onChange={e=>setArea(e.target.value)}><option value="">全市</option>{areas.map(a=><option key={a}>{a}</option>)}</select>
      <select aria-label="成交用途" value={scope} onChange={e=>setScope(e.target.value==='all'?'all':'homes')}><option value="all">含店辦</option><option value="homes">住宅</option></select>
      {!trend&&<select aria-label="統計期間" value={range} onChange={e=>setRange(e.target.value)}><option value="month">單月</option><option value="half">近半年</option><option value="year">今年累計</option></select>}
      {(trend||range==='month')&&<select aria-label={trend?'趨勢截止月':'成交月份'} value={month} onChange={e=>setMonth(e.target.value)}>{months.map(m=><option key={m} value={m}>{m}{feed.partial&&m===last?' 未結月':''}</option>)}</select>}
    </div>
    <div className="sb-title"><div><small>{date} · {scopeText}</small><h3>{title} {trend?heading:<>預售屋成交王 <span>TOP 10</span></>}</h3></div>
      <button disabled={busy||(!trend&&!rows.length)} onClick={download}>{busy?'製作中…':'↓ 下載 '+(trend?'趨勢':'榜單')+'圖卡'}</button></div>
    {error&&<p role="alert">圖卡製作失敗，請再試一次。</p>}
    {pictures.length>0&&<dialog className="sb-preview" ref={el=>{if(el&&!el.open)el.showModal()}} onClose={()=>setPictures([])}><button onClick={()=>setPictures([])}>關閉預覽 ×</button><p>手機也可以長按圖片儲存</p>{pictures.length>1&&<div className="sb-pages"><p>並列較多，已分成 {pictures.length} 張。第 1 張已送出下載。</p>
      {pictures.map((url,i)=><button key={i} aria-pressed={sheet===i} onClick={()=>setSheet(i)}>第 {i+1} 張</button>)}
      <a href={pictures[sheet]} download={filename+'-'+(sheet+1)+'.png'}>下載第 {sheet+1} 張</a></div>}
      <img src={pictures[sheet]} alt={heading}/></dialog>}
    {trend?<><div className="sb-metrics">{metrics.map(([k,v])=><div key={k}>{k}<b>{v}</b></div>)}</div>
      <p>點選柱子切換截止月份，最多顯示 12 個月。</p>
      <div className="sb-scroll" ref={el=>{if(el)el.scrollLeft=el.scrollWidth}}>
        <div className="sb-bars">{bars.map(({m,n})=><button key={m} aria-label={m+' 成交 '+n+' 筆'} aria-pressed={m===month} onClick={()=>setMonth(m)}><strong>{n}</strong><i style={{height:160*n/peak}}/>{m.slice(2).replace('-','/')}</button>)}</div>
      </div></>:<>
      <p><b>{title}共 {total.toLocaleString()} 筆</b> · 同量並列，點有底線的案名看地圖。</p>
      <div className="sb-list">
        <div className="sb-row sb-head"><span>排名</span><span>建案／區域</span><span>成交</span><span>住宅均價<br/>萬／坪</span><span>評分</span></div>
        {rows.map(r=>{
          const p=r.project,chosen=p&&compareList.some(x=>x.id===p.id)
          return <div className="sb-row" data-rank={r.rank} key={r.area+r.name}>
            <b>{r.rank}</b>
            <div>{p?<button className="sb-name" onClick={()=>open(p.id)}>{r.name}</button>:r.name}
              <small>{r.area} {p?<button className="sb-pk" disabled={!chosen&&compareList.length>=3} onClick={()=>chosen?remove(p.id):add(p)}>{chosen?'✓ 已加入':compareList.length>=3?'PK 已滿':'+ PK'}</button>:'· 未收錄'}</small></div>
            <strong>{r.count}</strong><span>{r.price}</span><span>{r.score}</span>
          </div>
        })}
        {!rows.length&&<p>這個範圍沒有可列榜的成交建案。</p>}
      </div></>}
    <p className="sb-foot">內政部實價登錄 · 資料收錄至 {feed.end}，後續可能補登。{note}{!trend&&prices}{partial&&'本月資料未完整，不計增減率。'}</p>
  </div>
}


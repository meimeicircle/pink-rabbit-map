type Snapshot={monthly:boolean;partial:boolean;previous:number|null;title:string;heading:string;scopeText:string;date:string;trend:boolean;total:number;end:string;note:string;prices:string
 rows:{limits:number[];rank:number;name:string;score:string;area:string;count:number;price:string}[]
 bars:{m:string;n:number}[];metrics:string[][]}

export async function renderBoard(s:Snapshot){
  async function art(file:number){
    const image=new Image()
    image.src=import.meta.env.BASE_URL+'board/'+file+'.png'
    await image.decode()
    return image
  }
  const [fen,bing]=await Promise.all([art(s.trend?6:10),art(s.trend?2:8),document.fonts.load('700 36px "jf-openhuninn"')])
  if(!s.trend){
    const pages=Math.ceil(s.rows.length/15)
    const perPage=Math.ceil(s.rows.length/pages)
    return Array.from({length:pages},(_,i)=>rankingCard(s,fen,bing,i,pages,perPage))
  }
  const canvas=document.createElement('canvas')
  canvas.width=1440
  const footer=1010
  canvas.height=footer+180
  const c=canvas.getContext('2d')!
  const ink='#3f3940',blue='#295689',rose='#ae315b'
  function box(x:number,y:number,w:number,h:number,r:number,bg:string|CanvasGradient){
    c.fillStyle=bg;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
  }
  function text(str:string,x:number,y:number,size:number,color=ink,max=1340){
    c.textAlign='center';c.textBaseline='middle';c.font='700 '+size+'px "jf-openhuninn",sans-serif'
    c.fillStyle=color;c.fillText(str,x,y,max)
  }
  const bg=c.createLinearGradient(0,0,1440,canvas.height)
  bg.addColorStop(0,'#ffe1ea');bg.addColorStop(.5,'#fffaf4');bg.addColorStop(1,'#deefff')
  box(0,0,1440,canvas.height,0,bg)
  c.drawImage(fen,32,4,290,290);c.drawImage(bing,1130,16,265,265)
  text(s.title+'   ·   '+s.scopeText,720,60,43,blue,800)
  text(s.heading,720,149,73,rose,792)
  text(s.date+'   ｜   '+s.total.toLocaleString()+' 筆',720,238,37,ink,800)
  box(40,304,1360,footer-304,30,'white')
  if(s.trend){
    s.metrics.forEach(([k,v],i)=>{const x=280+440*i;box(x-198,340,396,138,26,i===0?'#ffebf1':'#eaf4ff');text(k,x,380,32);text(v,x,437,49,i?blue:rose)})
    const peak=Math.max(1,...s.bars.map(b=>b.n)),step=1280/s.bars.length
    for(let i=0;i<4;i++)box(80,908-i*108,1280,2,0,'#ede8e6')
    s.bars.forEach(({m,n},i)=>{
      const x=80+(i+.5)*step,h=n/peak*327
      if(n)box(x-32,908-h,64,h,14,i===s.bars.length-1?'#ed6996':'#79aae2')
      text(String(n),x,878-h,33,ink,98);text(m.slice(2).replace('-','/'),x,953,28,blue)
    })
  }
  text('內政部實價登錄  ·  收錄至 '+s.end+'  ｜  '+s.note,720,footer+39,28)
  text(s.trend?'以成交月份統計，後續可能補登。未結月不計增減率。':s.prices+' 同量並列。',720,footer+83,26)
  text('粉粉兔看房地圖   ·   threads_@rabbitpinkpink 看房粉粉兔',720,footer+138,34,rose)
  return [canvas.toDataURL('image/png')]
}

// 同一張圖的角色台詞、表格與統計期間都來自目前的篩選結果。
function commentary(s:Snapshot){
  const first=s.rows[0],second=s.rows[1]
  const ties=s.rows.filter(r=>r.rank===1).length
  const fen=ties>1?['居然有 '+ties+' 案並列第一！','都成交了 '+first.count+' 筆耶！']
    :second&&first.count-second.count===1?['第一名賣了 '+first.count+' 筆！','只贏第二名 1 筆耶！']
    :second?['冠軍成交 '+first.count+' 筆！','比第二名多 '+(first.count-second.count)+' 筆～']
    :['這次只有一案上榜','成交 '+first.count+' 筆喔！']
  const total=s.total.toLocaleString('zh-TW')
  let bing=['這段期間共 '+total+' 筆','來看看誰上榜啦！']
  if(s.partial)bing=['這個月已有 '+total+' 筆','還沒整月，再等等喔！']
  else if(s.monthly&&s.previous!=null){
    const delta=s.total-s.previous
    bing=['這個月共 '+total+' 筆',delta===0?'跟上個月一樣耶！':'比上個月'+(delta>0?'多 ':'少 ')+Math.abs(delta)+' 筆'+(delta>0?'！':'喔～')]
  }else if(!s.monthly&&s.total){
    bing=['這段期間共 '+total+' 筆','冠軍占了 '+(first.count/s.total*100).toFixed(1)+'%！']
  }
  return [fen,bing]
}

function rankingCard(s:Snapshot,fen:HTMLImageElement,bing:HTMLImageElement,page:number,pages:number,perPage:number){
  const rows=s.rows.slice(page*perPage,(page+1)*perPage)
  const canvas=document.createElement('canvas')
  const W=2100, top=444, h=Math.max(46,Math.min(89,Math.floor(910/rows.length)))
  const foot=top+h*rows.length
  canvas.width=W
  canvas.height=foot+151
  const c=canvas.getContext('2d')!
  const rose='#b32c57',ink='#423039',navy='#214777',blue='#2366a6'
  function grad(y:number,height:number,start:string,end:string){
    const g=c.createLinearGradient(0,y,0,y+height)
    g.addColorStop(0,start);g.addColorStop(1,end)
    return g
  }
  function box(x:number,y:number,w:number,height:number,r:number,bg:string|CanvasGradient){
    c.fillStyle=bg;c.beginPath();c.roundRect(x,y,w,height,r);c.fill()
  }
  function text(str:string,x:number,y:number,size:number,color=ink,width=1900,outline=0){
    c.font='700 '+size+'px "jf-openhuninn",sans-serif'
    c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
    if(outline){c.lineWidth=outline;c.strokeStyle='white';c.strokeText(str,x,y,width)}
    c.fillStyle=color;c.fillText(str,x,y,width)
  }
  function circle(x:number,y:number,r:number,color:string){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()
  }
  box(0,0,W,canvas.height,0,grad(0,380,'#a8d8ff','#fff7ed'))
  box(0,352,W,canvas.height-352,0,grad(352,foot,'#ffddd9','#ffe9ef'))
  for(const x of [60,595,1460,1990]){
    circle(x,70,63,'#ffffff85');circle(x+73,62,47,'#ffffff99')
    box(x-112,62,290,52,26,'#ffffffc9')
  }
  // Pastel skyline along the waterfront
  for(let i=0;i<40;i++){
    const x=i*54-15,y=225+Math.round(39*Math.sin(i*8)+19*Math.sin(i*3))
    box(x,y,51,356-y,5,['#96bce1','#f2c0c2','#a2d4df','#b3c5e4'][i%4])
    for(let j=y+9;j<337;j+=21)for(let k=0;k<3;k++)box(x+6+14*k,j,9,12,2,'#fff5dc')
    circle(x,339,21+i%5*3,i%2?'#95cfae':'#70b9a2')
  }
  box(0,340,W,20,0,'#91ccdb')
  const [left,right]=commentary(s)
  function bubble(x:number,lines:string[],accent:string,side:number){
    const tail=x+side*160
    box(x-235,49,470,153,60,accent)
    box(x-235,42,470,153,60,'#fffdfb')
    c.beginPath();c.moveTo(tail-34,182);c.lineTo(tail+side*54,238);c.lineTo(tail+34,182);c.fill()
    text(lines[0],x,90,37,ink,425)
    text(lines[1],x,146,41,accent,432)
  }
  bubble(527,left,rose,-1);bubble(1573,right,blue,1)
  c.drawImage(fen,-9,8,357,357);c.drawImage(bing,1724,-1,370,370)
  box(783,24,534,65,32,navy)
  text(s.title+' · '+s.scopeText,1050,57,38,'white',485)
  text('預售屋成交王',1050,149,82,ink,520,17)
  text('TOP 10',1050,245,102,'#e84273',480,20)
  box(660,302,780,52,26,'#fffaf2')
  text(s.date+(pages>1?'   ·   第 '+(page+1)+' / '+pages+' 頁':''),1050,329,34,navy,758)
  box(22,361,2056,foot-338,41,'#ebbec8')
  box(22,356,2056,foot-340,41,'white')
  box(32,365,2036,78,32,grad(365,78,'#476ba4','#233f70'))
  const centers=[100,427,815,1008,1188,1415,1649,1918]
  const labels=['排名','建案名稱','粉粉兔評分','區域','成交量','單價範圍','平均單價','總價範圍']
  labels.forEach((label,i)=>text(label,centers[i],405,35,'white'))
  function crown(rank:number,y:number){
    const [dark,light,shade]=[['#cc7907','#fff597','#ffb311'],['#73849d','#f6faff','#abbaCF'],['#b5592e','#ffdcaf','#ef8c54']][rank-1]
    c.save();c.translate(100,y);const scale=Math.min(1,h/70);c.scale(scale,scale)
    c.beginPath();c.moveTo(-33,22);c.lineTo(-43,-17);c.lineTo(-19,-6);c.lineTo(0,-27);c.lineTo(19,-6);c.lineTo(43,-17);c.lineTo(33,22);c.closePath()
    c.fillStyle=grad(-20,40,light,shade);c.fill();c.strokeStyle=dark;c.lineWidth=3;c.stroke()
    for(const dx of [-43,0,43])circle(dx,dx?-17:-26,5,dark)
    box(-34,19,68,6,3,dark);text(String(rank),0,3,32,'#492d24')
    c.restore()
  }
  function span(a:number,b:number,unit=false){
    const format=(n:number)=>(unit?Math.floor(n):Math.round(n)).toLocaleString('zh-TW')
    return [...new Set([format(a),format(b)])].join('～')
  }
  rows.forEach((r,i)=>{
    const y=top+i*h,mid=y+h/2,sz=Math.min(38,h*.57)
    if(i%2)box(38,y,2024,h,10,'#fff5f7')
    box(1103,y,170,h,6,i%2?'#ffeab6':'#fff3d2')
    if(i)box(45,y,2010,2,0,'#f2e5e7')
    if(r.rank<4)crown(r.rank,mid)
    else text(String(r.rank),100,mid,sz,navy)
    text(r.name,427,mid,sz,ink,494)
    const seen=r.score!=='還沒看'
    box(731,mid-h*.36,168,h*.72,h*.36,seen?'#ffdbe5':'#ece9e9')
    text(r.score,815,mid,sz*.89,seen?rose:'#685f63',156)
    text(r.area,1008,mid,sz,ink,166)
    text(String(r.count),1188,mid,sz+6,rose,149)
    const [lo,hi,min,max]=r.limits
    text(r.limits.length?span(lo,hi,true):'—',1415,mid,sz,ink,245)
    text(r.price,1649,mid,sz,blue,207)
    text(r.limits.length?span(min,max):'—',1918,mid,sz,ink,282)
  })
  text('內政部實價登錄  ·  收錄至 '+s.end+'  ｜  '+s.note+'  同量並列。',1050,foot+53,29,navy)
  text('住宅單價扣車位（萬／坪）・總價含所購車位（萬）・排除特殊交易及露臺戶，均價標「裝潢」時整列價格採含裝潢戶。',1050,foot+91,27,ink)
  text('粉粉兔看房地圖   ·   threads_@rabbitpinkpink 看房粉粉兔',1050,foot+129,30,rose)
  return canvas.toDataURL('image/png')
}

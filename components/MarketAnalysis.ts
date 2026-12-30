import type {Item,Room} from './Market'

async function chartImage(key:string) {
  const img=new Image()
  img.src=import.meta.env.BASE_URL+key+'-analysis.png'
  await img.decode()
  return img
}

export async function drawAnalysis(name:string,m:Item,end:string,
  mean:(v:number|null)=>string) {
  const [fen,bing,reminder]=await Promise.all([chartImage('fen'),chartImage('bing'),chartImage('bing-reminder'),document.fonts.load('700 42px "jf-openhuninn"')])
  const canvas=document.createElement('canvas')
  canvas.width=1200

  const c=canvas.getContext('2d')!
  const ink='#473435', muted='#786463', colors=['#af305c','#295f9d']
  const fill=['#ffe7ee','#e6f2ff']
  function box(x:number,y:number,w:number,h:number,r:number,bg:string|CanvasGradient) {
    c.fillStyle=bg
    c.beginPath()
    c.roundRect(x,y,w,h,r)
    c.fill()
  }
  function label(s:string,x:number,y:number,size:number,color=ink,width=1100,weight=400){
    c.fillStyle=color
    c.font=weight+' '+size+'px "jf-openhuninn","PingFang TC",sans-serif'
    c.textAlign='center'
    c.textBaseline='middle'
    c.fillText(s,x,y,width)
  }
  function panel(y:number,h:number) {
    c.shadowColor='#71364118'
    c.shadowBlur=22
    c.shadowOffsetY=7
    box(42,y,1116,h,36,'#fff')
    c.shadowColor='transparent'
  }
  const groups:{title:string;values:(Room|undefined)[]}[]=m.history.map((r,i)=>({title:i+1+' 房',values:[r,m.half[i]]}))
  if(m.officeHistory) groups.push({title:'事務所',values:[m.officeHistory,m.office]})
  const rooms=groups.flatMap(g=>g.values)
  const decorated=groups.filter(g=>g.values.some(r=>r?.decor.count))
  const tableHeight=108+groups.length*78+decorated.length*62
  const footer=716+tableHeight
  canvas.height=footer+370
  const peak=Math.max(1,...rooms.map(r=>r?.count||0))
  const bg=c.createLinearGradient(0,0,1200,canvas.height)
  bg.addColorStop(0,'#ffe4ec')
  bg.addColorStop(.47,'#fff9f3')
  bg.addColorStop(1,'#e2efff')
  box(0,0,1200,canvas.height,0,bg)
  c.drawImage(fen,36,-6,246,246)
  c.drawImage(bing,929,6,225,225)
  label('粉粉兔看房地圖   ×   預售屋成交分析',600,73,39,colors[0],655,700)
  label(name,600,158,81,ink,645,700)
  panel(238,456)
  label('成交量（筆）',201,312,36)
  const periods=['全部成交','近半年']
  periods.forEach((period,i)=>{
    const x=535+398*i
    box(x-184,279,368,68,23,fill[i])
    label(period,x,314,35,colors[i],345)
  })
  const step=1050/groups.length
  for(let k=0;k<=3;k++) box(75,610-k*65,1050,2,1,'#f3ece8')
  groups.forEach(({title,values},i)=>{
    const x=75+step*(i+.5)
    label(title,x,652,35)
    values.forEach((r,j)=>{
      const n=r?.count||0, mid=x+(j?54:-54)
      const h=n?Math.max(4,n/peak*195):0
      const bar=c.createLinearGradient(0,610-h,0,610)
      bar.addColorStop(0,j?'#96c9ff':'#ff9ab6')
      bar.addColorStop(1,j?'#528ada':'#eb547e')
      if(h) box(mid-42,610-h,84,h,Math.min(14,h/2),bar)
      label(String(n),mid,581-h,36,colors[j],100)
    })
  })
  panel(716,tableHeight)
  label('均價（萬／坪）',201,769,34,ink,280,700)
  const centers=[535,933]
  centers.forEach((x,j)=>{
    box(x-184,735,368,tableHeight-38,22,j?'#f5f9ff':'#fff6f8')
    box(x-184,735,368,68,22,fill[j])
    label(periods[j],x,769,35,colors[j],344,700)
  })
  let y=803
  function priceRow(title:string,values:(Room|undefined)[],decoratedRow=false){
    const h=decoratedRow?62:78
    if(y>803) box(75,y,1050,2,1,'#efe5df')
    label(title,201,y+h/2,decoratedRow?29:36,decoratedRow?muted:ink,260,700)
    values.forEach((r,j)=>{
      const avg=decoratedRow?r?.decor.avg:r?.avg
      label(mean(avg??null),centers[j],y+h/2,decoratedRow?34:44,colors[j],344,700)
    })
    y+=h
  }
  groups.forEach(g=>{
    priceRow(g.title,g.values)
    if(decorated.includes(g)) priceRow(g.title+'（含裝潢）',g.values,true)
  })
  const size=342
  c.drawImage(reminder,40,footer+8,size,size*reminder.naturalHeight/reminder.naturalWidth)

  label('內政部實價登錄  ·  收錄至 '+end,785,footer+80,34,ink,710,700)
  label('全部成交已含近半年，成交量不含解約。',785,footer+143,29,muted)
  label('均價扣車位，排除特殊交易及露臺戶。',785,footer+188,29,muted)
  label('含裝潢均價另計。',785,footer+233,29,muted)
  label('threads_@rabbitpinkpink 看房粉粉兔',785,footer+302,38,colors[0],710,700)
  return canvas.toDataURL('image/png')
}

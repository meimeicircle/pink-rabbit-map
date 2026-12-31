type Leader={count:number;rank:number;score:string}
export function dialogue(rows:Leader[],total:number,monthly:boolean,partial:boolean,previous:number|null,repeat:boolean){
  const fen:string[][]=[],bing:string[][]=[]
  const first=rows[0]
  if(!first)return [fen,bing]
  const n=first.count,ties=rows.filter(r=>r.rank===1).length
  const runner=rows[1]?.count
  const line=(a:string,b:string)=>fen.push([a,b])
  if(ties>1){
    line('第一名居然有 '+ties+' 案！','都賣了 '+n+' 戶耶！')
    line('一案一座獎盃喔！','冰冰，快準備 '+ties+' 座！')
    line('每案都賣 '+n+' 戶','你們說好一起登頂嗎？')
  }else{
    if(repeat&&monthly&&!partial)line('怎麼又是你啦！','連兩個月都第一耶！')
    if(n-runner===1)line('只差一戶欸！','第二名應該很嘔吧🤣')
    const reaction=n<=10?'這樣就第一了喔？':n<30?'就可以拿第一名了喔？？😳':n<50?'這次冠軍不錯欸！':n<80?'到底誰在買啦🤣':n<100?'我有沒有看錯啦！':'是不用錢是不是🤣'
    line((partial?'目前':monthly?'這個月':'這段時間')+'賣 '+n+' 戶',reaction)
    if(runner&&n>=2*runner)line('冠軍賣了 '+n+' 戶','至少是第二名的兩倍！')
    if(first.score==='還沒看')line('冠軍我還沒看耶！','好啦我找時間去看啦')
    if(parseFloat(first.score)>=90)line('冠軍我給 '+first.score+'！','大家跟我一樣有眼光！')
    if(runner)line('冠軍成交 '+n+' 戶','贏第二名 '+(n-runner)+' 戶～')
    else line('只有一案上榜耶','這次成交 '+n+' 戶！')
    line('金盃要送出去囉！','冠軍賣了 '+n+' 戶！')
  }
  const sum=total.toLocaleString('zh-TW')+' 筆'
  const intro=(partial?'本月目前 ':monthly?'這個月共 ':'這段期間共 ')+sum
  if(partial)bing.push([intro,'還沒整月，再等等喔！'],['先來偷看一下～','目前累計 '+sum])
  else if(monthly&&previous!==null){
    const d=total-previous,rate=previous?100*d/previous:null
    const diff=d===0?'跟上個月一樣耶！':'比上月'+(d>0?'多 ':'少 ')+Math.abs(d)+' 筆！'
    if(rate!==null&&Math.abs(rate)>=0.05){
      const mood=rate>=20?'房市回溫了嗎？':rate<=-20?'冰冰都覺得冷了！':Math.abs(rate)<5?'跟上月差不多耶～':d>0?'買氣有升溫耶！':'這個月慢下來了～'
      bing.push([mood,'成交量月'+(d>0?'增 ':'減 ')+Math.abs(rate).toFixed(1)+'%'])
    }
    bing.push([intro,diff],['上個月 '+previous.toLocaleString('zh-TW')+' 筆','這個月 '+sum])
  }else bing.push([intro,'來看誰上榜啦！'],['冰冰算好囉！','一共成交 '+sum])
  bing.push([intro,'榜首'+(ties>1?'每案':'')+'占 '+(100*n/total).toFixed(1)+'%'])
  return [fen,bing]
}

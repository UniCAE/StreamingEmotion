// Use time-local evidence. Volume and pitch are relative to this stream, not
// thresholds for particular people. Short or unvoiced parts have no pitch.
const quantile=(arr,q=.5)=>arr.length?[...arr].sort((a,b)=>a-b)[Math.floor((arr.length-1)*q)]:null
const round=x=>x==null?null:+x.toFixed(1)
const toneNames={angry:'愤怒',disgusted:'嫌恶',fearful:'害怕',happy:'愉快',neutral:'中性',
  sad:'悲伤',surprised:'惊讶',unknown:'未知',other:'其他'}
const stableTop=xs=>{
  if(!xs.length)return null
  const scores={}
  for(const x of xs)for(const [name,value] of Object.entries(x.scores))scores[name]=(scores[name]||0)+value/xs.length
  const [[name,p]]=Object.entries(scores).sort((a,b)=>b[1]-a[1])
  const repeats=xs.filter(x=>x.scores[name]>.55).length
  return {name:toneNames[name],score:+p.toFixed(3),windows:xs.length,stable:repeats>=2&&p>=.62}
}
export function prosody(history,waves,start,end,text=''){
  const parts=history.filter(x=>x.t>=start-.08&&x.t<=end+.08)
  const active=parts.filter(x=>x.voiced)
  const old=history.filter(x=>x.voiced&&x.t>=start-9&&x.t<start-.08)
  const base=old.length>=9?old:active.slice(0,Math.floor(active.length*.42))
  const dur=active.length?active.at(-1).t-active[0].t+.08:0
  const current=active.slice(-12)
  const tones=xs=>xs.filter(x=>x.hz>=70&&x.hz<=430).map(x=>x.hz)
  const prior=tones(base),last=tones(current),all=tones(active)
  const db=quantile(current.map(x=>x.db),.75)
  const gain=base.length>=6 && current.length>=4?db-quantile(base.map(x=>x.db),.75):null
  const shift=prior.length>=4 && last.length>=4?12*Math.log2(quantile(last)/quantile(prior)):null
  const span=all.length>=6?12*Math.log2(quantile(all,.85)/quantile(all,.15)):null
  let pauses=0,longest=0
  for(let i=1;i<active.length;i++){
    const gap=active[i].t-active[i-1].t-.08
    if(gap>.22){pauses++;longest=Math.max(longest,gap)}
  }
  const units=(text.match(/[\u4e00-\u9fff]|[\da-z]+/ig)||[]).length
  const rate=dur>=.9&&units>=4?round(units/dur):null
  const result=stableTop(waves.filter(x=>x.t>start+.25 && x.t<=end+.05 && x.t>end-2.4 && x.start<=end))
  const cues=[]
  if(gain>=4)cues.push('重读增强')
  if(gain!=null&&gain<=-5)cues.push('音量放轻')
  if(shift>=2.5&&shift<10)cues.push('音调抬高')
  if(shift!=null&&shift<=-2.5&&shift>-10)cues.push('音调降低')
  if(rate>=5.8)cues.push('语速偏快')
  if(pauses)cues.push('句中停顿')
  // Require multiple acoustic changes before using emphasis as supporting evidence.
  const force=gain>=4 && ((shift>=2.5&&shift<10)||span>=5||rate>=5.8)
  return {tone:result,voiced:active.length>=4,rate,pauses,longest:round(longest),gain:round(gain),
    shift:round(shift),span:round(span),hz:quantile(all),db,cues,force}
}

export function faceSummary(history,start,end,brief=[]){
  const items=history.filter(x=>x.t>=start-.2&&x.t<=end+.05)
  if(!items.length)return {cues:[],usable:false}
  // An entire mixed audio track cannot identify which face is speaking.
  if(items.some(x=>x.multi || x.id!==items.at(-1).id))return {cues:['多人或镜头切换'],usable:false}
  const sustained=key=>items.filter(x=>x[key]).length>=2
  const events=brief.filter(x=>x.id===items.at(-1).id && x.start>=start-.2 &&
    x.start+x.duration/1000<=end+.05 && x.duration>=60 && x.duration<=500)
  const cluster=events.some(a=>a.name==='短时眉眼轻收')||events.some(a=>a.name==='眉间收紧'&&events.some(b=>
    ['双唇抿紧','皱鼻','眼角收紧'].includes(b.name)&&Math.abs(a.start-b.start)<.35))
  const brow=sustained('brow'),pressed=sustained('press'),smile=sustained('smile')
  const labels=items.map(x=>x.expression).filter(x=>x&&x!=='中性')
  const votesByName=new Map()
  for(const name of labels)votesByName.set(name,(votesByName.get(name)||0)+1)
  const [leader,next]=[...votesByName].sort((a,b)=>b[1]-a[1])
  const label=leader?.[1]>=2&&leader[1]>(next?.[1]||0)?leader[0]:null
  const cues=[]
  if(brow)cues.push('眉眼收紧')
  if(pressed)cues.push('眉间与唇鼻用力')
  if(smile)cues.push('嘴角上扬')
  if(sustained('crease')&&brow)cues.push('眉间暗纹增强')
  if(cluster)cues.push('短时收眉伴眼鼻或唇部动作')
  else if(events.length)cues.push(events[0].name+' '+events[0].duration+' ms')
  if(label)cues.push('表情模型偏'+label)
  const votes=new Map()
  for(const item of items)for(const x of item.tags||[]){
    const prior=votes.get(x.label)
    votes.set(x.label,{x,n:(prior?.n||0)+1})
  }
  const tags=[...votes.values()].filter(v=>v.n>=2).map(v=>v.x)
  return {cues,tags,usable:true,brow,pressed,smile,label,events,cluster,id:items.at(-1).id}
}

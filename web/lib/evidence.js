// This module runs on demand, outside the live frame loop.
export const lanes={face:'表情',body:'动作',voice:'语气',language:'语言'}
const manner={direct:'直说',irony:'反话',indirect:'委婉',joke:'玩笑',quote:'转述',fact:'陈述',question:'提问'}
export const inks={face:'#5b8f87',body:'#8a7bb0',voice:'#b9853f',language:'#5b7fae'}
const round=x=>Math.round(x*1000)/1000
const cap=(v,l,h)=>Math.max(l,Math.min(h,v))
export const stamp=x=>String(Math.floor(x/60)).padStart(2,'0')+':'+(x%60).toFixed(2).padStart(5,'0')
export function closest(list,t){
  if(!list.length)return
  let l=0,h=list.length-1
  while(l<h){const m=(l+h)>>1;if(list[m].t<t)l=m+1;else h=m}
  return l&&t-list[l-1].t<list[l].t-t?list[l-1]:list[l]
}
export function checkLog(data){
  if(![5,6,7].includes(data?.schema)||!Number.isFinite(data.duration)||data.duration<=0||!data.segments?.length)throw Error('需要包含媒体时长的观微记录')
  for(const k of ['samples','events','turns','tokens','pauses','sound','shots','edits','posture','marks','waveform']){
    if(!Array.isArray(data[k]))throw Error('记录缺少 '+k)
    for(const r of data[k]){
      const a=r?.t??r?.start??r?.at,b=r?.end??a
      if(!Number.isFinite(a)||!Number.isFinite(b)||a<-.12||b<a-.001||b>data.duration+1)throw Error('无效时间 · '+k)
      if(k==='edits'&&(!r.key||typeof r.text!=='string'||r.text.length>80||
        !Number.isFinite(r.peak)||r.peak<r.start||r.peak>r.end))throw Error('修订范围无效')
    }
  }
  return data
}
export function revise(log,cue,values){
  const {start,end,peak,text,hide}=values
  if(![start,end,peak].every(Number.isFinite)||start<0||end>log.duration+.001||peak<start||peak>end||end<=start||
      !text.trim()||text.length>80)throw Error('请核对文字与起止、峰值的先后顺序')
  const part=log.shots.filter(x=>x.segment===cue.segment)
  if(cue.shot&&part.some(x=>x.t>start+.001&&x.t<end-.001)||
    cue.shot&&part.findLast(x=>x.t<=peak)?.shot!==cue.shot)throw Error('单个视觉动作不能跨镜头')
  log.edits.push({key:cue.key,segment:cue.segment,start,end,peak,text:text.trim(),hide:!!hide,updated:new Date().toISOString()})
}
export function build(log,segment){
  const rows=k=>log[k].filter(r=>r.segment===segment)
  const samples=rows('samples'),sound=rows('sound'),turns=rows('turns'),tokens=rows('tokens'),shots=rows('shots')
  const cues=[],duration=log.duration
  const edits=new Map(rows('edits').map(x=>[x.key,x]))
  function add(key,lane,text,start,end,peak,info={}){
    if(!text||start>=duration)return
    const id=segment+'-'+key
    const stop=info.shot?shots.find(q=>q.shot>info.shot)?.t??duration:duration
    start=round(Math.max(0,start));end=round(Math.min(duration,stop,Math.max(start+.04,end)))
    if(end<=start)return
    const source={start,end,peak:round(cap(peak,start,end)),text}
    cues.push({key:id,segment,lane,...info,...source,source,...edits.get(id)})
  }
  const strength=(s,lane)=>{
    const v=s?.values||{}
    return lane==='body'?Math.max(s?.body?.speed||0,...(s?.hands||[]).map(h=>h.speed||0)):
      Math.max(v.smile||0,v.blink||0,v.squint||0,v.raise||0,v.frown||0,v.press||0)
  }
  const events=rows('events')
  events.forEach((e,i)=>{
    const lane=/手|摇头|点头|身体|靠近镜头|远离镜头/.test(e.name+e.tag)?'body':'face'
    const end=e.end>e.t?e.end:e.t+.18
    const span=samples.filter(s=>s.t>=e.t&&s.t<=end&&s.shot===e.shot&&(!e.id||e.id===s.id))
    const top=span.reduce((a,b)=>strength(a,lane)>strength(b,lane)?a:b,null)
    add('e'+i,lane,e.name,e.t,end,e.peakAt??top?.t??(e.t+end)/2,
      {shot:e.shot,person:e.id,amplitude:e.peak??strength(top,lane),brief:!!e.duration,speechRelated:e.speechRelated})
  })
  for(const p of rows('pauses'))add('p'+p.start,'voice','停顿',p.start,p.end,p.start)
  const runs=new Map()
  function run(lane,key,label,t,amount,shot,person){
    const id=[lane,key,shot,person].join('/'),r=runs.get(id)
    if(!r||t-r.end>.24){
      const item={id,lane,label,start:t,end:t,peak:t,amount,shot,person}
      runs.set(id,item);groups.push(item)
    }else{
      r.end=t
      if(amount>r.amount){r.amount=amount;r.peak=t}
    }
  }
  const groups=[]
  for(const s of samples)for(const em of s.emotions||[]){
    const lane=em.signals?.[0]?.channel||'face'
    run(lane,em.label,em.label,s.t,lane==='voice'?s.db+100:strength(s,lane),lane==='voice'?null:s.shot,lane==='voice'?null:s.id)
  }
  for(const b of sound)if(b.loud)run('voice','stress','重读',b.t,b.db+100)
  for(const g of groups)add('g'+g.id+g.start,g.lane,g.label,g.start,g.end+.08,g.peak,
    {shot:g.shot,person:g.person,emotion:g.label!=='重读',amplitude:round(g.amount||0)})
  turns.forEach((t,i)=>{
    const voice=sound.filter(b=>b.voiced&&b.t>=t.start&&b.t<=t.end).sort((a,b)=>b.db-a.db)
    const peak=voice[0]?.t??(t.start+t.end)/2
    const both={turn:t,person:t.origin?.person,speaker:t.origin?.speaker,conflict:!!t.conflict}
    if(t.audio?.tone?.stable)add('a'+i,'voice',t.audio.tone.name+'语气',t.start,t.end,peak,both)
    for(const [j,label] of (t.tags.length?t.tags:[{label:manner[t.language?.manner]||t.act||'话语'}]).entries()){
      add('t'+i+'-'+j,label.signals?.[0]?.channel||'language',label.label,t.start,t.end,peak,
        {...both,emotion:!!t.tags.length,signals:label.signals})
    }
  })
  rows('marks').forEach((r,i)=>r.tags.forEach((v,j)=>add('m'+i+'-'+j,'language',v.label,r.t,r.t+.25,r.t,{self:true,emotion:true})))
  cues.sort((a,b)=>a.start-b.start||Number(!!b.turn)-Number(!!a.turn))
  return {duration,samples,sound,turns,tokens,shots,cues,segment}
}
export function peaks(cues){
  const candidates=cues.filter(c=>!c.hide&&!c.speechRelated&&!/停顿|未见|舒展|手部动作/.test(c.text))
  const ranking=candidates.map(c=>{
    const stack=candidates.filter(q=>q.start<=c.peak+.12&&q.end>=c.peak-.12)
    const count=new Set(stack.map(x=>x.lane)).size
    const score=count+(c.conflict?3:0)+(c.emotion?2:0)+(c.brief?1:0)+(c.self?2:0)
    return {c,score}
  }).sort((a,b)=>b.score-a.score)
  const selected=[]
  for(const {c} of ranking){
    if(selected.every(x=>Math.abs(x.peak-c.peak)>1.45))selected.push(c)
    if(selected.length===10)break
  }
  return selected.sort((a,b)=>a.peak-b.peak)
}
export function segments(view,mode,at,freeze){
  const spans=[],d=view.duration
  const highlights=peaks(view.cues)
  const add=(a,b)=>{
    const start=Math.max(view.shift||0,a),end=Math.min(d,b),prev=spans.at(-1)
    if(end<=start)return
    if(prev&&prev.end+.12>=start)prev.end=Math.max(prev.end,end)
    else spans.push({start,end})
  }
  if(mode==='all')add(0,d)
  else if(mode==='clip')add(at-3,at+3)
  else for(const c of highlights)add(c.peak-1.45,c.peak+1.65)
  if(!spans.length)throw Error('没有可用的关键片段，请改选完整视频或当前片段。')
  return spans.map(r=>({...r,holds:freeze?highlights.filter(c=>c.peak>=r.start&&c.peak<r.end-.05):[]}))
}
export function phase(c,t){
  if(c.turn||!c.emotion||c.end-c.start<.2)return ''
  if(Math.abs(c.peak-t)<.075)return '峰值附近'
  return t<c.peak?'峰前':'峰后'
}

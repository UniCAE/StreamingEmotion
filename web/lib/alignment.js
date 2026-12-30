// All media coordinates are seconds. The waveform recorder stores features, never PCM.
const round=x=>+x.toFixed(3)
const clamp=x=>Math.max(0,Math.min(1,x))
export const frequencies=[90,130,185,260,365,520,730,1020,1430,2000,2800,3900,5400,7000]
const filters=frequencies.map(hz=>2*Math.cos(2*Math.PI*hz/16000))
const win=Float64Array.from({length:512},(_,i)=>(.5-.5*Math.cos(2*Math.PI*i/511))/32768)
export function bands(block){
  const n=Math.min(block.length,512),s=block.length-n
  return filters.map(k=>{
    let a=0,b=0
    for(let i=0;i<n;i++){const v=block[s+i]*win[i]+k*a-b;b=a;a=v}
    return Math.round(100*clamp((10*Math.log10((a*a+b*b-k*a*b)/16384+1e-10)+85)/85))
  })
}

function corr(a,b){
  let x=0,y=0,xx=0,yy=0,xy=0
  for(let i=0;i<a.length;i++){
    x+=a[i];y+=b[i];xx+=a[i]**2;yy+=b[i]**2;xy+=a[i]*b[i]
  }
  const n=a.length
  return (n*xy-x*y)/Math.sqrt(Math.max(1e-10,(n*xx-x*x)*(n*yy-y*y)))
}
export function origin(frames,blocks,waves,start,end){
  const slice=frames.filter(x=>x.t>=start-.1&&x.t<=end+.05)
  const shots=[...new Set(slice.map(x=>x.shot))]
  const windows=waves.filter(x=>x.speaker&&x.t>=start&&x.t<=end+.35&&x.speakerStart<=end)
  const groups=[...new Set(windows.map(x=>x.speaker))]
  const speaker=groups.length===1?groups[0]:null
  const sound=blocks.filter(x=>x.t>=start&&x.t<=end+.035)
  const result={shots,speaker,groups,person:null,reason:'同步证据不足',label:(speaker?'S'+speaker+' · ':'')+'来源未定'}
  if(groups.length>1)return {...result,reason:'可能换人或叠音'}
  if(sound.filter(x=>x.voiced).length<5)return {...result,reason:'有效声音太短'}
  if(shots.length>1)return {...result,reason:'跨镜头，保留声音连续性'}
  const ids=[...new Set(slice.flatMap(x=>x.lips.map(l=>l.id)))]
  if(!ids.length)return {...result,reason:'无清晰口型，可能为画外音'}
  const scores=ids.map(id=>{
    const lip=slice.flatMap(s=>s.lips.filter(l=>l.id===id&&l.valid).map(l=>({t:s.t,v:l.jaw})))
    const jaw=lip.map(x=>x.v)
    const movement=Math.max(0,Math.max(...jaw)-Math.min(...jaw))
    let score=0,lag=0,coverage=0
    if(movement>.065&&lip.length>=9)for(const offset of [-.08,0,.08,.16]){
      const x=[],y=[]
      let j=0
      for(const b of sound){
        const at=b.t-.04-offset
        while(j+1<lip.length&&Math.abs(lip[j+1].t-at)<Math.abs(lip[j].t-at))j++
        if(Math.abs(lip[j].t-at)>.08)continue
        x.push(lip[j].v);y.push(clamp((b.db+52)/35))
      }
      const r=corr(x,y)
      if(x.length>=8&&x.length>=sound.length*.67&&r>score){score=r;lag=offset;coverage=x.length/sound.length}
    }
    return {id,score:round(score),lag,coverage:round(coverage),movement:round(movement)}
  }).sort((a,b)=>b.score-a.score)
  result.scores=scores
  const best=scores[0]
  if(best.score<.47||best.score-(scores[1]?.score||0)<.17)
    return {...result,reason:scores.every(x=>x.movement<.066)?'嘴部活动不足，可能为画外音':'口型与音量不同步或多人同时活动'}
  return {...result,person:best.id,label:(speaker?'S'+speaker+' · ':'')+'P'+best.id+' 同步候选',reason:'嘴部开合与音量同步，仅作候选'}
}

export function alignWords(tokens,blocks,start,end){
  return tokens.map((w,i)=>{
    const s=Math.max(start,w.start),t=Math.max(s,Math.min(end,w.end))
    const a=blocks.filter(x=>x.t>=s&&x.t<t+.06)
    const peak=a.filter(x=>x.hz).sort((a,b)=>b.hz-a.hz)[0]
    const loud=a.slice().sort((a,b)=>b.db-a.db)[0]
    const count=tokens.filter(v=>v.start>=s-.75&&v.start<=s+.75&&!/^[.。！!,，?？\s]+$/.test(v.text)).length
    return {text:w.text,start:round(s),end:round(t),timing:w.estimated?'estimate':'asr',hz:peak?.hz??null,
      pitchAt:peak?.t,db:loud?.db,peak:loud?.t??s,stress:a.some(x=>x.loud),
      rate:round(count/Math.max(.45,Math.min(end,s+.75)-Math.max(start,s-.75))),index:i}
  })
}
export function silences(blocks){
  const out=[]
  let from=null,last
  function flush(){
    if(from!=null&&last.t-from>=.18)out.push({start:from,end:last.t,segment:last.segment})
    from=null
  }
  for(const b of blocks){
    if(last&&(b.segment!==last.segment||b.t-last.t>.19))flush()
    if(b.voiced)flush()
    else from??=Math.max(0,b.t-.08)
    last=b
  }
  flush()
  return out
}
export function mouthOnly(name){return /嘴角|张嘴|口型|下颌|嘴唇|唇|鼓腮/.test(name)&&!/眉|眼/.test(name)}
export function anchors(face,region,width,height){
  if(!face)return null
  const project=p=>[round((region.x+p.x*region.w)/width),round((region.y+p.y*region.h)/height)]
  const pair=(a,b)=>project({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
  const p=face.points
  return {eye:pair(p.eyeR,p.eyeL),mouth:pair(p.lowerLip,p.upperLip),span:round(face.w*region.w/width),nose:project(p.nose)}
}

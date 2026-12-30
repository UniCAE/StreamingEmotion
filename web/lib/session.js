import {alignWords,bands,origin,mouthOnly} from './alignment.js'
import {FineBody} from './detail.js'

// Only the current part of the source is used for live decisions.
export class Session {
  constructor(log,segment,dialogue,body,now){
    Object.assign(this,{log,segment,dialogue,body,now})
    this.audio=[];this.frames=[];this.tokens=[];this.cut=-1
    this.motion=new FineBody()
    dialogue.trace=(s,t)=>this.trace(s,t)
  }
  meter(a,pcm){
    const packet={...a,segment:this.segment,bands:bands(pcm)}
    this.audio.push(packet)
    while(this.audio[0]?.t<a.t-22)this.audio.shift()
    this.log.sound.push(packet)
  }
  view(frame,face,region){
    const t=frame.t
    if(frame.cut||!this.frames.length){
      this.log.shots.push({segment:this.segment,t,shot:frame.shot})
      this.motion=new FineBody()
    }
    frame.fine=this.motion.read(face,frame,t,region.w/region.h,frame.body)
    const row={t,shot:frame.shot,lips:frame.faces.map(f=>({id:f.id,jaw:+f.values.jaw.toFixed(3),valid:f.detail.valid})),
      notes:[...frame.fine,...face?.detail.notes||[]]}
    this.frames.push(row)
    while(this.frames[0]?.t<t-22)this.frames.shift()
    this.log.lips.push({...row,segment:this.segment})
  }
  read(msg,words,start){
    const spans=msg.tokens?.length?msg.tokens:words.filter(w=>w.t>=start).map(w=>({
      text:w.text,start:Math.max(start,w.t-.26),end:w.t,estimated:true}))
    this.tokens=alignWords(spans,this.audio,start,msg.t)
    if(msg.final)for(const tok of this.tokens){
      const shot=this.frames.findLast(x=>x.t<=tok.start)?.shot
      this.log.tokens.push({...tok,shot,segment:this.segment})
    }
    return spans.map(w=>({...w,t:w.end}))
  }
  trace(start,t){
    const d=this.dialogue
    const ref=origin(this.frames,this.audio,d.waves,start,t)
    const tokens=this.tokens.filter(x=>x.start>=start-.04&&x.start<t+.01)
    const onset=tokens[0]?.start??start
    const audio=this.audio.filter(x=>x.t>=start-7&&x.t<=t+.08)
    const faces=d.faces.filter(x=>x.t>=start-.2&&x.t<=t+.05)
    const brief=d.brief.filter(e=>e.start>=start-.2&&e.start<t&&!e.speechRelated)
    const events=this.frames.filter(x=>x.t>=start&&x.t<=t)
    const motion=[...new Set([...events.flatMap(x=>x.notes),...brief.map(e=>e.name)])]
    return {origin:ref,tokens,at:this.now(),audio,faces,brief,motion,body:this.body.summary(onset,t,{id:ref.person})}
  }
  speech(e){
    if(!mouthOnly(e.name))return false
    const recent=this.audio.slice(-16)
    return recent.some(x=>x.voiced&&x.t>=e.start-.09&&x.t<=e.start+e.duration/1000+.1)
  }
}
export class LocalTake {
  clear(){
    this.serial=(this.serial||0)+1
    this.stop()
    if(this.url)URL.revokeObjectURL(this.url)
    this.url=null;this.saved=null
  }
  start(stream){
    this.clear()
    const id=this.serial
    const rec=this.rec=new MediaRecorder(stream,{videoBitsPerSecond:3800000})
    const parts=[]
    this.saved=new Promise(resolve=>{
      rec.ondataavailable=e=>{if(id===this.serial&&e.data.size)parts.push(e.data)}
      rec.onstop=()=>{
        if(id===this.serial&&parts.length)this.url=URL.createObjectURL(new Blob(parts,{type:rec.mimeType}))
        resolve()
      }
      rec.onerror=()=>resolve()
    })
    rec.start(1500)
  }
  stop(){if(this.rec?.state==='recording')this.rec.stop();this.rec=null}
}
// Keep a movable analysis crop in source pixels. No resizing synthetic texture.
export function selectRegion(video,region,point,relativeWidth){
  const vw=video.videoWidth,vh=video.videoHeight
  const w=Math.round(Math.min(vw,Math.max(Math.min(vw,300),relativeWidth*region.w*2.55)))
  const h=Math.round(Math.min(vh,Math.max(Math.min(vh,220),w*.88)))
  return {x:Math.max(0,Math.min(vw-w,Math.round(region.x+point.x*region.w-w/2))),
    y:Math.max(0,Math.min(vh-h,Math.round(region.y+point.y*region.h-h*.43))),w,h}
}
export function followRegion(video,r,f){
  if(!f)return
  const dx=f.center.x-.5,dy=f.center.y-.43
  if(Math.abs(dx)>.135)r.x=Math.max(0,Math.min(video.videoWidth-r.w,r.x+Math.round(dx*r.w*.15)))
  if(Math.abs(dy)>.15)r.y=Math.max(0,Math.min(video.videoHeight-r.h,r.y+Math.round(dy*r.h*.15)))
}

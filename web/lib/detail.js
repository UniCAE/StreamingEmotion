// Observations use media time. No inference of intent from gaze or body geometry.
const round=n=>+n.toFixed(3)
const mid=a=>a.length?[...a].sort((x,y)=>x-y)[a.length>>1]:0
const distance=(p,q,r)=>Math.hypot((p.x-q.x)*r,p.y-q.y)
export function sceneChange(a,b){
  if(!a||!b)return false
  let sum=0,n=0
  for(let i=0;i<b.length;i+=4){
    const diff=(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]))/3
    sum+=diff
    if(diff>40)n++
  }
  return sum*4/b.length>41&&n*4/b.length>.46
}
export class Shots{
  reset(){this.last=null;this.face=null;this.at=-1;this.since=-1;this.id=1}
  constructor(){this.reset()}
  read(image,t,faces){
    this.ctx??=new OffscreenCanvas(32,18).getContext('2d',{willReadFrequently:true})
    this.ctx.drawImage(image,0,0,32,18)
    const pixels=this.ctx.getImageData(0,0,32,18).data
    const f=faces.length===1?faces[0]:null
    const jump=f&&this.face&&t-this.at<.2&&distance(f.center,this.face.center,1)>.26
    const cut=!!(t-this.since>.18&&(jump||sceneChange(this.last,pixels)))
    if(cut){this.since=t;this.id++}
    this.face=f;this.at=t;this.last=pixels
    return cut
  }
}

export class FineFace{
  constructor(){this.blinks=[];this.history=[];this.closed=null;this.labels={};this.at=-1}
  read(f,t){
    const {values:v,roll,pitch,yaw}=f
    if(t-this.at>.22||t<=this.at){this.history=[];this.closed=null;this.labels={};this.gazeAt=null;this.pulse=null}
    const dt=t-this.at
    this.at=t
    const notes=[], events=[]
    const event=(name,start=t,peak=0)=>events.push({name,start,duration:Math.round((t-start)*1000),peak:round(peak),detail:true})
    const stable=(key,active,ms,name)=>{
      if(!active){delete this.labels[key];return}
      const s=this.labels[key]??={t}
      if((t-s.t)*1000>=ms){
        notes.push(name)
        if(!s.sent){event(name,s.t);s.sent=true}
      }
    }
    const valid=Math.abs(yaw)<.2&&Math.abs(roll)<32
    if(!valid)this.closed=null
    if(valid&&v.blink>.55&&this.closed==null)this.closed=t
    if(this.closed!=null&&v.blink<.27){
      const duration=t-this.closed
      if(duration>=.045&&duration<.48){
        this.blinks.push(t)
        event('眨眼',this.closed)
      }else if(duration>=.48)event('持续闭眼',this.closed)
      this.closed=null
    }
    this.blinks=this.blinks.filter(x=>t-x<=5)
    if(this.closed!=null&&t-this.closed>=.48)notes.push('持续闭眼')
    const eyes=valid&&this.closed==null&&v.blink<.29
    const gaze=eyes?(f.downward>.47?'下视':f.upward>.46?'上视':Math.abs(f.horizontal)>.31?'侧视':'正前方附近'):'不可用'
    if(gaze!==this.gaze){
      if(this.gazeAt!=null&&t-this.gazeAt>.16&&this.gaze!=='不可用'&&this.gaze!=='正前方附近'&&gaze==='正前方附近')event('视线回正',this.gazeAt)
      this.gazeAt=t;this.gaze=gaze
      delete this.labels.gaze
    }
    stable('gaze',eyes&&gaze!=='正前方附近',115,gaze)
    const h=this.history=this.history.filter(q=>t-q.t<3)
    const last=h.at(-1)
    const speed=last&&dt>.008?round((roll-last.roll)/dt):null
    const width=mid(h.map(x=>x.width))
    const delta=valid&&width&&h.length>5?Math.round(100*(f.mouthRatio/width-1)):null
    stable('tilt',Math.abs(speed)>27&&Math.abs(roll)>5,60,'头倾加快')
    stable('press',valid&&v.press>.14&&v.press<.42&&v.frown>.09,100,'轻微抿唇伴收眉')
    stable('asym',valid&&Math.abs(v.smileL-v.smileR)>.17&&v.jaw<.22,110,'嘴角轻微不对称')
    // Sub-threshold rise, apex and return in two adjacent upper-face regions.
    if(eyes&&h.length>=7&&Math.abs(yaw-last.yaw)<.035){
      const brow=v.frown-mid(h.map(x=>x.brow))
      const lid=v.squint-mid(h.map(x=>x.lid))
      if(!this.pulse&&brow>.068&&lid>.048)this.pulse={t,n:0,peak:0}
      if(this.pulse){
        const a=this.pulse;a.n++;a.peak=Math.max(a.peak,brow+lid)
        if(t-a.t>.46)this.pulse=null
        else if(brow<.036&&lid<.038){
          if(a.n>=3&&t-a.t>.055&&a.peak>.16)event('短时眉眼轻收',a.t,a.peak)
          this.pulse=null
        }
      }
    }else this.pulse=null
    if(valid)h.push({t,roll,pitch,yaw,width:f.mouthRatio,brow:v.frown,lid:v.squint})
    return {detail:{gaze,blinks:this.blinks.length,closedMs:this.closed==null?0:Math.round((t-this.closed)*1000),
      rollSpeed:speed,mouthDelta:delta,notes,valid},events}
  }
}

export class FineBody{
  constructor(){this.last=[];this.seen=new Map()}
  read(f,frame,t,r,pose){
    if(!f||frame.faces.length!==1){this.last=[];this.seen.clear();return []}
    const notes=[],span=Math.max(.04,f.w*r)
    const now=[]
    for(const hand of frame.hands){
      const p=hand.point
      const regions=[['额头',f.points.brow],['眼部',f.points.eyes],['鼻部',f.points.nose],['嘴部',f.points.mouth],['下巴',f.points.jawTip]]
      const [name,d]=regions.map(([n,q])=>[n,distance(p,q,r)/span]).sort((a,b)=>a[1]-b[1])[0]
      if(d<.51)notes.push('手靠近'+name)
      const prev=this.last.filter(x=>x.id===f.id&&t-x.t<.27).sort((a,b)=>distance(a.p,p,r)-distance(b.p,p,r))[0]
      const next={p,t,id:f.id,dir:0,changes:[]}
      if(prev&&t>prev.t){
        const dx=(p.x-prev.p.x)*r/span
        const speed=distance(p,prev.p,r)/span/(t-prev.t)
        next.dir=Math.abs(dx)>.055?Math.sign(dx):prev.dir
        next.changes=prev.changes.filter(a=>t-a<.85)
        if(next.dir*prev.dir===-1)next.changes.push(t)
        if(next.changes.length>=2)notes.push('手掌来回摆动')
        if(speed<12)hand.speed=round(speed)
      }
      now.push(next)
    }
    this.last=now
    if(this.id!==f.id){this.id=f.id;this.base=f.w;this.seen.clear()}
    if(pose?.usable&&Math.abs(f.yaw)<.16){
      if(f.w>this.base*1.14)notes.push('靠近镜头')
      if(f.w<this.base*.86)notes.push('远离镜头')
      this.base+=.012*(f.w-this.base)
    }
    for(const n of this.seen.keys())if(!notes.includes(n))this.seen.delete(n)
    return [...new Set(notes)].filter(n=>{
      if(!this.seen.has(n))this.seen.set(n,t)
      return t-this.seen.get(n)>.095
    })
  }
}

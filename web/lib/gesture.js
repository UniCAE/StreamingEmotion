import {tag} from './affect.js'
// Head and hand movements that carry a meaning of their own. What defines them is going
// back and forth evenly: each way about as far and as long as the one before. Glances are
// uneven, and tracking noise turns around faster than a head can.
const quickest=.12
export class Swings{
  constructor(size,{slow=1.2,three=2.1}={}){this.size=size;this.slow=slow;this.three=three;this.reset()}
  reset(){this.dir=0;this.low=this.high=this.turn=null;this.legs=[];this.at=null}
  // Returns how many even swings in a row there have been, the present one included.
  push(v,t){
    if(this.at!=null&&(t-this.at>.6||t<this.at))this.reset()
    // A light smoothing keeps single-frame jumps from counting as a turn.
    v=this.at==null?v:this.v+(v-this.v)*(1-Math.exp(-(t-this.at)/.045))
    this.at=t;this.v=v
    if(!this.dir){
      if(!this.low||v<this.low.v||t-this.low.t>this.slow)this.low={v,t}
      if(!this.high||v>this.high.v||t-this.high.t>this.slow)this.high={v,t}
      if(v-this.low.v>=this.size){this.dir=1;this.turn=this.low;this.end={v,t}}
      else if(this.high.v-v>=this.size){this.dir=-1;this.turn=this.high;this.end={v,t}}
    }else if((v-this.end.v)*this.dir>0)this.end={v,t}
    else if((this.end.v-v)*this.dir>=this.size){
      this.legs=[...this.legs,this.leg].slice(-8)
      this.turn=this.end;this.end={v,t};this.dir*=-1
    }
    // Staying on one side ends it.
    if(this.dir&&t-this.turn.t>this.slow)this.reset()
    this.even=this.trail()
    return this.even.length
  }
  get leg(){return {from:this.turn.t,to:this.end.t,size:Math.abs(this.end.v-this.turn.v)}}
  trail(){
    if(!this.dir)return []
    const out=[],time=x=>x.to-x.from
    const fits=x=>{
      const sizes=[...out,x].map(q=>q.size)
      return time(x)>=quickest&&time(x)<=this.slow&&Math.min(...sizes)>=.5*Math.max(...sizes)
    }
    const last=this.legs.at(-1),now=this.leg
    // The present swing only counts once it has gone far enough.
    if(!last||time(now)>=quickest&&now.size>=.5*last.size)out.push(now)
    for(const x of [...this.legs].reverse()){if(!fits(x))break;out.unshift(x)}
    const three=out.slice(-3)
    return three.length===3&&three.reduce((s,x)=>s+time(x),0)>this.three?out.slice(-2):out
  }
  get mean(){return this.even.reduce((s,x)=>s+x.size,0)/(this.even.length||1)}
  get start(){return this.even[0]?.from??null}
}
// Nose position across the face, about .1 for ten degrees.
export class HeadGesture{
  constructor(){this.side=new Swings(.085);this.up=new Swings(.036,{slow:.8,three:1.7})}
  read(face,t){
    const side=this.side.push(face.yaw,t),up=this.up.push(face.pitch,t)
    // A small or strongly turned face is measured too roughly for this.
    if(face.w<.12)return null
    if(side>=3&&Math.abs(this.side.turn.v+this.side.end.v)<.5)return {name:'摇头',turns:side,size:+this.side.mean.toFixed(3),start:this.side.start}
    if(up>=3&&side<2&&Math.abs(face.yaw)<.22)return {name:'点头',turns:up,size:+this.up.mean.toFixed(3),start:this.up.start}
    return null
  }
}
export function handShape(p,aspect=1){
  const d=(a,b)=>Math.hypot((p[a].x-p[b].x)*aspect,p[a].y-p[b].y)
  const lean=(a,b)=>Math.atan2((p[b].x-p[a].x)*aspect,p[a].y-p[b].y)*180/Math.PI
  const palm=d(0,9)||1e-6,others=Math.max(d(0,12),d(0,16),d(0,20))
  return {pointing:d(0,8)>1.35*others&&d(0,8)>1.3*palm,open:[8,12,16,20].every(i=>d(0,i)>1.45*palm),
    finger:lean(5,8),palm:lean(0,9)}
}
export class HandGesture{
  tracks=[]
  read(hands,t,aspect){
    this.tracks=this.tracks.filter(x=>t-x.t<.6&&t>=x.t)
    const used=new Set()
    for(const hand of hands){
      const near=this.tracks.filter(x=>!used.has(x)).map(x=>({x,d:Math.hypot(x.p.x-hand.point.x,x.p.y-hand.point.y)})).sort((a,b)=>a.d-b.d)[0]
      let track=near?.d<.25?near.x:null
      if(!track)this.tracks.push(track={finger:new Swings(12),palm:new Swings(16)})
      used.add(track);track.t=t;track.p=hand.point
      const s=handShape(hand.joints,aspect)
      if(s.pointing)hand.name='伸出食指'
      hand.finger=s.pointing?+s.finger.toFixed(1):null
      // Pointing away from the camera or down is not a wagging finger.
      const wag=s.pointing&&Math.abs(s.finger)<70?track.finger.push(s.finger,t):0
      const wave=s.open&&Math.abs(s.palm)<70?track.palm.push(s.palm,t):0
      const by=wag>=3?track.finger:wave>=3?track.palm:null
      if(by){
        hand.gesture={name:by===track.finger?'摆手指':'摆手',turns:by.even.length,size:+by.mean.toFixed(1),start:by.start}
        hand.name=hand.gesture.name
      }
    }
    return hands
  }
}
// A shake of the head or a wagging finger says no; repeated nods say yes. A waving palm
// may just be hello, so it only backs up a shake. In a group, heads turn to whoever is
// talking, so there the movement is named but nothing is concluded from it.
export function stance(head,hand,alone=true){
  const shake=head?.name==='摇头'?head:null,nod=head?.name==='点头'?head:null
  const wag=hand?.name==='摆手指'?hand:null,wave=hand?.name==='摆手'?hand:null
  const parts=[shake,wag,wave,nod].filter(Boolean)
  if(!parts.length)return null
  const no=shake||wag,start=Math.min(...parts.map(x=>x.start)),names=parts.map(x=>x.name)
  const text=names.join('、')
  if(!alone||!no&&!nod)return {parts:names,text,start,tag:null}
  const firm=no?!!wag||!!wave||shake.turns>=4||shake.size>=.15:nod.turns>=4
  return {parts:names,text,start,tag:{...tag(no?'否定':'认同','动作',text,null,''),firm}}
}

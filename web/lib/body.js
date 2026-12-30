// Pose coordinates are crop-relative. Pixel-space distances are normalized by
// shoulder span, so the same gesture can be followed across different scales.
const visible=p=>p && p.x>.005 && p.x<.995 && p.y>.005 && p.y<.995 && p.visibility>=.55
const midpoint=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
const distance=(a,b,r)=>Math.hypot((a.x-b.x)*r,a.y-b.y)
const round=x=>Number.isFinite(x)?+x.toFixed(2):null
const notSeen=(status,t)=>({status,t,cues:[],usable:false,points:{}})
const links=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24]]
const arm=[13,14,15,16]
export function observePose(poses,aspect,t,face,count,hands=[]){
  // With several people in view, only the body under the chosen face counts.
  if(count>1||poses.length>1){
    const own=face?poses.filter(p=>visible(p[0])&&Math.abs(p[0].x-face.center.x)<face.w*.5&&Math.abs(p[0].y-face.center.y)<face.h*.5):[]
    if(own.length!==1)return notSeen('多人入镜',t)
    poses=own
  }
  if(!poses.length)return notSeen('未见上身',t)
  const p=Object.fromEntries(Object.entries(poses[0]).filter(([,v])=>visible(v)))
  if(!p[11]||!p[12])return notSeen('双肩未入镜',t)
  const center=midpoint(p[11],p[12])
  const span=distance(p[11],p[12],aspect)
  if(span<.085||Math.abs(p[11].x-p[12].x)*aspect<span*.62)return notSeen('肩部角度受限',t)
  if(face){
    if(p[0] && (Math.abs(p[0].x-face.center.x)>face.w*.7 || Math.abs(p[0].y-face.center.y)>face.h*.7))
      return notSeen('人物未对齐',t)
    if(Math.abs(face.center.x-center.x)*aspect>.9*span || face.center.y>center.y+.12*span)
      return notSeen('人物未对齐',t)
  }
  const hips=p[23]&&p[24]?midpoint(p[23],p[24]):null
  // Near a crop edge the pose model may put an unseen wrist on the cheek
  // or on a caption. Require an independent, nearby hand in close-ups.
  const closeUp=!hips&&center.y+span*.68>1
  const wristsSeen=new Set()
  for(const wrist of [15,16]){
    const elbow=wrist-2, shoulder=wrist-4
    const matches=p[wrist]&&hands.find(h=>!wristsSeen.has(h)&&
      distance(h.wrist??h.point,p[wrist],aspect)<span*.32)
    if(matches)wristsSeen.add(matches)
    if(!matches&&(!p[elbow]||closeUp))delete p[wrist]
    if(closeUp&&!matches)delete p[elbow]
    if(p[elbow]&&distance(p[elbow],p[shoulder],aspect)>1.25*span)delete p[elbow]
  }
  const tilt=Math.atan2(p[11].y-p[12].y,Math.abs(p[11].x-p[12].x)*aspect)*180/Math.PI
  const lean=hips && hips.y-center.y>span*.45?
    Math.atan2((center.x-hips.x)*aspect,hips.y-center.y)*180/Math.PI:null
  const wrists=[15,16].filter(i=>p[i])
  const raised=wrists.filter(i=>p[i].y<p[i-4].y-.1*span).length
  const open=wrists.length===2&&distance(p[15],p[16],aspect)>1.48*span
  const crossed=wrists.length===2&&p[13]&&p[14]&&
    (p[15].x-p[16].x)*(p[11].x-p[12].x)<0 &&
    wrists.every(i=>p[i].y>center.y&&p[i].y<center.y+span)
  return {usable:true,t,id:face?.id??null,aspect,points:p,center,span,tilt,lean,raised,open,
    crossed:!!crossed,arms:arm.filter(i=>p[i]).length,wrists:wrists.length,
    status:hips?'躯干可见':wrists.length?'肩臂可见':'肩部可见'}
}
export class BodyTrack {
  constructor(){this.history=[];this.previous=null}
  push(poses,aspect,t,face,count,hands){
    const prev=this.previous
    const s=observePose(poses,aspect,t,face,count,hands)
    this.previous=s
    this.history=this.history.filter(r=>r.t>t-16 && r.t<t)
    if(!s.usable){this.history.push(s);return s}
    const dt=prev?t-prev.t:0
    const aligned=prev?.usable && dt>.03 && dt<.44 && s.id===prev.id &&
      distance(prev.center,s.center,aspect)<.42*s.span && Math.abs(prev.span/s.span-1)<.28
    if(aligned){
      // Remove global translation and zoom before measuring arm speed.
      const rel=(v,i)=>({x:(v.points[i].x-v.center.x)/v.span,y:(v.points[i].y-v.center.y)/v.span})
      const speeds=arm.filter(i=>s.points[i]&&prev.points[i]).map(i=>
        distance(rel(s,i),rel(prev,i),aspect)/dt)
      s.speed=speeds.length?Math.max(...speeds):null
      s.tiltChange=Math.abs(s.tilt-prev.tilt)/dt
    }
    s.run=aligned?prev.run:t
    const recent=this.history.filter(p=>p.usable&&p.run===s.run&&p.t>=t-.47).concat(s)
    const holds=fn=>recent.filter(fn).length>=2
    const cues=[]
    if(s.raised===2&&holds(x=>x.raised>=2))cues.push('双手举起')
    else if(s.raised&&holds(x=>x.raised>=1))cues.push('抬手')
    if(s.open&&holds(x=>x.open))cues.push('双臂展开')
    if(s.crossed&&holds(x=>x.crossed))cues.push('双臂交叉')
    if(s.lean!=null&&holds(x=>Math.abs(x.lean)>12))cues.push('躯干侧倾')
    if(holds(x=>Math.abs(x.tilt)>10))cues.push('双肩倾斜')
    s.brisk=s.arms>0&&holds(x=>x.speed>1.12&&x.speed<7)
    if(s.brisk)cues.push('手臂快速移动')
    if(holds(x=>x.tiltChange>36))cues.push('肩部摆动')
    s.expansion=s.wrists===2&&holds(x=>x.open||x.raised===2)
    s.cues=cues
    this.history.push(s)
    return s
  }
  at(t,face){
    const s=this.previous
    if(!s||t<s.t-.1||t-s.t>=.42)return null
    if(s.usable&&face&&s.id!==face.id)return notSeen('人物未对齐',t)
    return s
  }
  summary(start,end,face){
    const rows=this.history.filter(s=>s.t>=Math.max(start-.08,end-5)&&s.t<=end+.05)
    const valid=rows.filter(s=>s.usable)
    if(!valid.length)return {usable:false,status:rows.at(-1)?.status||'未见上身',cues:[]}
    const id=valid.find(s=>s.id!=null)?.id
    if(rows.some(s=>s.status==='多人入镜'||s.status==='人物未对齐')||
        face?.cues?.includes('多人或镜头切换')||valid.some(s=>s.id!=null&&s.id!==id)||
        (face?.id!=null&&id!=null&&face.id!==id))return {usable:false,status:'人物未对齐',cues:[]}
    const cues=[...new Set(valid.flatMap(s=>s.cues))]
    return {usable:valid.length>=2,id,status:valid.at(-1).status,cues,frames:valid.length,
      brisk:valid.some(s=>s.brisk),expansion:valid.some(s=>s.expansion&&s.brisk),
      start:valid[0].t,end:valid.at(-1).t}
  }
}
export function bodyRecord(s,hands=[]){
  const {t,status,usable,cues,brisk,expansion,arms,wrists,tilt,tiltChange,lean,speed,id}=s||{}
  return {t,status,usable:!!usable,id,cues:cues||[],brisk,expansion,arms,wrists,
    tilt:round(tilt),tiltChange:round(tiltChange),lean:round(lean),speed:round(speed),hands:hands.map(h=>h.name)}
}
const bones=[[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[0,17]]
export function skeleton(ctx,s,box,mirror=false,mini=false,hands=[]){
  if(!s?.usable)return
  const p=s.points
  const xy=a=>[box.x+box.w*(mirror?1-a.x:a.x),box.y+box.h*a.y]
  ctx.save()
  ctx.lineWidth=mini?2.6:2.5;ctx.lineCap='round';ctx.strokeStyle=mini?'#22272b':'#ffffffcc'
  for(const [a,b] of links)if(p[a]&&p[b]){
    ctx.beginPath();ctx.moveTo(...xy(p[a]));ctx.lineTo(...xy(p[b]));ctx.stroke()
  }
  ctx.save();ctx.lineWidth=1.8;ctx.lineJoin='round'
  for(const hand of hands)for(const line of bones){
    ctx.beginPath();line.forEach((i,n)=>n?ctx.lineTo(...xy(hand.joints[i])):ctx.moveTo(...xy(hand.joints[i])));ctx.stroke()
  }
  ctx.restore()
  for(const [i,q] of Object.entries(p)){
    if(i==='0')continue
    ctx.beginPath();ctx.arc(...xy(q),mini?3.7:4,0,2*Math.PI)
    ctx.fillStyle='#fff';ctx.fill();ctx.lineWidth=1.7;ctx.stroke()
  }
  if(mini&&p[0]){
    ctx.beginPath();ctx.arc(...xy(p[0]),Math.max(4,Math.min(11,box.h*s.span*.2)),0,2*Math.PI)
    ctx.fillStyle='#e6e9e7';ctx.fill();ctx.stroke()
  }
  ctx.restore()
}

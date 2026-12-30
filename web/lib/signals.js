import {FineFace} from './detail.js'
import {texturePoints} from './texture.js'
import {HeadGesture} from './gesture.js'
export const clamp = (n, min=0, max=1) => Math.max(min, Math.min(max, n))

// A short excursion relative to a rolling baseline, never an emotion diagnosis.
export class Excursion {
  base = null
  active = null
  update(value, t) {
    if (this.base == null || t - this.prev > .15 || t <= this.prev) {
      this.active = null
      this.base = value
    }
    const dt = t - (this.prev ?? t)
    this.prev = t
    const delta = value - this.base
    if (!this.active && delta >= .18) this.active = {start:t, peak:delta, peakAt:t, frames:0}
    const a = this.active
    if (a) {
      a.frames++
      if(delta>a.peak){a.peakAt=t;a.peak=delta}
      const duration = t - a.start
      if (duration > .5) {
        this.active = null
        this.base = value
      } else if (delta <= .08) {
        this.active = null
        if (a.frames >= 3 && duration >= .06 && a.peak >= .23) {
          return {start:a.start,peakAt:a.peakAt, duration:Math.round(duration*1000), peak:+a.peak.toFixed(2)}
        }
      }
    } else this.base += delta * (1 - Math.exp(-dt/1.1))
  }
}

const dist = (a,b) => Math.hypot(a.x-b.x, a.y-b.y)
const pos = p => ({x:p.x, y:p.y})
const middle = (a,b) => ({x:(a.x+b.x)/2, y:(a.y+b.y)/2})

// Contours for the small drawing of the face, upright and scaled to face width.
export const contours={
  oval:[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109],
  browR:[70,63,105,66,107,55,65,52,53,46],browL:[336,296,334,293,300,276,283,282,295,285],
  eyeR:[33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7],eyeL:[362,398,384,385,386,387,388,466,263,249,390,373,374,380,381,382],
  irisR:[469,470,471,472],irisL:[474,475,476,477],nose:[168,6,197,195,5],nostril:[98,97,2,326,327],
  lips:[61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146],
  gap:[78,191,80,81,82,13,312,311,310,415,308,324,318,402,317,14,87,178,88,95],
}
function sketch(points,aspect,roll){
  const mid=middle(points[234],points[454]),c=Math.cos(-roll*Math.PI/180),s=Math.sin(-roll*Math.PI/180)
  const w=Math.hypot((points[454].x-points[234].x)*aspect,points[454].y-points[234].y)||1
  return Object.fromEntries(Object.entries(contours).map(([k,list])=>[k,list.filter(i=>points[i]).map(i=>{
    const x=(points[i].x-mid.x)*aspect/w,y=(points[i].y-mid.y)/w
    return [+(x*c-y*s).toFixed(3),+(x*s+y*c).toFixed(3)]
  })]))
}

export function measureFace(points, categories, aspect=1) {
  const b = Object.fromEntries(categories.map(x=>[x.categoryName, x.score]))
  const both = key => ((b[key+'Left']||0)+(b[key+'Right']||0))/2
  const edge = middle(points[234],points[454])
  const w = dist(points[234],points[454])
  const h = dist(points[10],points[152])
  const eye = middle(points[33],points[263])
  const pitch = (points[1].y-eye.y)/Math.max(h,.01)
  const yaw = (points[1].x-edge.x)/Math.max(w,.01)
  // Roll of the eye line in pixels, accounting for portrait vs landscape aspect.
  const roll=Math.atan2(points[263].y-points[33].y,(points[263].x-points[33].x)*aspect)*180/Math.PI
  return {center:edge, w, h, pitch, yaw, roll, sketch:sketch(points,aspect,roll),
    mouthRatio:dist(points[61],points[291])/Math.max(w,.001),
    horizontal:((b.eyeLookOutLeft||0)+(b.eyeLookInRight||0)-(b.eyeLookOutRight||0)-(b.eyeLookInLeft||0))/2,
    downward:both('eyeLookDown'),upward:both('eyeLookUp'),points:{
    irisL:pos(points[473]??points[263]),irisR:pos(points[468]??points[33]),
    ...texturePoints(points),
    brow:pos(points[105]), eyes:pos(points[159]), nose:pos(points[1]),
    leftEye:pos(points[386]),rightEye:pos(points[159]),
    eyeR:middle(points[33],points[133]),eyeL:middle(points[362],points[263]),
    lowerLip:pos(points[17]),upperLip:pos(points[0]),jawTip:pos(points[152]),
    lipR:pos(points[61]),lipL:pos(points[291]),
    mouth:pos(points[13]), corner:pos(points[291]), cheek:pos(points[50]),
  }, values:{
    smile:both('mouthSmile'), blink:both('eyeBlink'), squint:both('eyeSquint'),
    raise:Math.max(b.browInnerUp, both('browOuterUp')), frown:both('browDown'),
    wide:both('eyeWide'), jaw:b.jawOpen, press:both('mouthPress'),
    down:both('mouthFrown'), pucker:b.mouthPucker,
    cheekRaise:both('cheekSquint'), puff:b.cheekPuff, wrinkle:both('noseSneer'),
    raiseLip:both('mouthUpperUp'),lowerLip:both('mouthLowerDown'),
    stretch:both('mouthStretch'),dimple:both('mouthDimple'),funnel:b.mouthFunnel,
    jawSide:Math.max(b.jawLeft,b.jawRight), jawForward:b.jawForward,
    tuck:Math.max(b.mouthRollLower,b.mouthRollUpper), chin:b.mouthShrugLower,
    winkL:Math.max(0,b.eyeBlinkLeft-b.eyeBlinkRight),
    winkR:Math.max(0,b.eyeBlinkRight-b.eyeBlinkLeft),
    smileL:Math.max(0,b.mouthSmileLeft-b.mouthSmileRight),
    smileR:Math.max(0,b.mouthSmileRight-b.mouthSmileLeft),
  }}
}

// Per-region movement channels. Thresholds are display heuristics, not certified FACS scores.
export const motions=[
  ['raise','提眉','brow',.43],['frown','眉间收紧','glabella',.31],
  ['blink','闭眼','eyes',.54],['wide','睁眼','eyes',.36],['squint','眼角收紧','templeR',.53],
  ['winkL','左眼闭合','leftEye',.46],['winkR','右眼闭合','rightEye',.46],
  ['cheekRaise','脸颊上提','cheekL',.25],['puff','鼓腮','cheekR',.32],
  ['wrinkle','皱鼻','bridge',.23],['raiseLip','上唇抬起','upperLip',.42],
  ['lowerLip','下唇下拉','lowerLip',.44],['chin','下唇上推','chin',.46],
  ['press','双唇抿紧','mouth',.42],['stretch','唇部横向拉伸','mouth',.42],
  ['pucker','嘴唇前突','mouth',.58],['funnel','嘴唇收圆','mouth',.5],
  ['tuck','嘴唇内卷','mouth',.38],['dimple','嘴角收紧','foldL',.41],
  ['smile','嘴角上扬','corner',.34],['down','嘴角下压','corner',.42],
  ['smileL','左嘴角上扬','lipL',.36],['smileR','右嘴角上扬','lipR',.36],
  ['jaw','下颌张开','jawTip',.4],['jawSide','下颌侧移','jawTip',.29],
  ['jawForward','下颌前伸','jawTip',.38],
]
const candidates=Object.fromEntries(motions.filter(([key])=>!['jaw','blink','winkR','winkL','smileL','smileR'].includes(key))
  .map(([key,name])=>[key,name]))
export function facialActions(v) {
  return motions.filter(([key,,,threshold])=>v[key]>=threshold)
    .map(([key,name,anchor,threshold])=>({key,name,anchor,amplitude:v[key],strength:v[key]/threshold}))
    .sort((a,b)=>b.strength-a.strength)
}
function label(values, pitch, roll) {
  const v=values
  if(v.blink>.54)return ['闭眼','eyes']
  if(v.smile>.4)return ['嘴角上扬','corner']
  if(Math.abs(roll)>12 && v.squint>.42)return ['歪头眯眼','eyes']
  if(Math.abs(roll)>17)return ['头部倾斜','nose']
  const options = [
    [v.blink/.56, '闭眼', 'eyes'], [v.smile/.27, '嘴角上扬', 'corner'],
    [v.squint/.53, '眼角收紧', 'eyes'], [v.raise/.43, '眉毛抬起', 'brow'],
    [v.frown/.31, '眉头收紧', 'brow'], [v.wide/.36, '眼睛睁大', 'eyes'],
    [v.jaw/.4, '张口', 'mouth'], [v.press/.42, '双唇抿紧', 'mouth'],
    [v.down/.42,'嘴角下压','corner'], [v.pucker/.58,'嘴唇前突','mouth'],
    [Math.abs(pitch)/.073, pitch>0?'低头':'抬头', 'nose'],
  ]
  options.sort((a,b)=>b[0]-a[0])
  return options[0][0]>=1 ? options[0].slice(1) : ['未见明显动作', 'cheek']
}

export function adapt(values, baseline) {
  if(!baseline) return {...values}
  return Object.fromEntries(Object.entries(values).map(([key,v])=>{
    const base=clamp(baseline[key]||0,0,.80)
    return [key,clamp((v-base)/(1-base))]
  }))
}

class Track {
  constructor(id, face, t) {
    this.id = id
    this.prev = face
    this.pitch = face.pitch
    this.v = {...face.values}
    this.last = t
    this.detectors = Object.fromEntries(Object.keys(candidates).map(k=>[k,new Excursion()]))
    this.trail = []
  }
  update(face, t, events) {
    const dt = clamp(t-this.last,.001,.4)
    const alpha = 1-Math.exp(-dt/.052)
    const stable = Math.abs(face.yaw-this.prev.yaw)<.085 && Math.abs(face.pitch-this.prev.pitch)<.07
    if (!stable) this.moved = t
    for(const [k,x] of Object.entries(face.values)) {
      this.v[k] += (x-this.v[k])*alpha
      const short = this.detectors[k]?.update(x,t)
      if(short && !(this.moved >= short.start-.05) && !(k==='squint' && this.blinked >= short.start-.08)) {
        events.push({...short, name:candidates[k], id:this.id})
      }
    }
    if(face.values.blink>.35) this.blinked=t
    this.pitch += (face.pitch-this.pitch)*(1-Math.exp(-dt/2))
    const relative=adapt(this.v,this.neutral)
    this.roll=(this.roll??face.roll??0)*(1-alpha)+(face.roll??0)*alpha
    const actions=facialActions(relative)
    // Weak co-movements often fall below the individual display thresholds. Preserve
    // their duration and shape; articulation may prevent lip closure altogether.
    const v=relative
    const valid=stable && Math.abs(face.yaw)<.21 && Math.abs(face.roll)<28 &&
      this.v.blink<.46 && this.v.smile<.24 && v.raise<.38
    const relativeFurrow=this.neutral && v.frown>.075 && this.v.frown>.145 &&
      this.v.squint>.45 && this.v.squint>(this.neutral.squint||0)+.035
    const narrowing=valid && (relativeFurrow || (v.frown>.135 && this.v.squint>.37) ||
      (v.squint>.14 && this.v.frown>.16) || (v.frown>.22 && v.press>.13))
    if(!narrowing)this.strainAt=null
    else this.strainAt??=t
    const browEye=narrowing && t-this.strainAt>=.1
    if(browEye)actions.unshift({key:'browEye',name:'眉眼收紧',anchor:'glabella',
      amplitude:Math.max(v.frown,v.squint),strength:1.65})
    const tension={browEye,seconds:browEye?+(t-this.strainAt).toFixed(2):0,
      pressed:valid && v.frown>.26 && (v.press>.21 || v.wrinkle>.21),
      valid}
    let [name,anchor] = label(relative,face.pitch-this.pitch,this.roll-(this.neutral?.roll||0))
    if(actions.length && (name==='未见明显动作'||actions[0].strength>1.6 && !['闭眼','嘴角上扬','歪头眯眼'].includes(name))){
      name=actions[0].name
      anchor=actions[0].anchor
    }
    if(this.pending!==name) {this.pending=name;this.since=t}
    if(!this.name || name==='眉眼收紧' || name==='闭眼' || t-this.since>.065 || this.name==='闭眼') {
      this.name=name;this.anchor=anchor
    }
    this.trail.push([t, face.values.jaw])
    this.trail = this.trail.filter(a=>t-a[0]<.45)
    const jaws=this.trail.map(a=>a[1])
    const fine=(this.fine??=new FineFace()).read(face,t)
    for(const e of fine.events)events.push({...e,id:this.id})
    const gesture=(this.head??=new HeadGesture()).read(face,t)
    this.prev=face
    this.last=t
    return {id:this.id,gesture,center:face.center,w:face.w,h:face.h,name:this.name,point:face.points[this.anchor],
      detail:fine.detail,pitch:face.pitch,actions,tension,points:face.points,yaw:face.yaw,horizontal:face.horizontal,sketch:face.sketch,anchor:this.anchor,
      values:relative, roll:this.roll, movement:Math.max(...jaws)-Math.min(...jaws)}
  }
}

export class Tracker {
  tracks=[]
  counter=0
  calibrate(id,values){
    const target=this.tracks.find(tr=>tr.id===id)
    if(target)target.neutral=values
  }
  update(faces,t) {
    this.tracks=this.tracks.filter(tr=>t>=tr.last && t-tr.last<.46)
    const used=new Set(), events=[]
    const matches=faces.map(f=>this.tracks.map(tr=>{
      const ratio=Math.abs(Math.log(f.w/tr.prev.w))
      const cost=dist(f.center,tr.prev.center)/Math.max(.07,f.w)+.4*ratio
      return {tr,cost:ratio<.57?cost:Infinity}
    }).sort((a,b)=>a.cost-b.cost))
    const out=faces.map((f,i)=>{
      let tr=matches[i].find(x=>x.cost<.69&&!used.has(x.tr))?.tr
      if(!tr) {tr=new Track(++this.counter,f,t);this.tracks.push(tr)}
      used.add(tr)
      return tr.update(f,t,events)
    })
    return {faces:out.sort((a,b)=>b.w*b.h-a.w*a.h), events}
  }
}

export function measureHand(p) {
  // A small fingertip-to-base distance relative to the proximal joints indicates curl.
  const count=[5,9,13,17].filter(i=>dist(p[i],p[i+3])<1.34*dist(p[i],p[i+1])).length
  return {point:pos(p[9]),wrist:pos(p[0]),joints:p.map(pos), name:count>=3?'手指弯曲':count===0?'手掌展开':'手部动作'}
}

export function question(text) {
  return /[吗呢？?]|怎么|什么|为何|哪[里个些]|谁|难道|是不是|能否|多少|\b(why|what|who|where|how|when|can you|do you)\b/i.test(text)
}

// Lexical cues only. Never infer a hidden intention from a word or from a face.
const cues=[
  ['道歉',/对不起|抱歉|不好意思|\bsorry\b/i],
  ['感谢',/多谢|谢谢|感谢|\bthanks?\b/i],
  ['否定或分歧',/不同意|不是这样|不喜欢|不开心|不对|不行|我反对|\b(disagree|don't agree)\b/i],
  ['肯定回应',/没问题|同意|是的|好的|说得对|当然可以|\b(agree|okay|yes)\b/i],
  ['正向表达',/高兴|开心|喜欢|太棒|真好|好开心|太赞|\b(happy|great|love)\b/i],
  ['负向表达',/生气|难过|遗憾|担心|害怕|伤心|失望|\b(sad|angry|upset|afraid)\b/i],
  ['请求',/请你|麻烦你|能不能|可不可以|\bplease\b/i],
]
export function lexicalCue(text) {
  const tail=text.trim().replace(/[。！!]+$/,'').split(/[。！!]/).at(-1).slice(-28)
  for(const [act,re] of cues){
    const found=tail.match(re)
    if(found)return {act,token:found[0]}
  }
  if(question(tail.slice(-14)))return {act:'疑问句线索',token:tail.slice(-12)}
  return null
}


import {clamp} from './signals.js'
import {t as tr} from './i18n.js'
import {sites} from './texture.js'

import {skeleton} from './body.js'
const paths={
  gear:'M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8M10.3 3h3.4l.5 2.6 2 1.1 2.5-.9 1.7 3-2 1.7v2.9l2 1.7-1.7 3-2.5-.9-2 1.1-.5 2.7h-3.4l-.5-2.7-2-1.1-2.5.9-1.7-3 2-1.7v-2.9l-2-1.7 1.7-3 2.5.9 2-1.1z',
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2c5 5.500 5 14.500 0 20M12 2c-5 5.500-5 14.500 0 20',
  more:'M4.500 12h1M11.500 12h1M18.500 12h1',
  list:'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  pen:'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  history:'M3 12a9 9 0 1 1 2.64 6.36M3 4v8h7M12 7v5l3 2',
  body:'M15 4.7a3 3 0 1 1-6 0 3 3 0 0 1 6 0M3 9l5 2h8l5-2M8 11l1 5-2 6M16 11l-1 5 2 6M9 16h6',
  message:'M6 4h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-7l-5 3v-3a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3M7 9h10M7 13h6',
  focus:'M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3M21 16v3a2 2 0 0 1-2 2h-3M8 10h.1M16 10h.1M8 15q4 4 8 0',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4.5 2.6Q12 12 12 14M12 17h.01',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 16v-5M12 7h.01',
  export:'M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  upload:'M12 15V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  camera:'M5 5h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2M16 10l6-4v12l-6-4',
  sample:'M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1M10 8l6 4-6 4z',
  play:'M6 4l14 8-14 8z',pause:'M6 4h4v16H6zM14 4h4v16h-4z',stop:'M5 5h14v14H5z',
  volume:'M3 9h4l5-5v16l-5-5H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14',
  mute:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m-6 0 6-6',
  cc:'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2M10 10c-5-5-5 9 0 4M18 10c-5-5-5 9 0 4',
  full:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
  stars:'M10 3Q10 12 1 12q9 0 9 9 0-9 9-9-9 0-9-9M19 2q0 4-4 4 4 0 4 4 0-4 4-4-4 0-4-4',
  mic:'M9 5a3 3 0 1 1 6 0v6a3 3 0 1 1-6 0zM5 10a7 7 0 0 0 14 0M12 17v4M9 21h6',
  pulse:'M2 12h5l3-9 4 18 3-9h5'
}
export function icon(el,name) {
  el.querySelector('svg')?.remove()
  el.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>')
}
export const $=id=>document.getElementById(id)
const pad=n=>String(n).padStart(2,'0')
export function time(t,precise=false) {
  t=Number.isFinite(t)?Math.max(t,0):0
  return pad(Math.floor(t/60))+':'+pad(Math.floor(t%60))+(precise?'.'+pad(Math.floor(t*100)%100):'')
}

function context(el) {
  const w=el.clientWidth,h=el.clientHeight,d=Math.min(2,devicePixelRatio)
  if(el.width!==Math.round(w*d)||el.height!==Math.round(h*d)){
    el.width=Math.round(w*d);el.height=Math.round(h*d)
  }
  const c=el.getContext('2d')
  c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h)
  return {c,w,h}
}

let selectedRegion=null
const groups=[
  ['额头','forehead'],['眉间','glabella'],['眼尾','templeR','templeL'],
  ['眼下','lowerR','lowerL'],['鼻梁','bridge'],['脸颊','cheekR','cheekL'],
  ['鼻唇沟','foldR','foldL'],['下巴','chin']
]
const signed=value=>(value>0?'+':'')+value.toFixed(2)
export function renderFace(face) {
  const skin=face?.texture
  const zones=skin?.regions||[]
  const state=skin?.status
  $('textureState').textContent=tr(skin?(state==='有效'?'':state):'没看到脸')
  const motions=$('motionTags')
  const names=face?[...new Set([face.name,...face.actions.map(a=>a.name)])]:[]
  if(motions.dataset.key!==JSON.stringify([tr('平静'),names])){
    motions.dataset.key=JSON.stringify([tr('平静'),names])
    motions.replaceChildren()
    for(const name of names){
      const el=document.createElement('span')
      el.textContent=tr(name);motions.append(el)
    }
  }
  let detail=state==='脸部过小'?tr('脸在画面里太小，靠近一些才能看清纹理'):
    state==='建立基线'?tr('正在记住自然状态，请放松面部'):
    state==='检查光照'?tr('光线变化太大，暂停比较'):
    state==='请正对镜头'?tr('角度较大，暂停比较'):tr('数值是和自然状态相比的变化，点一下可在画面上定位')
  const changes=[]
  groups.forEach(([name,...keys],i)=>{
    const values=zones.filter(z=>keys.includes(z.key))
    const valid=values.filter(z=>z.status==='有效').sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta))
    const first=valid[0]
    const button=$('regions').children[i]
    const chosen=selectedRegion===i
    button.setAttribute('aria-pressed',String(chosen))
    button.dataset.gain=first?.change==='增强'?'up':first?.change==='减弱'?'down':''
    button.lastChild.textContent=first?signed(first.delta):'—'
    const label=values.map(v=>tr(v.name)+' '+(v.status==='有效'?signed(v.delta)+' '+tr(v.change):tr(v.status))).join(' · ')
    button.title=label||tr(name)
    button.firstChild.data=tr(name)
    if(first && first.change!=='稳定')changes.push(first.name+'暗纹'+first.change)
    if(chosen && label)detail=label
  })
  if(selectedRegion==null && changes.length)detail=changes.map(x=>tr(x)).join(' · ')
  $('regionInfo').textContent=detail
}

export function drawLabel(frame,box,mirrored,id) {
  const {c,w,h}=context($('overlay'))
  if(!frame || !box) return
  const s=clamp(w/650,.78,1.65), used=[]
  function note(item,text,primary) {
    text=tr(text)
    const x=box.x+box.w*(mirrored?1-item.point.x:item.point.x),y=box.y+box.h*item.point.y
    if(x<0||y<0||x>w||y>h)return
    const right=x<w*.50
    const color=primary?'#ffffff':'#d9dedb'
    c.font='550 '+Math.round(14*s)+'px -apple-system, sans-serif'
    const width=c.measureText(text).width+26*s,height=31*s
    const left=clamp(right?x+w*.19:x-w*.19-width,14*s,w-width-14*s)
    let cy=clamp(y+(y>h*.57?-1:1)*h*.16,53*s,h-65*s)
    for(const rect of used) {
      if(Math.abs(cy-rect.y)<height+4 && left<rect.right && left+width>rect.left){
        cy=clamp(rect.y+(cy>h/2?-1:1)*(height+6),53*s,h-65*s)
      }
    }
    used.push({y:cy,left,right:left+width})
    const tx=right?left:left+width
    c.lineWidth=1.2*s;c.strokeStyle=color;c.fillStyle=color
    c.shadowBlur=3;c.shadowColor='#000'
    c.beginPath();c.moveTo(x,y);c.lineTo(tx+(right?-15:15)*s,cy);c.lineTo(tx,cy);c.stroke()
    c.beginPath();c.arc(x,y,5.5*s,0,Math.PI*2);c.stroke()
    c.beginPath();c.arc(x,y,2.5*s,0,Math.PI*2);c.fill()
    c.shadowBlur=0
    c.fillStyle='#14171ad9';c.strokeStyle='#ffffff40';c.lineWidth=.9*s
    c.beginPath();c.roundRect(left,cy-height/2,width,height,7*s);c.fill();c.stroke()
    c.fillStyle=color;c.textBaseline='middle';c.textAlign='center'
    c.fillText(text,left+width/2,cy+1)
  }
  const focused=frame.faces.find(f=>f.id===id)
  if(focused && (selectedRegion!=null || $('skinOverlay').checked)){
    const f=focused
    for(const [key,,rw,rh] of sites){
      const chosen=selectedRegion!==null && groups[selectedRegion].includes(key)
      if(!chosen&&!$('skinOverlay').checked)continue
      const p=f.points[key], reading=f.texture?.regions.find(r=>r.key===key)
      const width=f.w*box.w
      const x=box.x+box.w*(mirrored?1-p.x:p.x),y=box.y+box.h*p.y
      c.save()
      c.translate(x,y);c.rotate((mirrored?-1:1)*f.roll*Math.PI/180)
      c.strokeStyle=chosen?'#fff':reading?.change==='增强'?'#ffbe72':reading?.status==='有效'?'#ffffff':'#b9bfbc'
      c.lineWidth=chosen?2:1
      if(reading?.status!=='有效')c.setLineDash([3,3])
      c.fillStyle=chosen?'#f6db8455':'#ffffff14'
      c.beginPath();c.roundRect(-rw*width/2,-rh*width/2,rw*width,rh*width,3);c.fill();c.stroke()
      c.restore()
    }
  }
  if($('skeleton').checked)skeleton(c,frame.body,box,mirrored)
  if(!$('labels').checked)return
  for(const f of frame.faces) {
    if(f.detail?.notes.some(n=>n===f.detail.gaze))note({point:f.points.irisR},f.detail.gaze,false)
    if(f.gesture)note({point:f.points.nose},f.gesture.name,f.id===id)
    else if(f.name!=='未见明显动作')note(f,f.name,f.id===id)
    if(f.id!==id||frame.faces.length>1||w<460)continue
    const points=[f.point]
    const max=frame.hands.length?2:3
    const changes=(f.texture?.regions||[]).filter(v=>v.change==='增强').sort((a,b)=>b.delta-a.delta)
    const extras=[...changes.map(v=>({name:v.name+'暗纹增强',anchor:v.key})),...f.actions]
    for(const a of extras){
      if(points.length>=max)break
      const p=f.points[a.anchor]
      if(a.name===f.name||points.some(q=>Math.hypot((p.x-q.x)/f.w,(p.y-q.y)/f.h)<.24))continue
      note({point:p},a.name,true)
      points.push(p)
    }
  }
  if(frame.body?.usable && frame.body.cues.length && used.length<3 && w>=420){
    const p=frame.body.points, cue=frame.body.cues[0]
    const wrist=[p[15],p[16]].filter(Boolean).sort((a,b)=>a.y-b.y)[0]
    const anchor=/手|臂/.test(cue)?wrist||p[13]||p[14]:p[11]
    if(anchor)note({point:anchor},cue,false)
  }
  if ($('hands').checked) for(const hand of frame.hands) note(hand,hand.name,true)
}

export function setup(redraw){
  document.querySelectorAll('[data-icon]').forEach(el=>icon(el,el.dataset.icon))
  groups.forEach(([name],i)=>{
    const el=document.createElement('button')
    el.append(tr(name),document.createElement('span'))
    el.onclick=()=>{selectedRegion=selectedRegion===i?null:i;redraw()}
    $('regions').append(el)
  })
}

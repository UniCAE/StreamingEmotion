import {$} from './draw.js'
import {t as tr,label} from './i18n.js'
import {soundNames} from './sounds.js'
// The four cards show live measurements as pictures. Numbers live in the detail panel.
export const inks={anger:'#d2452d',sad:'#3b6fc9',joy:'#c98a00',tense:'#7c55c4',shame:'#c0487a',surprise:'#0d8b86',disgust:'#6c8120'}
const ink='#14171a',quiet='#aeb5b1',faint='#e4e7e4'
function board(id){
  const el=$(id),w=el.clientWidth,h=el.clientHeight
  if(!w||!h)return null
  const d=Math.min(2,devicePixelRatio),W=Math.round(w*d),H=Math.round(h*d)
  if(el.width!==W||el.height!==H){el.width=W;el.height=H}
  const c=el.getContext('2d')
  c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);c.lineCap=c.lineJoin='round'
  return {c,w,h}
}
// Which part of the face carries each feeling, so the drawing can point at it.
const carries={joy:['lips','gap'],sad:['lips','gap'],disgust:['lips','gap','nostril'],anger:['browR','browL','lips'],
  tense:['browR','browL'],surprise:['browR','browL','eyeR','eyeL','gap']}
let shape=null
function drawFace(face,tags,mirror){
  const b=board('faceMap');if(!b)return
  const {c,w,h}=b
  if(!face?.sketch){
    shape=null
    c.strokeStyle=faint;c.lineWidth=2;c.setLineDash([4,6])
    c.beginPath();c.ellipse(w/2,h/2,h*.3,h*.4,0,0,7);c.stroke();c.setLineDash([]);return
  }
  // Ease between readings so the outline does not shiver at the detector's noise level.
  if(!shape||shape.id!==face.id)shape={id:face.id,s:structuredClone(face.sketch)}
  else for(const k in face.sketch)face.sketch[k].forEach((p,i)=>{const q=shape.s[k][i];q[0]+=(p[0]-q[0])*.55;q[1]+=(p[1]-q[1])*.55})
  const s=shape.s,xs=s.oval.map(p=>p[0]),ys=s.oval.map(p=>p[1]),top=Math.min(...ys),tall=Math.max(...ys)-top
  const left=Math.min(...xs),wide=Math.max(...xs)-left
  const size=Math.min((h-14)/tall,(w-6)/wide),y0=(h-tall*size)/2-top*size,sign=mirror?-1:1,x0=w/2-sign*(left+wide/2)*size
  const hot=new Set(tags.flatMap(x=>carries[x.family]||[])),tint=inks[tags[0]?.family]
  const path=(k,close)=>{c.beginPath();s[k].forEach((p,i)=>c[i?'lineTo':'moveTo'](x0+sign*p[0]*size,y0+p[1]*size));if(close)c.closePath()}
  path('oval',true);c.fillStyle=tint?tint+'14':'#f3f4f3';c.fill();c.strokeStyle=quiet;c.lineWidth=1.4;c.stroke()
  for(const k of ['nose','nostril','eyeR','eyeL','browR','browL','lips','gap']){
    if(!s[k].length)continue
    const on=hot.has(k),open=k==='nose'||k==='nostril'
    path(k,!open);c.strokeStyle=on?tint:open?quiet:ink;c.lineWidth=on?2.8:open?1.1:1.6
    if(k.startsWith('brow')){c.fillStyle=on?tint:ink;c.fill()}
    if(k==='gap'){c.fillStyle=on?tint:ink;c.fill()}else c.stroke()
  }
  for(const k of ['irisR','irisL'])if(s[k].length&&face.values.blink<.5){path(k,true);c.fillStyle=ink;c.fill()}
}
const order=[['joy','开心'],['surprise','惊讶'],['sad','不开心'],['disgust','嫌弃'],['anger','不满'],['tense','紧张']]
let bars
function drawScores(scores,on){
  if(!bars){
    bars=order.map(([k,name])=>{
      const row=document.createElement('div'),b=document.createElement('span'),track=document.createElement('i'),fill=document.createElement('u')
      row.dataset.family=k;track.append(fill);row.append(b,track);$('faceScores').append(row)
      return {k,name,row,b,fill}
    })
  }
  for(const x of bars){
    const v=scores?.[x.k]||0
    if(x.b.textContent!==label(x.name))x.b.textContent=label(x.name)
    x.fill.style.width=Math.round(Math.min(1,v/.9)*100)+'%'
    x.row.classList.toggle('on',on.has(x.k))
  }
}
const toneFamily={愤怒:'anger',悲伤:'sad',害怕:'tense',愉快:'joy',惊讶:'surprise',嫌恶:'disgust'}
const span=6
function drawVoice({history,noises,t,audio}){
  const b=board('contour');if(!b)return
  const {c,w,h}=b,base=h-6,x=at=>w*(1-(t-at)/span)
  const tone=audio?.tone?.stable?toneFamily[audio.tone.name]:null
  const data=history.filter(p=>t-p.t<=span&&p.t<=t+.1),bw=Math.max(2,w/(span/.08)-1.2)
  const mid=h*.56
  c.fillStyle=faint;c.fillRect(0,mid-.5,w,1)
  for(const p of data){
    const level=Math.max(0,Math.min(1,(p.db+58)/48))*(h*.36)
    c.fillStyle=p.voiced?(tone&&t-p.t<2.6?inks[tone]:'#59615d'):'#c9ceca'
    c.beginPath();c.roundRect(x(p.t),mid-Math.max(1,level),bw,Math.max(2,level*2),bw/2);c.fill()
  }
  c.strokeStyle=ink;c.lineWidth=2;c.beginPath()
  let link=null
  for(const p of data){
    if(!p.hz||p.hz>480){link=null;continue}
    const y=4+(1-Math.max(0,Math.min(1,Math.log2(p.hz/70)/2.6)))*(h*.5)
    if(link&&p.t-link<.2)c.lineTo(x(p.t),y);else c.moveTo(x(p.t),y)
    link=p.t
  }
  c.globalAlpha=.85;c.stroke();c.globalAlpha=1
  c.font='600 12px -apple-system,"PingFang SC",sans-serif';c.textBaseline='middle'
  for(const n of noises){
    if(n.breath||t-n.peak>span||n.peak>t+.3)continue
    const family={sigh:'sad',laugh:'joy',cry:'sad',gasp:'surprise'}[n.kind],text=tr(soundNames[n.kind]||'')
    if(!text)continue
    const width=c.measureText(text).width+16,left=Math.max(0,Math.min(w-width,x(n.peak)-width/2))
    c.fillStyle=inks[family];c.beginPath();c.roundRect(left,base-19,width,21,7);c.fill()
    c.fillStyle='#fff';c.fillText(text,left+8,base-8)
  }
}
// Bars start in the middle: this person's usual level.
function gauge(id,value,range,text){
  const el=$(id),known=Number.isFinite(value),n=known?Math.max(-1,Math.min(1,value/range)):0
  el.classList.toggle('unknown',!known)
  const u=el.querySelector('u')
  u.style.left=(50+Math.min(0,n)*50)+'%';u.style.width=Math.abs(n)*50+'%'
  const out=el.querySelector('b'),say=known?text(value):'—'
  if(out.textContent!==say)out.textContent=say
}
const place={bad:12,flat:50,good:88}
function drawWords(turn){
  const where=(turn&&!turn.moment?turn.language:null)?.outcome??null,mark=$('outcomeMark')
  mark.hidden=!where;if(where)mark.style.left=place[where]+'%'
  $('outcome').dataset.at=where||''
}
export function drawCards({current,t,face,reader,mirror,history,noises}){
  drawFace(face,reader?.tags||[],mirror)
  drawScores(reader?.scores,new Set((reader?.tags||[]).map(x=>x.family)))
  const audio=current.turn?.audio?.voiced?current.turn.audio:current.audio
  drawVoice({history,noises,t,audio})
  gauge('gPitch',audio?.voiced?audio.shift??undefined:undefined,8,v=>Math.abs(v)<1.5?tr('平常'):tr(v>0?'偏高':'偏低'))
  gauge('gLoud',audio?.voiced?audio.gain??undefined:undefined,12,v=>Math.abs(v)<2.5?tr('平常'):tr(v>0?'偏大':'偏小'))
  gauge('gRate',audio?.rate?audio.rate-4.4:undefined,3,v=>Math.abs(v)<1.2?tr('平常'):tr(v>0?'偏快':'偏慢'))
  drawWords(current.turn)
}
export function showDetail(channel){
  const box=$('detailPanel')
  if(!box.open)box.showModal()
  $(channel+'Detail').scrollIntoView({block:'start'})
}

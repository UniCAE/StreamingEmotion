import {$,time} from './draw.js'
import {clamp} from './signals.js'
import {t as tr,label} from './i18n.js'

// The axes follow Russell's circumplex. These word coordinates are approximate;
// compress the square into a disc so both extremes of each axis remain visible.
export function xy(v,a){
  return [v*Math.sqrt(1-a*a/2),-a*Math.sqrt(1-v*v/2)]
}
const inks={anger:'#d2452d',sad:'#3b6fc9',joy:'#c98a00',tense:'#7c55c4',shame:'#c0487a',surprise:'#0d8b86',disgust:'#6c8120'}
const color=row=>inks[row.family]||'#6b7075'
let pinned=null,lastTimeline,markers=[],listed=0
function wheel(rows,active){
  const canvas=$('wheel')
  const size=canvas.clientWidth
  if(!size)return
  const res=Math.round(size*Math.min(2,devicePixelRatio))
  if(canvas.width!==res)canvas.width=canvas.height=res
  const c=canvas.getContext('2d')
  c.setTransform(res/210,0,0,res/210,res/2,res/2)
  c.clearRect(-105,-105,210,210)
  const R=80,rad=Math.PI/180
  c.lineWidth=.8
  // Clockwise from the top: excited, pleased, calm, low, unpleasant, tense.
  const colors=['surprise','joy','joy','joy','joy','sad','sad','sad','disgust','anger','anger','tense'].map(k=>inks[k])
  colors.forEach((fill,i)=>{
    const angle=(i*30-90)*rad
    c.fillStyle=fill
    for(const [a,b,alpha] of [[0,.33,.04],[.34,.66,.08],[.67,1,.14]]){
      c.globalAlpha=alpha
      c.beginPath()
      c.arc(0,0,R*b,angle+.006,angle+30*rad-.006)
      c.arc(0,0,R*a,angle+30*rad-.006,angle+.006,true)
      c.closePath();c.fill()
    }
  })
  c.globalAlpha=1
  c.strokeStyle='#8a918d88'
  c.setLineDash([2,3]);c.beginPath();c.moveTo(-R,0);c.lineTo(R,0);c.moveTo(0,-R);c.lineTo(0,R);c.stroke();c.setLineDash([])
  c.font='11px sans-serif';c.textBaseline='middle';c.textAlign='center';c.fillStyle='#4b5257'
  c.fillText(tr('激动'),0,-94);c.fillText(tr('平静'),0,94)
  for(const [word,x,turn] of [['不愉快',-93,-1],['愉快',93,1]]){
    c.save();c.translate(x,0);c.rotate(turn*Math.PI/2);c.fillText(tr(word),0,0);c.restore()
  }
  c.font='10px sans-serif';c.fillStyle='#6b7075'
  for(const [word,x,y] of [['紧张',-22,-55],['兴奋',22,-55],['恼火',-55,-18],['欣喜',55,-18],
    ['失落',-55,18],['满足',55,18],['低落',-22,55],['放松',22,55]])c.fillText(tr(word),x,y)
  markers=[]
  for(const row of [...rows].sort((a,b)=>Number(a===active)-Number(b===active))){
    if(row.valence==null||row.arousal==null)continue
    const [u,v]=xy(row.valence,row.arousal)
    const x=R*u,y=R*v,highlight=row===active
    markers.push({key:row.key,x,y})
    c.strokeStyle=row.firm?'white':color(row);c.lineWidth=1.8;c.fillStyle=row.firm?color(row):'white'
    c.beginPath();c.arc(x,y,highlight?6.5:5,0,2*Math.PI);c.fill();c.stroke()
    if(highlight){
      c.lineWidth=1;c.strokeStyle=color(row)
      c.beginPath();c.arc(x,y,10,0,2*Math.PI);c.stroke()
    }
  }
}

let current
function describe(s){
  return tr(s.evidence)
}
function focus(key){
  pinned=pinned===key?null:key
  if(current)drawChart(...current)
}
function makeLane(row){
  const button=document.createElement('button')
  button.className='lane'
  const text=document.createElement('span')
  text.append(document.createElement('i'),document.createTextNode(label(row.label)))
  const track=document.createElement('span')
  track.className='track'
  button.append(text,track,document.createElement('small'))
  button.onclick=()=>focus(row.key)
  button.style.setProperty('--inkTag',color(row))
  button.dataset.key=row.key
  return button
}

export function drawChart(timeline,t,live=[]){
  if(timeline!==lastTimeline){
    lastTimeline=timeline;pinned=null
  }
  current=[timeline,t,live]
  const {rows,start}=timeline.stats(t)
  const until=start+12
  $('axisStart').textContent=time(start)
  $('axisEnd').textContent=time(until)
  const list=$('legend'), detail=$('tagDetail')
  const selected=rows.find(r=>r.key===pinned)??rows.find(r=>live.some(tag=>tag.label===r.label))??rows.at(-1)
  if(!selected)pinned=null
  wheel(rows,selected)
  if(!rows.length){
    if(!list.querySelector('.emptyLane')){
      const empty=document.createElement('div');empty.className='emptyLane'
      empty.textContent=tr('最近 12 秒没有情绪词');list.replaceChildren(empty)
    }
    detail.textContent=''
    return
  }
  list.querySelector('.emptyLane')?.remove()
  const elements=new Map([...list.children].map(el=>[el.dataset.key,el]))
  for(const row of rows){
    let el=elements.get(row.key)
    if(!el){el=makeLane(row);list.append(el)}
    elements.delete(row.key)
    el.setAttribute('aria-pressed',String(row===selected))
    el.title=label(row.label)+' · '+row.sources.map(describe).join(' / ')
    const track=el.children[1]
    const spans=[...row.local.map(s=>[...s,'hold']),...row.windows.map(s=>[...s,'interval']),
      ...row.utterances.map(s=>[...s,'utterance']),...row.points.map(x=>[x,x,'instant']),...row.mentions.map(x=>[x,x,'mention'])]
    while(track.children.length>spans.length)track.lastChild.remove()
    spans.forEach(([a,b,mode],i)=>{
      let part=track.children[i]
      if(!part){part=document.createElement('u');track.append(part)}
      part.className=mode
      const left=clamp((a-start)/12,0,.988)
      part.style.left=left*100+'%'
      part.style.width=Math.max(0,clamp((b-start)/12)-left)*100+'%'
    })
    el.lastChild.textContent=row.local.length?row.seconds.toFixed(1)+' s':row.points.length?tr('自己写的'):''
  }
  for(const el of elements.values())el.remove()
  if(rows.length!==listed){listed=rows.length;list.scrollTop=list.scrollHeight}
  detail.textContent=selected.sources.map(describe).join(' / ')
}
$('wheel').onclick=e=>{
  const b=$('wheel').getBoundingClientRect(),x=(e.clientX-b.left)/b.width*210-105,y=(e.clientY-b.top)/b.height*210-105
  const closest=markers.map(p=>({...p,d:Math.hypot(p.x-x,p.y-y)})).sort((a,b)=>a.d-b.d)[0]
  if(closest?.d<14)focus(closest.key)
}

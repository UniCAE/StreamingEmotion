import {$,time,icon} from './draw.js'
import {channels} from './synthesis.js'
import {manners} from './language.js'
import {skeleton} from './body.js'
import {t as tr,label,join} from './i18n.js'
import {showDetail} from './cards.js'
import {soundNames} from './sounds.js'

const symbol={face:'focus',body:'body',voice:'mic',language:'message'}
export function put(id,value){
  if($(id).textContent!==value)$(id).textContent=value
}
function make(type,cls,text){
  const el=document.createElement(type)
  if(cls)el.className=cls
  if(text)el.textContent=text
  return el
}
let redraw=()=>{},jumpTo=()=>{}
function reveal(channel){
  const card=$(channel+'Card')
  card.focus({preventScroll:true})
  card.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
}
export function installPanels({refresh,jump}){
  redraw=refresh;jumpTo=jump
  for(const b of document.querySelectorAll('.cardMore'))b.onclick=()=>{showDetail(b.dataset.detail);refresh()}
  const menu=$('moreMenu'),show=on=>{menu.hidden=!on;$('more').setAttribute('aria-expanded',String(on))}
  $('more').onclick=e=>{e.stopPropagation();show(menu.hidden)}
  document.addEventListener('click',()=>show(false))
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){show(false);$('more').focus()}})
  $('records').onclick=()=>{
    $('noWords').hidden=!$('wordsBox').hidden
    $('recordsPanel').showModal()
  }
  $('recordsPanel').addEventListener('click',e=>{
    if(e.target.closest('#wordInfo button,#events button'))$('recordsPanel').close()
  })
  for(const dlg of document.querySelectorAll('dialog'))dlg.addEventListener('click',e=>{
    if(e.target!==dlg||!e.clientX)return
    const r=dlg.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()
  })
}

const speakerName=turn=>turn?.origin?.speaker?tr('说话人')+' '+turn.origin.speaker:''
export function explain(turn){
  if(!turn)return ''
  const l=turn.language||{},past=turn.history?.at(-1)?.text??turn.previous
  return [l.manner&&tr('说法')+'  '+tr(manners[l.manner]),l.event&&tr('事情')+'  '+l.event,
    past&&tr('前文')+'  '+past,l.words&&tr('模型没有返回，只列出原话里的情绪词')].filter(Boolean).join('\n')
}
function chip(cue){
  const b=make('button','sourceChip',tr(channels[cue.channel]))
  b.dataset.channel=cue.channel
  icon(b,symbol[cue.channel])
  b.onclick=()=>{$('evidencePanel').open&&$('evidencePanel').close();reveal(cue.channel)}
  return b
}
export function inspect({item,turn,t}){
  const own=turn&&(!item||turn.tags.includes(item))
  const tags=item?[item]:turn.tags
  put('evidenceName',tags.map(x=>label(x.label)).join(join())||tr('没有流露明显情绪'))
  put('evidenceWhen',own?[time(turn.start)+' – '+time(turn.end),speakerName(turn)].filter(Boolean).join(' · '):time(t)+' · '+tr('当前画面和声音'))
  put('evidenceQuote',own?(turn.moment?tr(turn.text):turn.text):'')
  const rows=new Map()
  for(const tag of tags)for(const cue of tag.signals||[])if(!rows.has(cue.channel))rows.set(cue.channel,cue)
  $('evidenceList').replaceChildren(...[...rows.values()].map(cue=>{
    const row=make('div','cueRow');row.append(chip(cue),make('span','',tr(cue.text)));return row
  }))
  put('evidenceMore',own?[!tags.length&&turn.language?.point,explain(turn)].filter(Boolean).join('\n'):'')
  put('caution',own&&turn.conflict?turn.conflict.map(x=>tr(x)).join(join('；')):tags.some(x=>x.hint)?tr('线索还弱，先别当结论'):'')
  $('replayCue').dataset.at=own?turn.start:t
  $('evidencePanel').showModal()
}

// Hints from face or voice alone must hold for a moment before they replace what is shown.
let shown={key:'',at:0},pending={key:'',at:0}
let steady=null
// While a sentence is still growing its reading changes with every few words. Keep the
// last clear one on screen until the next is ready, and each for at least a second.
export function hold(current,t){
  const {tags,turn}=current,clear=tags.some(x=>!x.hint),open=!!turn&&!turn.final
  const key=tags.filter(x=>!x.hint).map(x=>x.label).join()
  const usable=steady&&t>=steady.last-.05&&t-steady.last<2.6
  if(open&&usable&&(!clear||key!==steady.key&&steady.open&&t-steady.since<1.1))return steady.current
  if(clear)steady={current,key,open,last:t,since:usable&&steady.key===key?steady.since:t}
  else if(turn?.final)steady=null
  return current
}
// The whole block takes the colour of the feeling: solid for a conclusion, a light wash
// for a guess, grey when there is nothing to report.
function paint(top,state){
  const now=$('now'),name=state&&top.label
  now.dataset.family=top?.family||'';now.dataset.state=state
  if(name&&name!==now.dataset.label){
    now.classList.remove('fresh');void now.offsetWidth;now.classList.add('fresh')
  }
  now.dataset.label=name
}
export function showOverall(current,t,idle=''){
  const {tags,turn,seen}=idle?current:hold(current,t)
  const top=tags.filter(x=>!x.hint)
  const view=(top.length?top:tags).slice(0,3),hint=!top.length&&view.length>0
  const calm=seen?.neutral>.7&&!seen.tags.length
  const key=JSON.stringify([calm,view.map(x=>[x.label,x.signals?.map(s=>s.channel)]),hint,idle,turn?.language?.waiting])
  const now=performance.now()
  if(key!==shown.key&&(hint||!view.length)&&!turn&&!idle){
    if(pending.key!==key)pending={key,at:now}
    if(now-pending.at<350)return
  }
  const box=$('fusedTags')
  if(key!==shown.key){
    shown={key,at:now};pending={key:'',at:0}
    box.replaceChildren(...view.map(item=>{
      const row=make('div','resultLine'),name=make('button','resultName',(hint?tr('可能')+' · ':'')+label(item.label).replace(/^[a-z]/,c=>c.toUpperCase()))
      name.dataset.family=item.family||''
      name.onclick=()=>inspect(row.reading)
      row.append(name,...(item.signals||[]).map(chip))
      return row
    }))
    if(!view.length)box.append(make('div','waiting',idle||(turn?.language?.waiting?tr('正在理解这句话'):turn?tr('没有流露明显情绪'):tr(calm?'看起来比较平静':'正在看和听'))))
    paint(view[0],hint?'hint':view.length?'sure':'')
  }
  view.forEach((item,i)=>{
    if(!box.children[i])return
    box.children[i].reading={item,turn,t}
    item.signals?.forEach((cue,j)=>{const b=box.children[i].children[j+1];if(b)b.title=tr(cue.text)})
  })
  const alone=!turn?.tags?.includes(view[0])&&view[0]?.signals?.[0]
  put('why',alone?tr(alone.text):turn?.moment?[tr(turn.tags[0]?.signals?.[0]?.text||''),turn.history?.length&&turn.language?.point].filter(Boolean).join(join('，')):turn?.language?.point||'')
  put('quote',turn&&!turn.moment?turn.text:'')
  $('quote').hidden=!turn||!!turn.moment
  const warn=turn?.conflict?turn.conflict.map(x=>tr(x)).join(join('；')):hint?tr('线索还弱，先别当结论'):turn?.language?.guard?tr('这是在转述，没有算成说话人自己的情绪'):''
  put('uncertainty',warn);$('uncertainty').hidden=!warn
  $('uncertainty').classList.toggle('disagree',!!turn?.conflict)
  put('subject',turn?speakerName(turn):'')
  put('phase',turn?(turn.final?tr(manners[turn.language?.manner]||''):turn.settling?'':tr('还在说')):'')
}

export function showTurns(turns,partial){
  const box=$('speech'),follow=box.scrollHeight-box.scrollTop-box.clientHeight<40
  box.querySelector('.partial')?.remove();box.querySelector('.emptyTalk')?.remove()
  while(box.querySelectorAll('.row').length<turns.length){
    const turn=turns[box.querySelectorAll('.row').length],row=make('button','row')
    const words=make('span',turn.moment?'words silent':'words',turn.moment?tr(turn.text):turn.text),tags=make('span','feelings')
    const top=turn.tags.filter(x=>!x.hint)
    for(const x of top.slice(0,2)){const el=make('i','',label(x.label));el.dataset.family=x.family||'';tags.append(el)}
    if(turn.language?.manner==='irony'||turn.conflict)tags.append(make('em','',tr(turn.conflict?'有分歧':'反话')))
    const from=make('small','',time(turn.start))
    if(turn.origin?.speaker)from.append(make('span','who',' · '+turn.origin.speaker))
    from.title=speakerName(turn)
    row.append(from,words,tags)
    row.onclick=()=>inspect({turn,t:turn.start})
    box.append(row)
  }
  box.classList.toggle('several',new Set(turns.map(x=>x.origin?.speaker).filter(Boolean)).size>1)
  if(partial){const row=make('div','partial');row.append(make('small','','…'),make('span','words',partial));box.append(row)}
  else if(!turns.length)box.append(make('p','emptyTalk',tr('说过的每句话会列在这里，并标出情绪')))
  if(follow)box.scrollTop=box.scrollHeight
}
export function clearTurns(){
  steady=null

  $('speech').replaceChildren();shown={key:'',at:0};showTurns([])}

// After a session, say what stood out. Everything here is counted from the record.
export function showRecap(turns,seconds){
  const count=new Map()
  for(const turn of turns)for(const x of turn.tags)if(!x.hint)count.set(x.label,{x,n:(count.get(x.label)?.n||0)+1})
  const top=[...count.values()].sort((a,b)=>b.n-a.n).slice(0,3)
  const box=$('fusedTags')
  box.replaceChildren(...top.map(({x,n})=>{
    const row=make('div','resultLine'),name=make('span','resultName',label(x.label))
    name.dataset.family=x.family||''
    row.append(name,make('small','',n+' '+tr('次')))
    return row
  }))
  if(!top.length)box.append(make('div','waiting',tr(turns.length?'整段都比较平静':'没有听到对话')))
  shown={key:'recap',at:0}
  paint(top[0]?.x,top.length?'sure':'')
  const said=turns.filter(x=>!x.moment).length,silent=turns.length-said
  const odd=turns.filter(x=>x.conflict||x.language?.manner==='irony').length
  put('subject',tr('本次回顾'));put('phase',time(seconds))
  put('why',[tr('共')+' '+said+' '+tr(said===1?'句':'句话'),silent&&silent+' '+tr('处没说话但有情绪'),odd&&odd+' '+tr('处话里有话，值得回看')].filter(Boolean).join(join()))
  $('quote').hidden=$('uncertainty').hidden=true
}

export function showSignals({turn,visual,noise,audio:live},{latest,status,face,expressionReady}){
  const a=turn?.audio??live,tone=a?.tone
  const seen=visual?.map(x=>label(x.label))||[]
  const expression=face?.expression?.stable&&face.expression.label!=='中性'?label(face.expression.label):''
  put('faceInfo',!face?tr('没看到脸'):seen.join(' · ')||expression||(face.name!=='未见明显动作'?tr(face.name):tr('平静')))
  $('faceInfo').title=expressionReady?tr('动作测量和表情模型'):tr('动作测量')
  put('voiceInfo',noise?tr(soundNames[noise.kind]):!status.waveform?tr('模型未就绪'):!a?.voiced?tr('没有说话'):
    [tone?.stable&&tone.name!=='中性'?tr('偏'+tone.name):tr('平稳'),...(a.cues||[]).slice(0,1).map(x=>tr(x))].join(' · '))
  const now=turn&&!turn.moment?turn:null,l=now?.language
  put('languageTags',!l?tr('没有说话'):l.waiting?tr('正在理解'):l.manner?tr(manners[l.manner]):l.tags.map(x=>x.label).join(join())||tr('没有情绪词'))
  put('fineText',explain(turn||latest)||tr('还没有对话'))
  put('engine',((turn||latest)?.semantic?.by||tr(status.semantic?'本机语义模型':'语义模型未安装，只识别情绪词'))+((turn||latest)?.semantic?.ms?' · '+(turn||latest).semantic.ms+' ms':''))
  put('pitchShift',a?.shift!=null?(a.shift>0?'+':'')+a.shift+' '+tr('半音'):'—')
  put('speechRate',a?.rate?a.rate.toFixed(1)+' '+tr('字/秒'):'—')
  put('pauses',a?.voiced?a.pauses+' '+tr('次'):'—')
  put('gain',a?.gain!=null?(a.gain>0?'+':'')+a.gain+' dB':'—')
}
function miniCanvas(id){
  const canvas=$(id),w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return {}
  const d=Math.min(2,devicePixelRatio)
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
  }
  const c=canvas.getContext('2d')
  c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h)
  return {c,w,h}
}
const degrees=n=>Number.isFinite(n)?Math.abs(n).toFixed(1)+'°':'—'
export function showBody(sample,hands,history,t,mirror,failed,{gesture,moves=[],face,aspect=1}={}){
  const valid=sample?.usable
  const samples=history.filter(x=>x.t>t-5&&x.t<=t+.05)
  const cues=[...new Set([...(gesture?.parts||[]),...(sample?.cues||[]),...hands.map(h=>h.name)])].filter(x=>x!=='手部动作')
  put('bodyInfo',failed?tr('模型未就绪'):sample?.status==='多人入镜'?tr('多人入镜'):cues.slice(0,2).map(x=>tr(x)).join(' · ')||(valid?tr('没有明显动作'):tr('没看到上身')))
  put('shoulder',degrees(sample?.tilt))
  put('lean',degrees(sample?.lean))
  put('wrists',valid?sample.wrists+' / 2':'—')
  const shoulderOnly=valid&&!samples.some(x=>Number.isFinite(x.speed)&&x.t>t-1)
  const metric=shoulderOnly?'tiltChange':'speed'
  put('movementLabel',tr(shoulderOnly?'肩线角度变化':'手臂移动速度'))
  put('armSpeed',Number.isFinite(sample?.[metric])?sample[metric].toFixed(1)+' '+tr(shoulderOnly?'°/秒':'肩宽/秒'):'—')
  const shownHands=hands.filter(x=>x.joints)
  $('poseEmpty').hidden=!!valid||!!shownHands.length&&!!face
  put('poseEmpty',tr(sample?.status==='多人入镜'?'多人入镜':'请露出双肩'))
  const {c,w,h}=miniCanvas('posePlot')
  if(c&&(valid||shownHands.length&&face)){
    // Without shoulders in view the head and hands are still worth drawing.
    sample=valid?sample:{usable:true,aspect,span:face.w*aspect*1.6,points:{0:face.center}}
    const all=[...Object.values(sample.points),...shownHands.flatMap(x=>x.joints)]
    const xs=all.map(p=>p.x),ys=all.map(p=>p.y)
    const dx=Math.max(...xs)-Math.min(...xs),dy=Math.max(...ys)-Math.min(...ys)
    const scale=Math.min((w-24)/dx/sample.aspect,(h-27)/Math.max(.07,dy),h*1.65/sample.span)
    const cx=(Math.max(...xs)+Math.min(...xs))/2
    skeleton(c,sample,{x:w/2-(mirror?1-cx:cx)*scale*sample.aspect,
      y:h/2-(Math.max(...ys)+Math.min(...ys))/2*scale,w:scale*sample.aspect,h:scale},mirror,true,shownHands)
  }
  const {c:plot,w:width,h:height}=miniCanvas('activity')
  if(!plot)return
  plot.strokeStyle='#d5d8d6';plot.setLineDash([2,4]);plot.beginPath()
  plot.moveTo(0,height*.5);plot.lineTo(width,height*.5);plot.stroke()
  plot.setLineDash([]);plot.lineWidth=2;plot.strokeStyle='#22272b';plot.beginPath()
  // A shake, nod or wag is drawn as the swing itself.
  if(gesture){
    const wag=gesture.parts.includes('摆手指'),key=gesture.parts.includes('摇头')?'yaw':wag?'finger':gesture.parts.includes('点头')?'pitch':null
    const line=(k,color)=>{
      const rows=moves.filter(x=>x[k]!=null&&x.t<=t+.05)
      if(rows.length<3)return
      const vs=rows.map(x=>x[k]),lo=Math.min(...vs),hi=Math.max(...vs)
      plot.strokeStyle=color;plot.beginPath()
      rows.forEach((q,i)=>{
        const x=(q.t-t+5)*width/5,y=4+(q[k]-lo)/(hi-lo||1)*(height-8)
        i&&q.t-rows[i-1].t<.6?plot.lineTo(x,y):plot.moveTo(x,y)
      })
      plot.stroke()
    }
    if(wag&&key!=='finger')line('finger','#a5aba8')
    if(key)return line(key,'#22272b')
  }
  let last=-5
  for(const q of samples){
    if(!Number.isFinite(q[metric])){last=-5;continue}
    const x=(q.t-t+5)*width/5,y=height-4-Math.min(1,q[metric]/(shoulderOnly?60:3))*(height-8)
    if(q.t-last>.35)plot.moveTo(x,y)
    else plot.lineTo(x,y)
    last=q.t
  }
  plot.stroke()
}

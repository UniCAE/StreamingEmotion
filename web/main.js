import {$,time,icon,drawLabel,renderFace,setup} from './lib/draw.js'
import {drawChart} from './lib/wheel.js'
import {Session,LocalTake,selectRegion,followRegion} from './lib/session.js'
import {anchors,silences,mouthOnly} from './lib/alignment.js'
import {installLab} from './lib/lab.js'
import {t as tr,localize,dual} from './lib/i18n.js'
import {settings,remember,analysisLanguage,installSettings} from './lib/settings.js'
import {Catalog} from './lib/catalog.js'
import {stance} from './lib/gesture.js'
import {FaceReader} from './lib/face.js'
import {Dialogue} from './lib/fusion.js'
import {prosody} from './lib/prosody.js'
import {BodyTrack,bodyRecord} from './lib/body.js'
import {mergeCurrent,liveSignals} from './lib/synthesis.js'
import {put,showBody,showSignals,showOverall,showTurns,clearTurns,showRecap,inspect,installPanels} from './lib/dashboard.js'
import {tag,Timeline} from './lib/affect.js'
import {calibrationTexture} from './lib/texture.js'
import {AudioInput} from './lib/audio.js'
import {installRecording} from './lib/recording.js'
import {drawCards,showDetail} from './lib/cards.js'
import {installDemos} from './lib/demos.js'
import {installProvider,refining} from './lib/provider.js'

localize()
setup(()=>{
  drawLabel(frame,box,type==='camera',face?.id)
  renderFace(face)
})
const video=$('video'),stage=$('stage')
const status=await fetch('/api/status').then(r=>r.json())
const vision=new Worker('/vision-worker.js')
const handsWorker=new Worker('/hands-worker.js')
let handsReady=false,handBusy=false,handTime=-Infinity,handsFrame=null
handsWorker.onmessage=({data})=>{
  handBusy=false
  if(data.type==='ready'){handsReady=true;return}
  if(data.type==='failure')return handError()
  if(data.epoch===epoch && data.t>=track.cut && (handsReady&&$('hands').checked))handsFrame=data
}
function handError(){
  handsReady=false
  $('hands').disabled=true
  notice('手部模型不可用，人脸追踪继续。')
}
handsWorker.onerror=handError
async function findHands(t){
  if(handBusy||!handsReady||!(handsReady&&$('hands').checked)||t-handTime<.095)return
  handBusy=true;handTime=t
  const id=epoch
  try {
    const r=region,s=Math.min(1,640/Math.max(r.w,r.h))
    const image=await createImageBitmap(video,r.x,r.y,r.w,r.h,{
      resizeWidth:Math.round(r.w*s),resizeHeight:Math.round(r.h*s),resizeQuality:'low'})
    if(id!==epoch){image.close();handBusy=false;return}
    handsWorker.postMessage({image,t,epoch:id},[image])
  } catch {handBusy=false}
}
const poseWorker=new Worker('/pose-worker.js')
let body=new BodyTrack(),poseReady=false,poseFailed=false,poseBusy=false,poseTime=-Infinity
let lastMotion='',lastMotionAt=-9
poseWorker.onerror=()=>{poseReady=false;poseFailed=true;poseBusy=false}
poseWorker.onmessage=({data})=>{
  if(data.type==='failure')return poseWorker.onerror()
  if(data.type==='ready'){
    poseReady=true
    if(video.readyState>=2)findPose(now())
    return
  }
  poseBusy=false
  if(data.epoch!==epoch||data.t<track.cut||video.seeking||type==='camera'&&!stream)return
  const hands=(handsReady&&$('hands').checked)&&handsFrame&&Math.abs(data.t-handsFrame.t)<.23?handsFrame.hands:[]
  const pose=body.push(data.poses,data.aspect,data.t,face,frame?.faces.length??0,hands)
  if(frame)frame.body=body.at(now(),face,frame.faces.length)
  if(!video.paused){
    log.posture.push({...bodyRecord(pose),segment:epoch,shot:frame?.shot})
    const key=pose.cues.join('、')
    if(key&&key!==lastMotion&&data.t-lastMotionAt>.55){
      markEvent(data.t,key,null,undefined,undefined,'身体')
      lastMotion=key;lastMotionAt=data.t
    }
    if(!key)lastMotion=''
  }else if(frame){
    drawLabel(frame,box,type==='camera',face?.id)
    render(now(),true)
  }
}
async function findPose(t){
  if(!poseReady||poseBusy||!region||t-poseTime<.098)return
  const r=region,token=epoch,scale=Math.min(1,512/Math.max(r.w,r.h))
  poseBusy=true;poseTime=t
  try{
    const image=await createImageBitmap(video,r.x,r.y,r.w,r.h,{
      resizeWidth:Math.round(r.w*scale),resizeHeight:Math.round(r.h*scale),resizeQuality:'low'})
    if(token!==epoch){image.close();poseBusy=false;return}
    poseWorker.postMessage({image,t,epoch:token},[image])
  }catch{poseBusy=false}
}
let type='',objectUrl,stream,box,region,muted=false
let epoch=0,session=0,selection=0,ready=false,busy=false,waiting=false
const reader=new FaceReader()
let misses=0
// The latest hand movement outlives a frame or two in which the hand is not found.
let waving=null,moves=[],told=null
let frame,face,pinned,timeline,catalog,log,timings=[],voiceText='',voiceTime=-10
let base=0,metrics=[],lastObservation=-1,activeLabels=new Map(),lastHand=-10
let lastRender=0,lastTrend=-1,noticeTimer,dragging=false,pendingPlay=false
let speechStart=null,previousText='',words=[],lastMedia=-1
let dialogue,asrState='',track,roi,selecting=false
const take=new LocalTake()
const input=new AudioInput(video,now,transcript,s=>{asrState=s;showASR()},wave)
input.onMeter=(a,pcm)=>{track?.meter(a,pcm);dialogue?.meter(a)}
input.onSound=event=>{
  log.noises=log.noises.filter(x=>x.id!==event.id).concat({...event,segment:epoch})
  dialogue.sound(event)
}
// Transcription state is only worth a line when something needs attention.
function showASR(){
  const pending=asrState==='转写完成'&&dialogue?.latest?.final&&!dialogue?.current?.final
  $('asr').dataset.state=pending?'pending':asrState==='转写完成'?'done':''
  put('asr',tr(asrState))
  $('asr').hidden=/^(?:|本地转写|转写完成|连接本地模型)$/.test(asrState)
}
function wave(data){
  if(data.error){status.waveform=false;return}
  log.waveform.push({...data,segment:epoch,shot:track.frames.findLast(x=>x.t<=data.t)?.shot})
  dialogue.wave(data)
}
function saveTurn(r){
  log.turns.push({...r,segment:epoch,committedAt:now()})
  catalog.observe(r.tags,r.start,r.end,epoch)
  timeline.turn(r)
  showTurns(log.turns)
  if(type==='camera'&&!stream)showRecap(log.turns,stoppedAt)
  showASR()
}
function updateTurn(r){
  if(!r.final)timeline.turn(r)
  if(type==='camera'&&!stream){
    drawChart(timeline,now())
    return
  }
  render(now(),true)
}
// A camera restarts its clock when it is opened again. The record carries on from where it stopped.
let cameraState='idle', stoppedAt=0, resumedAt=0
function now(){return type!=='camera'?video.currentTime||0:stream?resumedAt+(video.currentTime||0):stoppedAt}
function notice(text) {
  clearTimeout(noticeTimer)
  $('notice').textContent=tr(text)
  $('notice').hidden=false
  noticeTimer=setTimeout(()=>$('notice').hidden=true,5200)
}
function button(id,name,hint){
  const el=$(id)
  icon(el,name)
  dual(el,'title',hint);dual(el,'aria-label',hint)
}
function percentile(list,p) {
  return [...list].sort((a,b)=>a-b)[Math.floor((list.length-1)*p)]??0
}
function frameStats(){
  const ms=timings.map(x=>x.dt)
  const seconds=timings.length>1?timings.at(-1).t-timings[0].t:0
  return {frames:ms.length,seconds:+seconds.toFixed(3),
    fps:seconds>0?+((ms.length-1)/seconds).toFixed(2):null,
    p50Ms:+percentile(ms,.5).toFixed(2),p95Ms:+percentile(ms,.95).toFixed(2)}
}
let calibration=null, calibratedId=null, calibrateLabel='校准'
function resetCalibration(){
  calibration=calibratedId=null
  $('calibrate').disabled=false
  dual($('calibrate'),'',calibrateLabel='校准')
}
$('calibrate').onclick=()=>{
  if(calibratedId!=null){
    vision.postMessage({type:'neutral',id:calibratedId,values:null})
    resetCalibration()
    return
  }
  if(!face || !stream)return notice('请先打开摄像头，让脸完整出现在画面中。')
  calibration={id:face.id,t:now(),list:[],textures:[]}
  $('calibrate').disabled=true
  dual($('calibrate'),'','请放松面部…')
}
function calibrate(data){
  if(calibratedId!=null && face && face.id!==calibratedId){
    vision.postMessage({type:'neutral',id:calibratedId,values:null})
    resetCalibration()
  }
  if(!calibration)return
  const {id,t,list,textures}=calibration
  if(face?.id===id){
    list.push({...face.values,roll:face.roll})
    if(face.texture && textures.at(-1)?.at!==face.texture.at)textures.push(face.texture)
  }
  if(data.t-t<1.5)return
  resetCalibration()
  if(list.length<10 || face?.id!==id)return notice('面部不够稳定，请保持正面后重试。')
  const values=Object.fromEntries(Object.keys(list[0]).map(k=>[k,percentile(list.map(x=>x[k]),.5)]))
  const texture=calibrationTexture(textures)
  vision.postMessage({type:'neutral',id,values,texture})
  calibratedId=id
  dual($('calibrate'),'','取消校准')
  notice(Object.keys(texture).length?'已校准面部动作与局部纹理。':'已校准面部动作，纹理样本不足。')
}
function reset(clear=false){
  resetCalibration()
  if($('markDialog').open)$('markDialog').close()
  if(log && !clear)log.segments.at(-1).processing=frameStats()
  timings=[]
  dialogue?.close(!clear)
  epoch++
  base=now()
  vision.postMessage({type:'reset'})
  handsWorker.postMessage({type:'reset'})
  handTime=-Infinity;handsFrame=null
  reader.reset()
  body=new BodyTrack();poseTime=-Infinity;lastMotion='';lastMotionAt=-9
  input.reset()
  timeline=new Timeline()
  dialogue=new Dialogue({body,enabled:status.semantic||refining(),local:status.semantic,lang:analysisLanguage,solo:()=>type==='camera',history:()=>input.meter.history,save:saveTurn,render:updateTurn})
  asrState='';showASR()
  metrics=[];activeLabels.clear();lastHand=-10
  voiceText=previousText='';words=[]
  voiceTime=-10;speechStart=null;lastObservation=lastTrend=lastMedia=-1
  $('captions').textContent=''
  showTurns(log?.turns||[])
  pinned=frame=face=undefined
  waving=told=null;moves=[]
  if(clear){
    session++
    catalog=new Catalog(type==='camera'?null:t=>{seek(t-.25);play()})
    log={schema:7,version:7,language:{ui:settings.ui,analysis:analysisLanguage()},shots:[],lips:[],tokens:[],sound:[],noises:[],edits:[],turns:[],waveform:[],posture:[],marks:[],source:type,generated:new Date().toISOString(),segments:[],speech:[],events:[],samples:[]}
    $('events').replaceChildren()
    put('count','')
    clearTurns()
  }
  track=new Session(log,epoch,dialogue,body,now)
  log.segments.push({segment:epoch,from:base})
  if(!status.speech){asrState='转写模型未安装';showASR()}
  $('fps').textContent='— FPS';$('ms').textContent='— ms'
  render(base,true)
  drawLabel(null)
}
function fit(){
  const vw=video.videoWidth,vh=video.videoHeight
  if(!vw||!vh)return
  region=roi?{...roi}:{x:0,y:0,w:vw,h:vh}
  const width=stage.clientWidth,height=stage.clientHeight
  const scale=Math.min(width/region.w,height/region.h)
  const w=region.w*scale,h=region.h*scale
  box={x:(width-w)/2,y:(height-h)/2,w,h}
  Object.assign($('viewport').style,{left:box.x+'px',top:box.y+'px',width:w+'px',height:h+'px'})
  Object.assign(video.style,{left:-(type==='camera'?vw-region.w-region.x:region.x)*scale+'px',top:-region.y*scale+'px',
    width:vw*scale+'px',height:vh*scale+'px',transform:type==='camera'?'scaleX(-1)':''})
  drawLabel(frame,box,type==='camera',face?.id)
  drawChart(timeline,now())
}
function cleanup() {
  take.clear();cancelFocus()
  video.pause()
  if(stream)for(const track of stream.getTracks())track.stop()
  stream=null
  input.stop()
  video.srcObject=null
  video.removeAttribute('src')
  video.load()
  if(objectUrl) URL.revokeObjectURL(objectUrl)
  objectUrl=null;region=box=null
}
const working=()=>!$('workspace').hidden
function home(on){
  document.body.classList.toggle('home',on)
  $('welcome').hidden=!on;$('workspace').hidden=on
}
function select(mode,name){
  cleanup()
  $('notice').hidden=true
  demos.note(null)
  type=mode
  const camera=type==='camera'
  home(false)
  dual($('filename'),'',name)
  $('filename').title=name
  for(const id of ['play','seek','duration','volume','position','bigPlay'])$(id).hidden=camera
  stoppedAt=resumedAt=0
  cameraState='idle'
  $('standby').hidden=true
  muted=false
  input.setMuted(false)
  video.muted=camera
  button('volume','volume','静音')
  pendingPlay=false
  reset(true)
}
function goHome(){
  if(type==='camera'&&stream)stopCamera()
  selection++
  cleanup();type='';session++
  home(true)
  health()
}
async function demoSource(demo){
  if(type==='camera'&&stream)stopCamera()
  selection++
  select('file',demo.title)
  demos.note(demo)
  video.src='/demos/'+demo.id+'.mp4'
  await play()
}
async function fileSource(file) {
  if(!file)return
  if(!/^video\//.test(file.type)&&!/\.(?:mp4|m4v|mov|mkv|webm)$/i.test(file.name))return notice('请选择视频文件。')
  if(type==='camera'&&stream)stopCamera()
  selection++
  select('file',file.name)
  objectUrl=URL.createObjectURL(file)
  video.src=objectUrl
  await play()
}
function cameraUI(state,hint){
  cameraState=state
  const active=state==='running',pending=state==='pending',done=state==='stopped'
  $('standby').hidden=active
  $('start').hidden=pending
  $('cc').hidden=$('full').hidden=$('focusArea').hidden=!active
  dual($('start'),'',done?'继续分析':'打开摄像头')
  $('restart').hidden=!done
  dual($('cameraTitle'),'',pending?'请允许使用摄像头':done?'已停止，摄像头已关闭':'摄像头没有打开')
  dual($('cameraHint'),'',hint||(pending?'浏览器会弹出权限提示':''))
  $('replayTake').hidden=!done||!$('saveTake').checked
  dual($('filename'),'',active&&!stream.getAudioTracks().length?'摄像头（无声音）':'摄像头')
  $('annotate').disabled=!active
  if(!active){
    $('captions').textContent=''
    if(done)showRecap(log.turns,stoppedAt)
    else showOverall({tags:[]},0,tr(pending?'等待授权':'还没有开始'))
  }
  health()
}
async function openCamera(){
  if(type==='camera'&&(stream||cameraState==='pending'))return
  selection++
  if(type!=='camera'){
    select('camera','摄像头')
    cameraUI('idle')
  }
  await startCamera(true)
}
async function startCamera(fresh=false){
  if(type!=='camera' || stream || cameraState==='pending')return
  const token=++selection
  const previous=cameraState
  cameraUI('pending')
  let live
  try {
    live=await navigator.mediaDevices.getUserMedia({
      video:{width:{ideal:1280},height:{ideal:720},frameRate:{ideal:60}},
      audio:$('withMic').checked?{echoCancellation:true,autoGainControl:false}:false
    })
    if(token!==selection || type!=='camera'){
      live.getTracks().forEach(t=>t.stop())
      return
    }
    stream=live
    take.clear()
    if(fresh)stoppedAt=0
    resumedAt=take.from=stoppedAt
    video.srcObject=live
    reset(!resumedAt)
    stream.getVideoTracks()[0].onended=()=>{if(stream===live)stopCamera()}
    cameraUI('running')
    await play()
    if($('saveTake').checked&&stream===live)try{take.start(live)}catch{notice('当前浏览器无法暂存画面，实时分析继续。')}
  } catch(e){
    live?.getTracks().forEach(t=>t.stop())
    if(token!==selection)return
    stream=null
    video.srcObject=null
    cameraUI(previous,e.name==='NotAllowedError'?'没有获得权限。点地址栏左侧的图标，允许摄像头和麦克风后重试。':
      e.name==='NotFoundError'?'没有找到摄像头或麦克风。没有麦克风时，可在设置里关掉它。':'打开失败，请检查是否被其他应用占用。')
  }
}
function stopCamera(){
  if(type!=='camera')return
  selection++
  if(!stream){
    if(log?.turns.length||stoppedAt)cameraUI('stopped')
    else goHome()
    return
  }
  stoppedAt=now()
  take.stop();cancelFocus()
  input.finish()
  session++
  video.pause()
  stream.getTracks().forEach(track=>track.stop())
  stream=null
  video.srcObject=null
  video.load()
  frame=face=box=region=handsFrame=null
  poseTime=-Infinity
  waiting=false
  resetCalibration()
  vision.postMessage({type:'reset'})
  handsWorker.postMessage({type:'reset'})
  drawLabel(null)
  if($('markDialog').open)$('markDialog').close()
  cameraUI('stopped')
}
async function play(){
  const token=session
  if(type==='camera'&&!stream)return
  if(video.ended){video.currentTime=0}
  try {
    await input.init()
  } catch(e) {
    notice('此浏览器未能启动本地音频处理，建议使用最新版 Chrome。')
  }
  if(token!==session || (type==='camera'&&!stream))return
  try {
    if(!input.tap && input.media && !video.seeking) input.attach(stream,status.speech)
    await video.play()
  } catch(e) {
    if(token===session && type==='camera'){
      stopCamera()
      notice('摄像头画面未启动，设备已释放。')
    } else if(token===session && e.name!=='AbortError') notice('无法播放，请使用浏览器支持的 H.264 / AAC MP4。')
  }
}
function toggle() {
  if(type==='camera')return
  if(video.paused)play()
  else video.pause()
}
function seek(t) {
  if(type==='camera'||!Number.isFinite(video.duration))return
  video.currentTime=Math.max(0,Math.min(video.duration-.01,t))
}
function logRow(parent,at,value,badge='',cls=''){
  const el=$(parent)
  el.querySelector('p')?.remove()
  const row=document.createElement('div')
  row.className='row '+cls
  const tt=document.createElement('time')
  tt.textContent=time(at)
  if(type==='camera')row.append(tt)
  else {
    const jump=document.createElement('button')
    jump.append(tt)
    jump.onclick=()=>{seek(at-.35);play()}
    row.append(jump)
  }
  const text=document.createElement('span')
  text.textContent=tr(value);row.append(text)
  if(badge) {
    const b=document.createElement('small')
    b.textContent=badge;row.append(b)
  }
  if(parent==='events')el.prepend(row)
  else {
    const follow=el.scrollHeight-el.scrollTop-el.clientHeight<28
    el.append(row)
    if(follow)el.scrollTop=el.scrollHeight
  }
  if(el.children.length>90)(parent==='events'?el.lastChild:el.firstChild).remove()
}
function transcript(msg){
  $('speech').querySelector('.partial')?.remove()
  const t=msg.t
  log.segments.at(-1).firstPartialAt??=now()
  if(speechStart==null)speechStart=Math.max(base,Math.min(msg.tokens?.[0]?.start??t,t-.55))
  if(msg.tokens?.length)speechStart=Math.max(base,Math.min(speechStart,msg.tokens[0].start))
  voiceText=msg.text;voiceTime=t
  let prefix=0
  while(prefix<previousText.length && previousText[prefix]===msg.text[prefix])prefix++
  // Revising a suffix must not move the entire partial transcript to the current time.
  let trim=previousText.length-prefix
  while(trim>0 && words.length){
    const end=words.at(-1)
    if(end.text.length<=trim){trim-=end.text.length;words.pop()}
    else {end.text=end.text.slice(0,-trim);trim=0}
  }
  if(msg.text.length>prefix) words.push({text:msg.text.slice(prefix),t})
  words=words.filter(x=>t-x.t<14)
  previousText=msg.final?'':msg.text
  showTurns(log.turns,msg.final?'':msg.text)
  const aligned=track.read(msg,words,speechStart)
  dialogue.read(msg.text,speechStart,t,msg.final,aligned.length?aligned:words)
  if(msg.final) {
    log.speech.push({segment:epoch,start:speechStart,end:t,text:msg.text,asrAt:now(),firstPartialAt:log.segments.at(-1).firstPartialAt})
    words=[]
    voiceTime=t-1.1
    speechStart=null
  }
  if(!video.paused) caption(t)
}
function caption(t) {
  const v=settings.captions && t-voiceTime<1.7 && !video.paused
  $('captions').textContent=v?voiceText.slice(-32):''
}
function markEvent(t,name,id,duration,peak,channel){
  const tag=channel||(id?'P'+id:'手部')
  const record={segment:epoch,shot:frame?.shot,id,t,name,tag,duration,peak,end:t+(duration||0)/1000,
    speechRelated:mouthOnly(name)&&track.speech({name,start:t,duration:duration??150})}
  log.events.push(record)
  logRow('events',t,tag+' · '+name,duration?duration+' ms':'')
  put('count',String(log.events.length))
  return record
}
function events(result){
  for(const item of result.events)markEvent(item.start,item.name,item.id,item.duration,item.peak).peakAt=item.peakAt
  const seen=new Set()
  for(const f of result.faces) {
    const names=new Set([f.name,...f.actions.map(a=>a.name),...(f.gesture?[f.gesture.name]:[]),...(f.id===face?.id?result.fine:[])])
    names.delete('未见明显动作')
    for(const r of f.texture?.regions??[]){
      if(r.change==='增强'||r.change==='减弱')names.add(r.name+'暗纹'+r.change)
    }
    for(const name of names){
      const key=f.id+' / '+name
      seen.add(key)
      const prev=activeLabels.get(key)
      if(!prev) activeLabels.set(key,{t:result.t,logged:false})
      else if(!prev.logged && result.t-prev.t>=.13){
        prev.logged=true
        prev.record=markEvent(prev.t,name,f.id)
      }
      if(prev?.record)prev.record.end=result.t
    }
  }
  for(const key of activeLabels.keys())if(!seen.has(key))activeLabels.delete(key)
  if(result.hands.length && result.t-lastHand>.9) {
    markEvent(result.t,result.hands[0].name,null)
    lastHand=result.t
  }
}
async function detect(t,force=false){
  if((type==='camera'&&!stream)||!ready||!region||video.readyState<2||video.seeking||dragging)return
  if(busy){if(force)waiting=true;return}
  if(!force && t===lastMedia)return
  lastMedia=t
  busy=true
  const begin=performance.now(),id=epoch
  const r=region
  const scale=Math.min(1,960/Math.max(r.w,r.h))
  try {
    const image=await createImageBitmap(video,r.x,r.y,r.w,r.h,{
      resizeWidth:Math.round(r.w*scale),resizeHeight:Math.round(r.h*scale),resizeQuality:'low'})
    if(id!==epoch){image.close();return release()}
    vision.postMessage({image,t,epoch:id,begin},[image])
    findHands(t)
    findPose(t)
    misses=0
  } catch(e) {
    release()
    console.info('frame',e.message)
    // A single dropped frame is normal when a stream starts or stops.
    if(id===epoch&&++misses===12)notice('读取视频帧失败，试试 Chrome 或 H.264 文件。')
  }
}
function release(){
  busy=false
  if(waiting){waiting=false;detect(now(),true)}
}
function onFrame(_at,metadata){
  if(!video.paused && !video.seeking)detect(type==='camera'?now():metadata.mediaTime)
  video.requestVideoFrameCallback(onFrame)
}
let broken=false
function health(){
  const [text,ok]=broken?['视觉模型异常',false]:!ready?['加载模型',false]:!type?['就绪',true]:
    cameraState==='pending'?['等待授权',false]:type==='camera'&&!stream?['已结束',true]:
    video.ended?['已结束',true]:video.paused?['已暂停',true]:['分析中',true]
  const live=ready&&text==='分析中',still=ready&&/^已/.test(text)
  $('run').dataset.state=broken||still?'off':live?'on':'wait'
  put('runLabel',tr(live?'正在分析':text==='已暂停'||type==='camera'&&still?'已停止':text))
  dual($('run'),'title',live?'点一下停止':still?'点一下继续':text==='等待授权'?'取消':text)
  put('health',tr(text))
  $('health').classList.toggle('ok',ok)
  $('health').classList.toggle('busy',text==='分析中')
}
function failed(){
  ready=false;broken=true;health()
  notice('本地视觉模型未启动，请检查模型文件并用 Chrome 重试。')
}
vision.onerror=failed
vision.onmessage=({data})=>{
  if(data.type==='ready'){
    ready=true
    health()
    detect(now(),true)
    return
  }
  release()
  if(data.type==='failure'){console.warn(data.message);return failed()}
  if((type==='camera'&&!stream) || data.epoch!==epoch || video.seeking || (timings.length && data.t<timings.at(-1).t))return
  const at=performance.now()
  if(data.cut){
    reader.reset()
    resetCalibration();activeLabels.clear();pinned=null;handsFrame=null
    lastMotion='';lastMotionAt=lastHand=-10;track.cut=data.t
    body.previous=null;body.history=[];dialogue.current=null
    handsWorker.postMessage({type:'reset'})
  }
  frame=data
  frame.hands=(handsReady&&$('hands').checked) && handsFrame && Math.abs(data.t-handsFrame.t)<.25?handsFrame.hands:[]
  const focused=frame.faces.find(f=>f.id===pinned)
  face=focused || frame.faces[0]
  const hand=frame.faces.length===1?frame.hands.find(h=>h.gesture):null
  if(data.cut)waving=null,moves=[]
  if(hand)waving={...hand.gesture,t:data.t}
  else if(waving&&data.t-waving.t>.6)waving=null
  if(face)moves=[...moves.filter(x=>x.t>data.t-5&&x.t<data.t),{t:data.t,yaw:face.yaw,pitch:face.pitch,finger:frame.hands.find(h=>h.finger!=null)?.finger??null}]
  frame.body=body.at(data.t,face,frame.faces.length)
  if(region){
    track.view(data,face,region)
    for(const e of data.events)if(track.speech(e))e.speechRelated=true
  }
  if(type==='camera')calibrate(data)
  if(!focused)pinned=null
  drawLabel(frame,box,type==='camera',face?.id)
  const dt=performance.now()-data.begin
  metrics.push({at,dt})
  if(metrics.length>90)metrics.shift()
  const t=data.t
  if(!video.paused||reader.out?.id!==face?.id)reader.update(face,t)
  const reading=currentAffect(t)
  dialogue.face(face,t,frame.faces.length,data.events,reading.visual)
  if(!video.paused){
    timings.push({dt,t})
    events(data)
    const held=reading.seen?.held
    if(held){held.told=true;if(!speechStart&&!reading.turn)dialogue.commit('face',held.t,t,'（没说话）')}
    noteGesture(reading.gesture,reading.talking,t)
    timeline.add(t,{...reading,tags:reading.local})
    catalog.observe(reading.local,t,t,epoch,face?.id)
    if(t-lastObservation>=.1){
      lastObservation=t
      const v=input.latest
      log.samples.push({segment:epoch,t,shot:frame.shot,region:{...region},detail:face?.detail,fine:frame.fine,
        anchor:anchors(face,region,video.videoWidth,video.videoHeight),hands:frame.hands.map(h=>({point:h.point,name:h.name,speed:h.speed})),
        id:face?.id,faces:frame.faces.length,action:face?.name,
        emotions:reading.local,overall:reading.tags,body:bodyRecord(frame.body,frame.hands),turnId:reading.turn?.id,expression:face?.expression,tension:face?.tension,db:v?.db,hz:v?.hz,
        actions:face?.actions.map(a=>a.name),texture:face?.texture,
        people:frame.faces.map(f=>({id:f.id,actions:f.actions.map(a=>a.name),head:f.name})),
        rollDegrees:face?+face.roll.toFixed(1):null,
        values:face&&Object.fromEntries(Object.entries(face.values).map(([k,x])=>[k,+x.toFixed(3)])),
        ms:+dt.toFixed(2)})
    }
  }
  if(roi&&face&&!video.paused&&frame.faces.length===1){
    followRegion(video,roi,face)
    if(roi.x!==region.x||roi.y!==region.y)fit()
  }
  if(video.paused || at-lastRender>75)render(t,video.paused)
}
// One line per gesture, written a second in, so a finger that joins the head is part of it.
function noteGesture(move,talking,t){
  if(told&&!told.done&&(!move||t-told.at>1)){
    told.done=true
    if(!talking)dialogue.commit('gesture',told.start,Math.max(told.last,told.start+.6),'（'+told.text+'）',null,[],told)
  }
  if(!move)told=null
  else if(move.tag?.firm&&!talking){
    if(!told)told={...move,at:t}
    told.last=t
    if(!told.done&&move.parts.length>=told.parts.length)Object.assign(told,{parts:move.parts,text:move.text,tag:move.tag})
  }
}
function currentAffect(t){
  const voice=input.latest
  const seen=reader.out&&reader.out.id===face?.id&&Math.abs(t-reader.out.t)<.4?reader.out:null
  const actions=seen?.tags||[]
  const last=dialogue.current
  const differentFace=(last?.face?.id!=null&&face&&last.face.id!==face.id)||
    (last?.origin?.shots?.length&&frame&&!last.origin.shots.includes(frame.shot))
  const turn=last && !differentFace && t-last.end<=(['face','gesture'].includes(last.moment)?0:4.5) && t>=last.end-.35?last:null
  const posture=body.at(t,face)
  const fresh=voice&&t-voice.t<.6 && t>=voice.t-.1
  const noise=dialogue.sounds.at(t)
  const audio=fresh||noise?{...prosody(input.meter.history,dialogue.waves,Math.max(base,t-2.8),t),sounds:noise?[noise]:[]}:null
  // While someone is talking the head moves along with the words, so it says nothing by itself.
  // A shake that starts once the words are over is an answer to them.
  const gesture=stance(face?.gesture,waving,frame?.faces.length===1),talking=speechStart!=null||!!turn&&!turn.moment&&!(gesture?.start>turn.end-.3)
  const local=liveSignals(actions,posture,!turn?audio:turn.moment||!noise||noise.peak<turn.end-.4?null:{sounds:[noise]},dialogue.turns.at(-1)?.result,talking?null:gesture)
  const tags=mergeCurrent(turn,local)
  return {tags,local,gesture,talking,visual:actions,seen,noise,turn,audio,posture,valid:!!face||!!voice?.voiced||!!turn||!!posture?.usable}
}
function render(t,force=false) {
  const at=lastRender=performance.now()
  const a=input.latest
  const voice=a && t-a.t<.6?a:null
  const current=currentAffect(t)
  if(type&&(type!=='camera'||stream)){
    const idle=video.ended&&!dialogue.current?'':video.paused&&!current.tags.length&&!current.turn?tr(type==='camera'?'正在看和听':t?'已暂停':'点播放开始'):''
    if(video.ended&&(!dialogue.latest||dialogue.current?.final))showRecap(log.turns,video.duration)
    else showOverall(current,t,idle)
    showSignals(current,{latest:dialogue.current,status,face,expressionReady:frame?.expressionReady})
    showBody(current.posture,frame?.hands||[],body.history,t,type==='camera',poseFailed,{gesture:current.gesture,moves,face,aspect:region?region.w/region.h:1})
  }
  drawCards({current,t,face,reader:current.seen,mirror:type==='camera',history:input.meter.history,noises:dialogue.sounds.events})
  if($('detailPanel').open){
    const fine=face?.detail
    renderFace(face)
    put('fineFace',!fine?.valid?'':[fine.gaze,'5 秒眨眼 '+fine.blinks+' 次',fine.closedMs?'闭眼 '+fine.closedMs+' ms':'',...fine.notes].filter(Boolean).map(x=>tr(x)).join(' · '))
    put('fineBody',frame?.fine?.map(x=>tr(x)).join(' · ')||'')
    put('db',voice?voice.db+' dBFS':'—')
    put('pitch',voice?.hz?voice.hz+' Hz':'—')
  }
  const dt=metrics.map(x=>x.dt)
  const recent=metrics.filter(x=>at-x.at<=1000)
  $('fps').textContent=(!video.paused&&recent.length>=4?Math.round(1000*(recent.length-1)/(at-recent[0].at)):'—')+' FPS'
  $('ms').textContent=(dt.length?Math.round(percentile(dt,.5)):'—')+' ms'
  $('ms').title='P50 '+percentile(dt,.5).toFixed(1)+' ms · P95 '+percentile(dt,.95).toFixed(1)+' ms'
  if(force||t-lastTrend>.12){lastTrend=t;drawChart(timeline,t,current.tags)}
}
function tick(){
  if(!video.paused || video.seeking){
    const t=now()
    $('position').textContent=time(t)
    if(!dragging && Number.isFinite(video.duration))$('seek').value=1000*t/video.duration
    if(!video.requestVideoFrameCallback && t!==lastMedia)detect(t)
    if(!ready&&t-lastObservation>.1 && !video.paused){
      const reading=currentAffect(t)
      timeline.add(t,{...reading,tags:reading.local})
      catalog.observe(reading.local,t,t,epoch)
      lastObservation=t;render(t)
    }
    caption(t)
  }
  requestAnimationFrame(tick)
}
video.onloadeddata=()=>{
  if(type==='camera'&&!stream)return
  fit()
  $('duration').textContent=time(video.duration)
  $('position').textContent=time(now())
  $('seek').value=0
  detect(now(),true)
}
video.onplaying=()=>{
  if(type==='camera'&&!stream)return
  if(!input.tap && input.media) input.attach(stream,status.speech)
  input.resume()
  $('bigPlay').hidden=true
  button('play','pause','暂停')
  health()
}
video.onwaiting=()=>input.pause()
video.onpause=()=>{
  if(type==='camera'&&!stream)return
  if(!video.ended) input.pause()
  $('captions').textContent=''
  $('bigPlay').hidden=type==='camera'
  button('play','play','播放')
  health()
  if(timeline)render(now(),true)
}
video.onended=()=>{
  if(type==='camera'&&!stream)return
  input.finish()
  $('captions').textContent=''
  $('seek').value=1000
  $('position').textContent=time(video.duration)
  health()
}
video.onseeking=()=>input.pause()
video.onseeked=()=>{
  if(type==='camera'&&!stream)return
  reset()
  fit()
  $('position').textContent=time(now())
  $('seek').value=1000*now()/video.duration
  detect(now(),true)
  if(!video.paused && input.media) {
    input.attach(stream,status.speech);input.resume()
  }
  if(pendingPlay){pendingPlay=false;play()}
}
video.onerror=()=>{if(video.currentSrc)notice('浏览器无法解码该文件，请尝试 H.264 / AAC 的 MP4。')}
$('file').onclick=()=>$('picker').click()
$('picker').onchange=e=>{fileSource(e.target.files[0]);e.target.value=''}
$('camera').onclick=openCamera
$('start').onclick=()=>startCamera()
$('restart').onclick=()=>startCamera(true)
$('run').onclick=()=>{
  if(type!=='camera')return toggle()
  if(stream||cameraState==='pending')stopCamera()
  else startCamera()
}
$('brand').onclick=$('change').onclick=goHome
$('replayTake').onclick=()=>review(0)
$('bigPlay').onclick=$('play').onclick=toggle
$('overlay').onclick=e=>{
  if(frame && box) {
    const rect=$('overlay').getBoundingClientRect()
    const px=(e.clientX-rect.left-box.x)/box.w,py=(e.clientY-rect.top-box.y)/box.h
    if(selecting){
      if(px<0||px>1||py<0||py>1)return notice('请点画面里的脸。')
      const point={x:type==='camera'?1-px:px,y:py}
      const picked=frame.faces.find(f=>Math.abs(f.center.x-point.x)<f.w*.65&&Math.abs(f.center.y-point.y)<f.h*.65)
      roi=selectRegion(video,region,picked?.center??point,picked?.w??.18)
      selecting=false;focusLabel('恢复全景');$('overlay').style.cursor=''
      reset();fit();detect(now(),true)
      if(!video.paused){input.attach(stream,status.speech);input.resume()}
      return
    }
    const f=frame.faces.find(f=>Math.abs(f.center.x-(type==='camera'?1-px:px))<f.w*.62 &&
                               Math.abs(f.center.y-py)<f.h*.68)
    if(f && frame.faces.length>1) {
      pinned=f.id;face=f;drawLabel(frame,box,type==='camera',pinned)
      render(now(),true);return
    }
  }
  toggle()
}
$('seek').oninput=()=>{
  if(!dragging){dragging=true;pendingPlay=!video.paused;video.pause()}
  $('position').textContent=time(video.duration*$('seek').value/1000)
}
$('seek').onchange=()=>{
  dragging=false;seek(video.duration*$('seek').value/1000)
}
$('volume').onclick=()=>{muted=!muted;input.setMuted(muted);button('volume',muted?'mute':'volume',muted?'取消静音':'静音')}
$('cc').setAttribute('aria-pressed',String(settings.captions))
$('cc').onclick=()=>{
  remember('captions',!settings.captions)
  $('cc').setAttribute('aria-pressed',String(settings.captions))
  caption(now())
}
$('full').onclick=async()=>{
  try { if(document.fullscreenElement)await document.exitFullscreen();else await stage.requestFullscreen() }
  catch {notice('当前浏览器无法进入全屏。')}
}
const focusLabel=text=>{dual($('focusArea').querySelector('span'),'',text);stage.classList.toggle('selecting',selecting)}
function cancelFocus(){
  roi=null;selecting=false;focusLabel('跟随一人');$('overlay').style.cursor=''
}
$('focusArea').onclick=()=>{
  if(roi){
    cancelFocus();reset();fit();detect(now(),true)
    if(!video.paused){input.attach(stream,status.speech);input.resume()}
    return
  }
  if(!frame||!box)return notice('请先打开视频或摄像头。')
  if(selecting)return cancelFocus()
  selecting=true;focusLabel('取消');$('overlay').style.cursor='crosshair'
  notice('点一下要跟随的脸。')
}
$('guide').onclick=()=>$('help').showModal()
let markTime=0
$('annotate').onclick=()=>{
  markTime=now()
  $('markAt').textContent=time(markTime)
  $('markForm').reset()
  $('markDialog').showModal()
  $('markWord').focus()
}
$('closeMark').onclick=()=>$('markDialog').close()
$('markForm').onsubmit=e=>{
  e.preventDefault()
  const names=[...new Set($('markWord').value.split(/[，、,；;]/).map(x=>x.trim()).filter(Boolean))]
  if(!names.length)return
  const tags=names.map(name=>tag(name,'自标','自己写的'))
  log.marks.push({t:markTime,segment:epoch,tags})
  timeline.mark(markTime,markTime,tags)
  catalog.observe(tags,markTime,markTime,epoch)
  $('markDialog').close()
  drawChart(timeline,now())
  notice('已记下，可在情绪轮和导出记录里查看。')
}
function snapshot(){
  const dt=metrics.map(x=>x.dt)
  log.segments.at(-1).processing=frameStats()
  return {...log,pauses:silences(log.sound),duration:type==='camera'?now():video.duration,filename:$('filename').textContent,
    vocabulary:[...catalog.records.values()],partial:previousText,processingMsLast90:{p50:percentile(dt,.5),p95:percentile(dt,.95)},
    recent:timeline.stats(now()),notes:'hint 为单一路线索，不是结论。signals 按表情 face、动作 body、语气 voice、语义 language 分列，辅助线索不能单独确定情绪。posture 仅存测量值。各标签可共存。local 是本地持续区间，points 为自标时间，mentions 为转写定稿时补入的词，utterances 为语句范围。turns 为定稿，moment 表示没有说话时记下的声音或表情，noises 为叹气、笑、抽泣等声音事件，waveform 仅含本机声学分数和时间。词义坐标非概率。'}
}
$('export').onclick=()=>{
  const data=snapshot()
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
  const a=document.createElement('a');a.download='observation-'+Date.now()+'.json';a.href=url;a.click()
  setTimeout(()=>URL.revokeObjectURL(url),500)
}
window.addEventListener('keydown',e=>{
  if(type&&e.code==='Space'&&!document.querySelector('dialog[open]')&&!['INPUT','BUTTON','TEXTAREA'].includes(e.target.tagName)){
    e.preventDefault();toggle()
  }
})
window.addEventListener('dragover',e=>{e.preventDefault();stage.classList.add('drag')})
window.addEventListener('dragleave',e=>{if(!e.relatedTarget)stage.classList.remove('drag')})
window.addEventListener('drop',e=>{e.preventDefault();stage.classList.remove('drag');fileSource(e.dataTransfer.files[0])})
window.addEventListener('pagehide',()=>{if(type==='camera')stopCamera();else input.stop()})
async function review(at=now()){
  if(type==='camera'&&stream)return notice('请先停止分析再回放。')
  video.pause()
  const sessionLog=log
  const module=await import('./lib/review.js')
  await take.saved
  if(sessionLog===log)module.openReview(snapshot(),type==='camera'?take.url:video.currentSrc,at,type==='camera'?take.from||0:0)
}
$('review').onclick=()=>review()
$('replayCue').onclick=()=>{$('evidencePanel').close();review(+$('replayCue').dataset.at)}
const refresh=()=>{if(type&&timeline&&(type!=='camera'||stream))render(now(),true);else if(timeline&&type){drawChart(timeline,now());if(cameraState==='stopped')showRecap(log.turns,stoppedAt)}}
installLab()
const demos=installDemos(demoSource)
installPanels({refresh,jump:seek})
function preferences(id){
  if(id==='ui'){localize();demos.paint();renderFace(face);clearTurns();if(type)showTurns(log.turns);if(cameraState!=='running'&&type==='camera')cameraUI(cameraState)}
  if(id==='perf')document.body.classList.toggle('showPerf',$('perf').checked)
  if(['labels','skeleton','skinOverlay'].includes(id))drawLabel(frame,box,type==='camera',face?.id)
  if(id==='hands')detect(now(),true)
  health();models();refresh()
  models.vendor?.repaint()
}
function models(){
  put('modelState',[['转写',status.speech],['语义',status.semantic],['语气',status.waveform]].map(([k,on])=>tr(k)+' '+tr(on?'就绪':'未安装')).join(' · '))
}
installSettings(preferences)
installProvider().then(x=>{models.vendor=x})
preferences('perf')
installRecording({input,notice,view:()=>({box,region,mirror:type==='camera'})})
new ResizeObserver(()=>{if(timeline&&working())fit()}).observe(stage)
health()
video.requestVideoFrameCallback?.(onFrame)
tick()

// Classic worker so MediaPipe can use importScripts for the local WASM loader.
let shots, detector, Tracker, measureFace, tracker
let skin, lastStamp=0
let classifier,prepare,votes,lastId=null,available=false,working=false,generation=0,lastModel=-1
function startExpression(){
  try{
    classifier=new Worker('/expression-worker.js',{type:'module'})
    classifier.onmessage=({data})=>{
      working=false
      if(data.error){available=false;return}
      if(data.ready){available=true;return}
      if(data.generation===generation)votes.add(data)
    }
    classifier.onerror=()=>{available=false}
  }catch{available=false}
}
function expression(image,faces,t){
  const eligible=faces.filter(f=>f.w*image.width>=60 && Math.abs(f.yaw)<=.42 && Math.abs(f.roll)<=36)
  if(!eligible.length)return
  const next=eligible[(eligible.findIndex(f=>f.id===lastId)+1)%eligible.length]
  for(const f of eligible) {
    f.expression=votes.at(f.id,t)
    if(f!==next || !available || working || t-lastModel<.095 || f.expression && t-f.expression.at<.095)continue
    const input=prepare(image,f)
    if(!input)continue
    working=true;lastModel=t;lastId=f.id
    classifier.postMessage({input,t,id:f.id,generation},[input.buffer])
  }
}
let cropCanvas, zoomed=false, nextSearch=0

async function init() {
  const [mp, signals]=await Promise.all([import('/vision/vision_bundle.mjs'),import('./lib/signals.js')])
  ;({Tracker,measureFace}=signals)
  skin=new (await import('./lib/texture.js')).SkinReader()
  const expr=await import('./lib/expression.js')
  votes=new expr.FaceVotes();prepare=expr.prepare;startExpression()
  shots=new (await import("./lib/detail.js")).Shots()
  tracker=new Tracker()
  const wasm=await mp.FilesetResolver.forVisionTasks('/vision/wasm')
  detector=await mp.FaceLandmarker.createFromOptions(wasm,{
    baseOptions:{modelAssetPath:'/assets/face_landmarker.task',delegate:'CPU'},
    runningMode:'VIDEO',numFaces:3,outputFaceBlendshapes:true,
    minFaceDetectionConfidence:.46,minFacePresenceConfidence:.46,minTrackingConfidence:.45,
  })
  postMessage({type:'ready'})
}

function stamp(){return lastStamp=Math.max(lastStamp+1,Math.round(performance.now()))}
function facesIn(image){
  const result=detector.detectForVideo(image,stamp())
  return result.faceLandmarks.map((p,i)=>measureFace(p,result.faceBlendshapes[i].categories,image.width/image.height))
}

// Portrait clips often embed a small horizontal interview. Try a central crop on misses.
// Map all coordinates back before matching tracks or drawing the pointers.
function locate(image,t){
  const {width:w,height:h}=image
  if(h<w*1.15)return facesIn(image)
  const full=!zoomed || t>=nextSearch
  if(full){
    const found=facesIn(image)
    if(found.length){zoomed=false;return found}
    if(!zoomed && t<nextSearch)return []
    nextSearch=t+.36
  }
  const cw=Math.round(.82*w),ch=Math.round(.68*w)
  const x=(w-cw)/2,y=h*.395-ch/2
  if(!cropCanvas || cropCanvas.width!==cw)cropCanvas=new OffscreenCanvas(cw,ch)
  cropCanvas.getContext('2d').drawImage(image,x,y,cw,ch,0,0,cw,ch)
  const found=facesIn(cropCanvas)
  zoomed=!!found.length
  for(const f of found) {
    for(const p of [f.center,...Object.values(f.points)]) {
      p.x=(x+p.x*cw)/w
      p.y=(y+p.y*ch)/h
    }
    f.w*=cw/w;f.h*=ch/h
  }
  return found
}

onmessage=({data:d})=>{
  if(d.type==='neutral'){tracker?.calibrate(d.id,d.values);skin?.calibrate(d.id,d.texture);return}
  if(d.type==='reset') {
    if(Tracker) tracker=new Tracker()
    shots?.reset();skin?.clear()
    generation++;votes?.reset();lastModel=-1
    zoomed=false;nextSearch=0
    return
  }
  const begin=performance.now()
  try {
    const raw=locate(d.image,d.t)
    const cut=shots.read(d.image,d.t,raw)
    if(cut){tracker.tracks=[];skin.clear();generation++;votes.reset();lastId=null}
    const tracked=tracker.update(raw,d.t)
    tracked.shot=shots.id;tracked.cut=cut
    for(const f of tracked.faces)if(f.w*d.image.width<85){
      f.detail={valid:false,gaze:'脸部过小',notes:[]}
      tracked.events=tracked.events.filter(e=>e.id!==f.id||!e.detail)
    }
    try {expression(d.image,tracked.faces,d.t)}catch{available=false}
    try {skin.read(d.image,tracked.faces,d.t)}
    catch(e) {for(const f of tracked.faces)f.texture={status:'纹理取样失败',regions:[]}}
    postMessage({...tracked,expressionReady:available,type:'frame',epoch:d.epoch,begin:d.begin,t:d.t,
      inference:performance.now()-begin})
  } catch(e) {
    postMessage({type:'failure',message:String(e)})
  } finally { d.image.close() }
}
init().catch(e=>postMessage({type:'failure',message:String(e)}))

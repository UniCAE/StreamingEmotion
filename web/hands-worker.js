// Keep the more expensive palm detector off the face-tracking path.
let detector, measureHand, gestures, HandGesture, previous=[], stamp=0
async function init(){
  const [mp,signals,moves]=await Promise.all([import('/vision/vision_bundle.mjs'),import('./lib/signals.js'),import('./lib/gesture.js')])
  measureHand=signals.measureHand
  HandGesture=moves.HandGesture;gestures=new HandGesture()
  const wasm=await mp.FilesetResolver.forVisionTasks('/vision/wasm')
  detector=await mp.HandLandmarker.createFromOptions(wasm,{
    baseOptions:{modelAssetPath:'/assets/hand_landmarker.task',delegate:'CPU'},
    runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.60,minHandPresenceConfidence:.60,
  })
  postMessage({type:'ready'})
}
onmessage=({data:d})=>{
  if(d.type==='reset'){previous=[];if(HandGesture)gestures=new HandGesture();return}
  try {
    stamp=Math.max(stamp+1,Math.round(performance.now()))
    const found=detector.detectForVideo(d.image,stamp).landmarks.map(measureHand)
    const hands=found.filter(h=>previous.some(prev=>
      Math.hypot(h.point.x-prev.point.x,h.point.y-prev.point.y)<.21))
    previous=found
    gestures.read(hands,d.t,d.image.width/d.image.height)
    postMessage({type:'hands',hands,t:d.t,epoch:d.epoch})
  } catch { postMessage({type:'failure'}) }
  finally { d.image.close() }
}
init().catch(()=>postMessage({type:'failure'}))

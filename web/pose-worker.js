// Run a single downscaled frame at a time, independently of face tracking.
let detector, clock=0
async function init(){
  const mp=await import('/vision/vision_bundle.mjs')
  const wasm=await mp.FilesetResolver.forVisionTasks('/vision/wasm')
  detector=await mp.PoseLandmarker.createFromOptions(wasm,{
    baseOptions:{modelAssetPath:'/assets/pose_landmarker_lite.task',delegate:'CPU'},
    runningMode:'VIDEO',numPoses:2,outputSegmentationMasks:false,
    minPoseDetectionConfidence:.46,minPosePresenceConfidence:.48,minTrackingConfidence:.5
  })
  postMessage({type:'ready'})
}
onmessage=({data:{image,t,epoch}})=>{
  try {
    clock=Math.max(clock+1,Math.round(performance.now()))
    const result=detector.detectForVideo(image,clock)
    const poses=result.landmarks.map(p=>Object.fromEntries([0,11,12,13,14,15,16,23,24].map(i=>{
      const {x,y,visibility}=p[i]
      return [i,{x,y,visibility}]
    })))
    postMessage({type:'pose',poses,t,epoch,aspect:image.width/image.height})
  } catch {postMessage({type:'failure'})}
  finally {image.close()}
}
init().catch(()=>postMessage({type:'failure'}))

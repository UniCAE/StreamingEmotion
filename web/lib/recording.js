import {capturePage} from './page-capture.js'
import {$} from './draw.js'
import {t as tr,dual} from './i18n.js'

function format(audio){
  const types=['avc1.640034','avc1.420034'].map(v=>'video/mp4;codecs='+v+(audio?',mp4a.40.2':''))
  for(const codec of ['vp9','vp8'])types.push('video/webm;codecs='+codec+(audio?',opus':''))
  return types.find(t=>MediaRecorder.isTypeSupported(t))||''
}
function displayTime(ms){
  const n=Math.floor(ms/1000)
  const pad=n=>String(n).padStart(2,'0')
  return (n>=3600?pad(Math.floor(n/3600))+':':'')+pad(Math.floor(n/60)%60)+':'+pad(n%60)
}
async function screen(){
  const stream=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:{ideal:25,max:30}},audio:false})
  return {stream,close(){stream.getTracks().forEach(t=>t.stop())}}
}

export function installRecording({input,notice,view}){
  const open=$('recordPage'),dialog=$('captureDialog'),start=$('startRecording')
  const display=$('captureDisplay'),sound=$('recordSound'),tools=$('recording')
  const pause=$('pauseRecording'),stop=$('stopRecording'),link=$('lastMovie')
  let current,lastUrl
  if(!navigator.mediaDevices?.getDisplayMedia){
    display.disabled=true
    dual($('displayHint'),'','当前浏览器不支持共享屏幕，可使用桌面 Chrome。')
  }
  open.onclick=()=>{
    if(current)return
    if(!window.MediaRecorder)return notice('当前浏览器不支持录制，请使用桌面 Chrome。')
    dialog.showModal()
  }
  function controls(s){
    const recording=!!s
    document.body.classList.toggle('capturing',recording)
    tools.hidden=!recording;open.hidden=recording
    link.hidden=recording||!lastUrl
    dual(pause,'','暂停');dual(stop,'','停止录制')
    tools.classList.remove('paused')
    pause.disabled=stop.disabled=recording
    $('recordTime').textContent='00:00'
  }
  function release(s){
    if(s!==current)return
    clearInterval(s.interval)
    if(s.audio){
      input.recordTo(null)
      s.audio.stream.getTracks().forEach(t=>t.stop())
    }
    s.capture?.close()
    if(!s.display){
      $('full').disabled=false
    }
    current=null
    controls(null)
  }
  function save(s){
    if(s!==current)return
    release(s)
    if(!s.chunks.length)return notice('没有录到有效画面，请重新开始录制。')
    const blob=new Blob(s.chunks,{type:s.chunks[0].type||s.rec.mimeType})
    const ext=blob.type.includes('mp4')?'mp4':'webm'
    const name='undersay-'+s.stamp+'.'+ext
    if(lastUrl)URL.revokeObjectURL(lastUrl)
    link.href=lastUrl=URL.createObjectURL(blob)
    link.download=name
    link.title=name+' · '+(blob.size/1048576).toFixed(1)+' MB'
    link.hidden=false
    link.click()
    notice(s.interrupted?'录制中断，已保存现有片段':'录像已下载')
  }
  function finish(s,interrupted=false){
    if(!s||current!==s||s.stopping)return
    s.stopping=true;s.interrupted=interrupted
    pause.disabled=stop.disabled=true;dual(stop,'','保存中…')
    if(!s.rec){release(s);return}
    if(s.rec.state!=='inactive')s.rec.stop()
  }
  start.onclick=async()=>{
    if(current)return
    dialog.close()
    const s=current={display:display.checked,chunks:[],
      stamp:new Date().toISOString().slice(0,19).replace(/[:T]/g,'-'),elapsed:0}
    try{
      // Call the native picker in the original click gesture. Never use it
      // in page mode, nor use its audio alongside the application's audio.
      if(s.display)s.capture=await screen()
      else $('full').disabled=true
      controls(s)
      if(sound.checked){
        await input.init()
        s.audio=input.ctx.createMediaStreamDestination()
        input.recordTo(s.audio)
      }
      const fail=()=>finish(s,true)
      if(!s.display)s.capture=await capturePage({view,fail})
      const video=s.capture.stream.getVideoTracks()[0]
      if(!video||video.readyState==='ended')throw new Error('ended')
      const out=new MediaStream([video,...(s.audio?.stream.getAudioTracks()||[])])
      const mimeType=format(!!s.audio)
      const rec=s.rec=new MediaRecorder(out,{...(mimeType?{mimeType}:{}),videoBitsPerSecond:6500000,audioBitsPerSecond:128000})
      rec.ondataavailable=e=>{if(e.data.size)s.chunks.push(e.data)}
      rec.onerror=fail
      rec.onstop=()=>save(s)
      video.onended=()=>finish(s)
      rec.start(1000)
      s.since=performance.now()
      s.interval=setInterval(()=>{
        $('recordTime').textContent=displayTime(s.elapsed+(s.since===null?0:performance.now()-s.since))
      },250)
      pause.disabled=stop.disabled=false
    }catch(e){
      release(s)
      if(e.name==='NotAllowedError'||e.name==='AbortError')return notice('已取消录制或未获屏幕共享权限。')
      console.warn('Recorder setup:',e.name,e.message)
      notice(s.display?'屏幕录制未启动，请检查系统权限和浏览器。':'整页录制未启动，请使用桌面 Chrome 或选择屏幕录制。')
    }
  }
  pause.onclick=()=>{
    const s=current
    if(!s?.rec||s.stopping)return
    const hold=s.rec.state==='recording'
    if(hold){
      s.rec.pause()
      s.elapsed+=performance.now()-s.since;s.since=null
    }else{
      s.rec.resume();s.since=performance.now()
    }
    s.capture.pause?.(hold)
    tools.classList.toggle('paused',hold)
    dual(pause,'',hold?'继续':'暂停')
  }
  stop.onclick=()=>finish(current)
  window.addEventListener('beforeunload',e=>{
    if(current){e.preventDefault();e.returnValue=true}
  })
  window.addEventListener('pagehide',()=>{
    if(current)finish(current)
    if(lastUrl)URL.revokeObjectURL(lastUrl)
  })
}

import {clamp} from './signals.js'

export function pitch(samples) {
  // Normalised autocorrelation in the voice range. Ignore weak or ambiguous peaks.
  const diff = new Float32Array(230)
  let best=0
  for(let lag=36;lag<=229;lag++) {
    let corr=0,a=0,b=0
    for(let i=0;i<samples.length-230;i+=2) {
      const u=samples[i], v=samples[i+lag]
      corr+=u*v; a+=u*u; b+=v*v
    }
    diff[lag]=corr/Math.sqrt(a*b+1)
    if(lag>37 && diff[lag-1]>diff[lag] && diff[lag-1]>diff[lag-2] &&
        diff[lag-1]>diff[best]+.045) best=lag-1
  }
  return best && diff[best]>.6?Math.round(16000/best):null
}

export class Acoustics {
  history=[]
  baseline=null
  lastVoice=-10
  analyze(block,t) {
    let power=0
    for(const x of block) power+=x*x
    const db=Math.max(-96,10*Math.log10(power/block.length/32768**2+1e-10))
    const voiced=db>-48
    const hz=voiced?pitch(block):null
    if (voiced) {
      this.baseline=this.baseline==null?db:this.baseline*.95+db*.05
      this.lastVoice=t
    }
    const loud=voiced && db>this.baseline+6
    const record={t,db:Math.round(db),hz,voiced,lastVoice:this.lastVoice,loud}
    this.history.push(record)
    while(this.history[0]?.t<t-15) this.history.shift()
    return record
  }
  summary(start) {
    const list=this.history.filter(x=>x.t>=start)
    const active=list.filter(x=>x.voiced)
    if (!active.length) return '无有效声音'
    const hz=list.filter(x=>x.hz).map(x=>x.hz)
    const trend=hz.length>=4?Math.round((hz.at(-1)+hz.at(-2)-hz[0]-hz[1])/2):null
    return '混合音轨有声占 '+Math.round(active.length/list.length*100)+'%，峰值 '+Math.max(...active.map(x=>x.db))+
      ' dBFS，较基线响亮 '+active.filter(x=>x.loud).length+' 个80毫秒块，'+
      (trend===null?'音高不明':'可测基频首尾差约 '+trend+' Hz（可能受背景音或换人影响）')
  }
  bars(n=27) {
    const tail=this.history.slice(-n)
    return Array.from({length:n},(_,i)=>clamp(((tail[i+tail.length-n]?.db??-70)+58)/42,.08,1))
  }
}

export class AudioInput {
  constructor(video, now, onSpeech, onState, onWave) {
    this.onWave=onWave
    this.video=video
    this.now=now
    this.onSpeech=onSpeech
    this.onState=onState
    this.meter=new Acoustics()
  }
  async init(){
    if(!this.ctx) {
      this.ctx=new AudioContext({latencyHint:'interactive'})
      this.ready=this.ctx.audioWorklet.addModule('/pcm-worklet.js')
      this.media=this.ctx.createMediaElementSource(this.video)
      this.volume=this.ctx.createGain()
      this.media.connect(this.volume).connect(this.ctx.destination)
    }
    await Promise.all([this.ctx.resume(),this.ready])
  }
  setMuted(muted) {
    if(this.volume) this.volume.gain.value=muted?0:1
  }
  // A single output track survives seeks, input changes and camera restarts.
  // Tap upstream of playback gain and never send the microphone to speakers.
  recordTo(destination){
    if(this.recordInput){
      this.recordInput.disconnect(this.recordDestination)
      this.recordInput=null
    }
    this.recordDestination=destination
    if(destination&&this.source){
      this.source.connect(destination)
      this.recordInput=this.source
    }
  }
  reset(){
    this.stop()
    this.meter=new Acoustics()
    this.latest=undefined
  }
  stop() {
    if(this.tap) {
      this.tap.port.onmessage=null
      this.tap.disconnect()
      this.source.disconnect(this.tap)
      this.tap=null
    }
    this.source=null
    this.recordTo(this.recordDestination)
    this.socket?.close()
    this.socket=null
    this.queue=[]
  }
  attach(stream,canTranscribe){
    this.stop()
    if(stream && !stream.getAudioTracks().length) return this.onState('未启用麦克风')
    this.source=stream?this.ctx.createMediaStreamSource(stream):this.media
    this.recordTo(this.recordDestination)
    const tap=this.tap=new AudioWorkletNode(this.ctx,'pcm-tap')
    this.source.connect(tap).connect(this.ctx.destination)
    this.offset=this.now()
    if(canTranscribe) this.connect()
    else this.onState('离线模型未就绪')
    tap.port.onmessage=({data})=>{
      if(tap!==this.tap) return
      if(data==='end') {
        this.send(new ArrayBuffer(0))
        tap.port.onmessage=null
        tap.disconnect()
        this.source.disconnect(tap)
        this.tap=null
        return
      }
      const t=this.now()
      const pcm=new Int16Array(data)
      this.latest=this.meter.analyze(pcm,t)
      this.onMeter?.(this.latest,pcm)
      this.send(data)
    }
  }
  connect() {
    const ws=this.socket=new WebSocket('ws://'+location.host+'/api/speech?wave=1')
    this.onState('连接本地模型')
    ws.onopen=()=>{
      if(ws!==this.socket) return
      this.onState('本地转写')
      this.queue.forEach(buf=>ws.send(buf))
      this.queue=[]
    }
    ws.onmessage=e=>{
      if (ws!==this.socket) return
      const msg=JSON.parse(e.data)
      const t=Math.min(this.now(),this.offset+msg.at)
      if(msg.channel==='sound')return this.onSound?.({...msg,t,start:this.offset+msg.start,peak:Math.min(t,this.offset+msg.peak),at:t})
      if(msg.channel==='voice')return this.onWave?.({...msg,t,start:this.offset+msg.start,speakerStart:this.offset+(msg.speakerStart??msg.start)})
      this.onSpeech({...msg,t,tokens:msg.tokens?.map(w=>({...w,start:Math.min(t,w.start+this.offset),end:Math.min(t,w.end+this.offset)}))})
    }
    ws.onclose=e=>{
      if(ws===this.socket) this.onState(e.code===1000?'转写完成':'转写中断，重新播放可重试')
    }
  }
  send(data){
    if(!this.socket) return
    if(this.socket.readyState===1 && this.socket.bufferedAmount<64000) this.socket.send(data)
    else if(this.socket.readyState===0 && this.queue.length<25) this.queue.push(data)
    else if(this.socket.readyState<2) {
      this.socket.close()
      this.onState('转写积压，已停止')
    }
  }
  resume(){ this.tap?.port.postMessage('on') }
  pause(){ this.tap?.port.postMessage('off') }
  finish(){ this.tap?.port.postMessage('flush') }
}

// Tap the audio without adding a second playback path. Preserve fractional phase at 44.1 kHz.
class PcmTap extends AudioWorkletProcessor {
  constructor() {
    super()
    this.enabled=false
    this.clear()
    this.port.onmessage=({data})=>{
      if(data==='flush' && this.out) this.port.postMessage(this.block.slice(0,this.out).buffer)
      this.enabled=data==='on'
      this.clear()
      if(data==='flush') this.port.postMessage('end')
    }
  }
  clear() {
    this.phase=this.sum=this.n=this.out=0
    this.block=new Int16Array(1280)
  }
  process(inputs) {
    const audio=inputs[0]
    if(!this.enabled || !audio?.length) return true
    for(let i=0;i<audio[0].length;i++){
      let x=0
      for(let ch=0;ch<audio.length;ch++) x+=audio[ch][i]
      this.sum+=x/audio.length
      this.n++
      this.phase+=16000
      if(this.phase>=sampleRate) {
        this.phase-=sampleRate
        this.block[this.out++]=Math.max(-32768,Math.min(32767,this.sum*32767/this.n))
        this.n=this.sum=0
        if(this.out===1280){
          this.port.postMessage(this.block.buffer,[this.block.buffer])
          this.block=new Int16Array(1280)
          this.out=0
        }
      }
    }
    return true
  }
}
registerProcessor('pcm-tap',PcmTap)

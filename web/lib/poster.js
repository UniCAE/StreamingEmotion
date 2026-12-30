import {lanes,inks,stamp,closest,segments} from './evidence.js'
import {manners} from './language.js'
import {t as tr,label as word} from './i18n.js'
const fit=(ctx,src,x,y,w,h,r)=>{
  if(!src?.videoWidth||src.readyState<2)return
  const {x:sx,y:sy,w:sw,h:sh}=r??{x:0,y:0,w:src.videoWidth,h:src.videoHeight}
  const k=Math.min(w/sw,h/sh)
  ctx.drawImage(src,sx,sy,sw,sh,x+(w-sw*k)/2,y+(h-sh*k)/2,sw*k,sh*k)
}
const limit=(x,min,max)=>Math.max(min,Math.min(max,x))
function frame(ctx,x,y,w,h,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,10);ctx.fill()
}
const font='"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif'
function print(ctx,str,x,y,width,color,size=16,bold=500){
  ctx.fillStyle=color;ctx.font=bold+' '+size+'px '+font
  str=String(str||'')
  if(ctx.measureText(str).width>width){
    while(str&&ctx.measureText(str+'…').width>width)str=str.slice(0,-1)
    str+='…'
  }
  ctx.fillText(str,x,y)
}
function crop(ctx,src,at,span,x,y,w,h){
  const W=src.videoWidth,H=src.videoHeight
  const width=Math.min(W,span*W),height=width*h/w
  fit(ctx,src,x,y,w,h,{x:limit(at[0]*W-width/2,0,W-width),y:limit(at[1]*H-height/2,0,H-height),w:width,h:height})
}
export function paint(canvas,src,data,t,settings,hold){
  const square=settings.style==='light',W=square?900:1280,H=square?900:720,k=square?1.2:1.5
  if(canvas.width!==W*k||canvas.height!==H*k){canvas.width=W*k;canvas.height=H*k}
  const ctx=canvas.getContext('2d',{alpha:false})
  ctx.setTransform(k,0,0,k,0,0)
  const ink=square?'#14171a':'#f4f5f4',muted=square?'#646b68':'#a5aca9',surface=square?'#eceeec':'#22272b'
  const accent=square?'#b0361f':'#ffb9a6'
  ctx.fillStyle=square?'#ffffff':'#14171a';ctx.fillRect(0,0,W,H)
  const sample=closest(data.samples,t),s=sample&&Math.abs(t-sample.t)<.19?sample:null
  const current=data.cues.filter(c=>c.start<=t+.018&&c.end>=t-.018)
  const active=hold||current.find(x=>x.conflict)||current.find(x=>x.emotion)||current.find(x=>x.brief)||current[0]
  const phrase=data.turns.find(x=>x.start<=t&&x.end>=t)
  const win=settings.window,from=Math.max(0,Math.min(t-win*.65,data.duration-win)),to=from+win
  const vx=24,vy=65,vw=square?526:778,vh=square?355:390,sx=vx+vw+20,sw=W-sx-24
  print(ctx,tr('观微'),vx,40,240,ink,23,650)
  print(ctx,(hold?tr('定格')+' · ':'')+stamp(t),150,40,W-510,accent,18,600)
  frame(ctx,vx,vy,vw,vh,'#0c0e10')
  const r=settings.original?null:s?.region
  fit(ctx,src,vx,vy,vw,vh,r)
  if(!src?.videoWidth)print(ctx,tr('没有画面'),vx+30,vy+60,vw-60,'#a5aca9',20)
  const a=s?.anchor
  if(a&&src?.videoWidth&&settings.show.face){
    const box=r||{x:0,y:0,w:src.videoWidth,h:src.videoHeight}
    const sc=Math.min(vw/box.w,vh/box.h)
    for(const key of ['eye','mouth']){
      const x=vx+(vw-box.w*sc)/2+(a[key][0]*src.videoWidth-box.x)*sc
      const y=vy+(vh-box.h*sc)/2+(a[key][1]*src.videoHeight-box.y)*sc
      const w=a.span*src.videoWidth*sc*(key==='eye'?.85:.62)
      ctx.save();ctx.beginPath();ctx.rect(vx,vy,vw,vh);ctx.clip()
      ctx.strokeStyle=hold?'#ffd176':'#ffffffcc';ctx.lineWidth=hold?2.2:1.15
      ctx.strokeRect(x-w/2,y-w*.185,w,w*.37);ctx.restore()
    }
  }
  if(settings.show.language&&phrase){
    ctx.fillStyle='#14171adc';ctx.fillRect(vx,vy+vh-45,vw,45)
    const pos=Math.floor((t-phrase.start)/Math.max(.2,phrase.end-phrase.start)*phrase.text.length)
    print(ctx,phrase.text.slice(Math.max(0,pos-Math.floor(vw/36))),vx+15,vy+vh-15,vw-30,'white',20,600)
  }
  const half=(sw-12)/2
  for(let i=0;i<2;i++){
    const x=sx+(half+12)*i,hh=half*.45
    frame(ctx,x,vy,half,hh,surface)
    if(a&&src?.videoWidth&&settings.show.face)crop(ctx,src,i?a.mouth:a.eye,a.span*(i?.68:.96),x,vy,half,hh)
    else print(ctx,'—',x+half/2-8,vy+hh/2+5,60,muted)
    print(ctx,tr(i?'嘴部':'眼部'),x,vy+hh+22,half,muted,14)
  }
  const yy=vy+half*.45+60
  print(ctx,active?word(active.text):'—',sx,yy,sw,ink,25,650)
  print(ctx,active?.turn?.language?.point||active?.turn?.nuance?.mode||(active?.self?tr('自己写的'):''),sx,yy+28,sw,accent,15)
  let cursor=yy+67
  for(const [lane,title] of Object.entries(lanes)){
    if(!settings.show[lane])continue
    const clue=current.filter(q=>q.lane===lane).map(c=>word(c.text))
    if(lane==='face'&&s?.detail?.valid)clue.push(tr(s.detail.gaze))
    if(lane==='voice'&&s?.hz)clue.push(s.hz+' Hz')
    print(ctx,tr(title),sx,cursor,64,muted,15)
    print(ctx,[...new Set(clue)].join(' · ')||'—',sx+70,cursor,sw-71,ink,16)
    cursor+=30
  }
  const y0=vy+vh+25
  const left=92,width=W-left-25
  const x=v=>left+limit((v-from)/win,0,1)*width
  const specH=square?115:42,lineH=square?48:26
  frame(ctx,24,y0,W-48,H-y0-20,surface)
  print(ctx,tr('频谱'),36,y0+24,50,muted,14)
  if(settings.show.voice)for(const b of data.sound){
    if(b.t<from||b.t>to)continue
    const h=specH/14
    b.bands?.forEach((v,i)=>{
      ctx.fillStyle=(square?'rgba(60,70,66,':'rgba(196,206,201,')+v/105+')'
      ctx.fillRect(x(b.t-.08),y0+10+(13-i)*h,Math.max(1,x(b.t)-x(b.t-.08)),h+.5)
    })
    if(b.hz){ctx.fillStyle='#f58a50';ctx.fillRect(x(b.t)-1.5,y0+10+specH*(1-limit(b.hz/440,0,1)),4,3)}
  }
  const laneY=y0+specH+22
  Object.keys(lanes).forEach((lane,i)=>{
    const y=laneY+i*lineH
    print(ctx,tr(lanes[lane]),36,y+17,54,muted,14)
    if(!settings.show[lane])return
    ctx.fillStyle=square?'#dde0dd':'#343a3f';ctx.fillRect(left,y+3,width,14)
    for(const c of data.cues){
      if(c.lane!==lane||c.start>to||c.end<from)continue
      ctx.globalAlpha=c.emotion?.93:.56
      ctx.fillStyle=inks[lane];ctx.fillRect(x(c.start),y+2,Math.max(2,x(c.end)-x(c.start)),16)
      ctx.globalAlpha=1
      if(c.peak>=from&&c.peak<=to){ctx.fillStyle=ink;ctx.fillRect(x(c.peak),y+1,1.3,18)}
    }
  })
  ctx.fillStyle=accent
  ctx.fillRect(x(t)-1,y0+6,2,laneY+lineH*4-y0-6)
  print(ctx,stamp(from),left,H-34,92,muted,14)
  print(ctx,stamp(to),W-107,H-34,98,muted,14)
}
export function save(blob,name){
  const url=URL.createObjectURL(blob),a=document.createElement('a')
  a.download=name;a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
export async function exportClip(url,view,settings,at,canvas,signal,progress){
  const plan=segments(view,settings.range,at,settings.freeze),shift=view.shift||0
  const player=document.createElement('video')
  player.playsInline=true;player.src=url
  const audio=new AudioContext(),dest=audio.createMediaStreamDestination()
  audio.createMediaElementSource(player).connect(dest)
  let rec,stream
  const check=()=>{if(signal.aborted)throw Error('已取消成片')}
  async function ready(){
    for(let i=0;i<300;i++){
      check()
      if(player.error)throw Error('原片无法解码')
      if(player.readyState>=2&&!player.seeking)return
      await sleep(30)
    }
    throw Error('原片读取超时，请重新关联')
  }
  try{
    await audio.resume();await ready()
    paint(canvas,player,view,plan[0].start,settings)
    stream=canvas.captureStream(25)
    stream.addTrack(dest.stream.getAudioTracks()[0])
    const mimeType=['video/mp4;codecs=avc1.420034,mp4a.40.2','video/webm;codecs=vp9,opus','video/webm'].find(x=>MediaRecorder.isTypeSupported(x))
    rec=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:6600000})
    const parts=[]
    let failure=false
    const done=new Promise(resolve=>{
      rec.onstop=resolve
      rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
      rec.onerror=()=>{failure=true;resolve()}
    })
    for(const [i,p] of plan.entries()){
      player.currentTime=p.start-shift;await ready()
      paint(canvas,player,view,p.start,settings)
      if(!i)rec.start(1000);else rec.resume()
      await player.play()
      let last=-1,stalled=0
      while(!player.ended&&player.currentTime+shift<p.end){
        check()
        if(failure||stalled>260)throw Error('编码或解码中断，请重试')
        const t=player.currentTime+shift
        stalled=last===t?stalled+1:0;last=t
        const hold=p.holds[0]?.peak<=t?p.holds.shift():null
        if(hold)player.pause()
        paint(canvas,player,view,t,settings,hold)
        progress((i+1)+' / '+plan.length+'　'+stamp(t)+(hold?' · 定格':''))
        if(hold){
          for(let j=0;j<30;j++){check();paint(canvas,player,view,t,settings,hold);await sleep(40)}
          if(!player.ended)await player.play()
        }
        await sleep(24)
      }
      player.pause();rec.pause()
    }
    rec.stop();await done;check()
    if(failure||!parts.length)throw Error('视频编码失败，请使用新版 Chrome')
    const mp4=rec.mimeType.includes('mp4')
    save(new Blob(parts,{type:rec.mimeType}),'undersay-'+Date.now()+(mp4?'.mp4':'.webm'))
  }finally{
    if(rec&&rec.state!=='inactive')rec.stop()
    player.pause();player.removeAttribute('src');player.load()
    stream?.getTracks().forEach(x=>x.stop())
    await audio.close()
  }
}

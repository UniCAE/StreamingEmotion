// Workbench capture uses only same-origin UI. Paint the DOM at a lower rate
// than the video. No DOM reads on the per-video-frame path.
const byId=id=>document.getElementById(id)
const even=x=>Math.round(x/2)*2
const serializer=new XMLSerializer()
function rect(el){
  const r=el.getBoundingClientRect()
  return {x:r.left+scrollX,y:r.top+scrollY,w:r.width,h:r.height}
}
function rules(){
  // Preserve media queries evaluated against the actual viewport, even though
  // the recorded sheet is taller than the browser. Container queries stay live.
  return [...document.styleSheets[0].cssRules].map(r=>r instanceof CSSMediaRule?
    (matchMedia(r.conditionText).matches?[...r.cssRules].map(x=>x.cssText).join(''):''):r.cssText).join('\n')
}
function freezeScroll(src,dst){
  if(!src?.scrollTop||!dst?.firstElementChild)return
  dst.style.overflow='hidden'
  for(const el of dst.children)el.style.transform='translateY(-'+src.scrollTop+'px)'
}
function snapshot(logo,styles){
  const w=document.documentElement.clientWidth
  const h=Math.ceil(rect(document.querySelector('main')).y+document.querySelector('main').offsetHeight)
  const stage=rect(byId('stage')),panel=rect(document.querySelector('.mainpanel'))
  const tree=document.createElement('body')
  tree.className=document.body.className
  for(const el of document.querySelectorAll('body>header,body>main,body>dialog[open]')){
    if(el.id!=='captureDialog')tree.append(el.cloneNode(true))
  }
  for(const img of tree.querySelectorAll('img'))img.src=logo
  tree.querySelector('#viewport').remove()
  tree.querySelector('#overlay').remove()
  tree.querySelector('#moreMenu')?.remove()
  for(const el of tree.querySelectorAll('canvas')){
    const source=byId(el.id)
    if(!source?.width||!source.clientWidth)continue
    el.style.backgroundImage='url("'+source.toDataURL()+'")'
    el.style.backgroundSize='100% 100%'
    el.style.width=source.clientWidth+'px'
    el.style.height=source.clientHeight+'px'
  }
  for(const el of tree.querySelectorAll('input')){
    const src=byId(el.id)
    if(!src||el.type==='file')continue
    if(el.type==='checkbox')el.toggleAttribute('checked',src.checked)
    else el.setAttribute('value',src.value)
  }
  for(const id of ['speech','fusedTags','legend','tagDetail','motionTags','analysis','events','wordInfo']){
    freezeScroll(byId(id),tree.querySelector('#'+id))
  }
  const modal=tree.querySelector('dialog')
  if(modal){
    const shade=document.createElement('div')
    shade.style.cssText='position:absolute;inset:0;background:#10254766'
    modal.before(shade)
    modal.style.cssText='position:absolute;top:50%;transform:translateY(-50%);margin:0 auto;max-height:85%;overflow:hidden'
    freezeScroll(byId(modal.id),modal)
  }
  const style=document.createElement('style')
  style.textContent=styles+'\nbody,.stage,.mainpanel{background:transparent!important}body>header{position:static!important}*{animation:none!important;transition:none!important;backdrop-filter:none!important}.mainpanel{box-shadow:none}.stage{height:'+stage.h+'px!important;flex:none!important}'
  tree.prepend(style)
  const xml='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><foreignObject width="100%" height="100%">'+serializer.serializeToString(tree)+'</foreignObject></svg>'
  const img=new Image()
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml)
  return img.decode().then(()=>({w,h,stage,panel,img}))
}
function rounded(c,r,radius){
  c.beginPath();c.roundRect(r.x,r.y,r.w,r.h,radius);c.fill()
}
export async function capturePage({view,fail}){
  const mark=await fetch('/assets/mark.svg').then(r=>r.text())
  const logo='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(mark)
  let styles=rules(),layer=await snapshot(logo,styles)
  const canvas=document.createElement('canvas')
  const scale=Math.min(1920/layer.w,2200/layer.h,1.55)
  canvas.width=even(layer.w*scale)
  canvas.height=even(layer.h*scale)
  const c=canvas.getContext('2d',{alpha:false})
  const video=byId('video'),overlay=byId('overlay')
  let closed=false,timer=0,next=0,raf,paused=false
  function draw(){
    const {w,h,stage,panel,img}=layer
    const factor=Math.min(canvas.width/w,canvas.height/h)
    const {box,region,mirror}=view()
    c.resetTransform()
    c.fillStyle='#eceeec';c.fillRect(0,0,canvas.width,canvas.height)
    c.translate((canvas.width-w*factor)/2,(canvas.height-h*factor)/2)
    c.scale(factor,factor)
    c.fillStyle='#14171a';rounded(c,panel,18)
    c.save()
    c.fillStyle='#14171a';rounded(c,stage,18);c.clip()
    c.translate(stage.x,stage.y)
    if(box&&region&&video.readyState>=2&&video.videoWidth){
      c.save()
      if(mirror){c.translate(stage.w,0);c.scale(-1,1)}
      c.drawImage(video,region.x,region.y,region.w,region.h,box.x,box.y,box.w,box.h)
      c.restore()
      c.drawImage(overlay,0,0,stage.w,stage.h)
    }
    c.restore()
    c.drawImage(img,0,0)
  }
  draw()
  // Fail early on browsers that block drawing even fully inlined SVG.
  c.getImageData(0,0,1,1)
  const stream=canvas.captureStream(25)
  const resize=()=>{styles=rules()}
  window.addEventListener('resize',resize)
  async function refresh(){
    if(closed)return
    try{if(!paused)layer=await snapshot(logo,styles)}
    catch(e){if(!closed)fail(e);return}
    if(!closed)timer=setTimeout(refresh,125)
  }
  function paint(t){
    if(closed)return
    try{
      if(!paused&&t>=next){draw();next=Math.max(next+40,t+15)}
      raf=requestAnimationFrame(paint)
    }catch(e){fail(e)}
  }
  timer=setTimeout(refresh,100)
  raf=requestAnimationFrame(paint)
  return {stream,pause(v){paused=v},close(){
    closed=true;clearTimeout(timer);cancelAnimationFrame(raf)
    window.removeEventListener('resize',resize)
    stream.getTracks().forEach(t=>t.stop())
  }}
}

// Local appearance features are deliberately independent of blendshape coefficients.
// Each patch is located by landmarks, scaled to face width and rotated with the eye line.
export const sites = [
  ['forehead','额头',.38,.115], ['glabella','眉间',.106,.12],
  ['templeR','右眼尾',.114,.116], ['templeL','左眼尾',.114,.116],
  ['lowerR','右眼下',.155,.067], ['lowerL','左眼下',.155,.067],
  ['bridge','鼻梁',.13,.097],
  ['cheekR','右脸颊',.16,.14], ['cheekL','左脸颊',.16,.14],
  ['foldR','右鼻唇沟',.107,.16], ['foldL','左鼻唇沟',.107,.16],
  ['chin','下巴',.2,.092],
]
const bounded=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
const rounded=x=>Math.round(x*100)/100
const median=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)]

export function texturePoints(p) {
  const mix=(a,b,t=.5)=>({x:a.x*(1-t)+b.x*t,y:a.y*(1-t)+b.y*t})
  return {
    forehead:mix(p[10],p[9],.51), glabella:mix(p[9],p[168],.52),
    templeR:mix(p[33],p[127],.37),templeL:mix(p[263],p[356],.37),
    lowerR:mix(p[145],p[50],.44),lowerL:mix(p[374],p[280],.44),
    bridge:mix(p[168],p[6],.78),
    cheekR:mix(p[50],p[205]),cheekL:mix(p[280],p[425]),
    foldR:mix(mix(p[98],p[61]),p[205],.34),foldL:mix(mix(p[327],p[291]),p[425],.34),
    chin:mix(p[17],p[152],.46),
  }
}

// Contrast of dark lines relative to their two flanks, along four directions.
// Reject isolated impulses with an adjacent-pixel continuity check. Uniform exposure
// changes approximately cancel. The response is a contrast index, not a wrinkle count.
export function lineContrast(gray,w,h){
  let sum=0,clipped=0
  for(const x of gray){sum+=x;if(x<8||x>249)clipped++}
  const mean=sum/gray.length
  if(mean<24||mean>235||clipped/gray.length>.15)return null
  let energy=0,n=0
  const steps=[[w,1],[1,w],[w+1,w-1],[w-1,w+1]]
  for(let y=3;y<h-3;y++)for(let x=3;x<w-3;x++){
    const i=y*w+x
    let strongest=0
    for(const [step,along] of steps){
      const center=(gray[i-along]+2*gray[i]+gray[i+along])*.25
      const side1=(gray[i-step]+gray[i-2*step])*.5
      const side2=(gray[i+step]+gray[i+2*step])*.5
      const contrast=Math.min(side1,side2)-center
      if(contrast>strongest)strongest=contrast
    }
    energy+=Math.min(35,Math.max(0,100*strongest/mean-1.6))
    n++
  }
  return n?{index:rounded(energy/n),light:rounded(mean)}:null
}

export class TextureBaseline {
  history=[]
  ref=null
  smooth=0
  count=0
  update(measurement,t){
    if(!measurement)return {status:'曝光异常'}
    const {index,light}=measurement
    if(!this.ref){
      this.history.push(measurement)
      if(this.history.length<8)return {status:'建立基线',index,light}
      const center=median(this.history.map(x=>x.index))
      this.ref={index:center,light:median(this.history.map(x=>x.light)),
        noise:median(this.history.map(x=>Math.abs(x.index-center)))}
      this.history=[]
    }
    const ref=this.ref
    if(Math.abs(light-ref.light)>Math.max(22,.24*ref.light)){
      this.count=0
      return {status:'光照变化',index,light}
    }
    const delta=index-ref.index
    this.smooth=(!this.last || t-this.last>.45)?delta:.58*delta+.42*this.smooth
    this.last=t
    const threshold=Math.max(.35,ref.noise*3.5,ref.index*.35)
    const sign=Math.abs(this.smooth)>threshold?Math.sign(this.smooth):0
    this.count=sign===this.sign?this.count+1:1
    this.sign=sign
    const change=sign && this.count>=2 ? (sign>0?'增强':'减弱'):'稳定'
    return {status:'有效',index,light,baseline:rounded(ref.index),delta:rounded(this.smooth),change}
  }
}

function samplePatch(bytes,w,h,x,y,dx,dy,cos,sin) {
  const pw=bounded(Math.round(dx),10,48),ph=bounded(Math.round(dy),10,34)
  const out=new Float32Array(pw*ph)
  for(let j=0;j<ph;j++)for(let i=0;i<pw;i++){
    const u=((i+.5)/pw-.5)*dx,v=((j+.5)/ph-.5)*dy
    const px=x+u*cos-v*sin,py=y+u*sin+v*cos
    if(px<0||py<0||px>=w-1||py>=h-1)return null
    const ix=Math.floor(px),iy=Math.floor(py),fx=px-ix,fy=py-iy
    const k=(iy*w+ix)*4
    let color=0
    for(let channel=0;channel<3;channel++){
      const a=k+channel,b=a+4*w
      const row=(1-fx)*bytes[a]+fx*bytes[a+4]
      const next=(1-fx)*bytes[b]+fx*bytes[b+4]
      color+=[.299,.587,.114][channel]*((1-fy)*row+fy*next)
    }
    out[j*pw+i]=color
  }
  return lineContrast(out,pw,ph)
}

export class SkinReader {
  states=new Map()
  clear(){this.states.clear()}
  calibrate(id,values) {
    const state=this.states.get(id)
    if(!state)return
    state.sites={}
    for(const [key,ref] of Object.entries(values||{})){
      const baseline=new TextureBaseline()
      baseline.ref=ref
      state.sites[key]=baseline
    }
    state.result=null
  }
  read(image,faces,t){
    for(const [id,state] of this.states)if(t-state.last>.6)this.states.delete(id)
    let drawn=false
    for(const f of faces){
      let state=this.states.get(f.id)
      if(!state){
        state={last:-1,sites:{}}
        this.states.set(f.id,state)
      }
      const fw=f.w*image.width
      if(fw<150 || Math.abs(f.yaw)>.22 || Math.abs(f.roll)>31){
        f.texture={status:fw<150?'脸部过小':'请正对镜头',pixels:Math.round(fw),regions:[]}
        state.result=null
        state.last=t
        continue
      }
      if(state.result && t-state.last<.09){f.texture=state.result;continue}
      if(!drawn){
        if(!this.canvas || this.canvas.width!==image.width || this.canvas.height!==image.height){
          this.canvas=new OffscreenCanvas(image.width,image.height)
          this.ctx=this.canvas.getContext('2d',{willReadFrequently:true})
        }
        this.ctx.drawImage(image,0,0)
        drawn=true
      }
      const x=Math.max(0,Math.floor(f.center.x*image.width-fw*.77))
      const y=Math.max(0,Math.floor(f.center.y*image.height-f.h*image.height*.83))
      const w=Math.min(image.width-x,Math.ceil(fw*1.54))
      const h=Math.min(image.height-y,Math.ceil(f.h*image.height*1.7))
      if(w<=0||h<=0)continue
      const pixels=this.ctx.getImageData(x,y,w,h)
      const angle=f.roll*Math.PI/180
      const regions=[]
      for(const [key,name,rw,rh] of sites){
        const p=f.points[key]
        const m=samplePatch(pixels.data,w,h,p.x*image.width-x,p.y*image.height-y,
          rw*fw,rh*fw,Math.cos(angle),Math.sin(angle))
        const baseline=state.sites[key]??=new TextureBaseline()
        const v=baseline.update(m,t)
        regions.push({key,name,...v})
      }
      state.last=t
      const valid=regions.filter(x=>x.status==='有效')
      const status=valid.length?'有效':regions.some(x=>x.status==='建立基线')?'建立基线':'检查光照'
      state.result=f.texture={status,at:t,pixels:Math.round(fw),regions}
    }
  }
}

export function calibrationTexture(samples){
  const out={}
  for(const [key] of sites){
    const list=samples.map(s=>s?.regions.find(r=>r.key===key)).filter(r=>Number.isFinite(r?.index))
    if(list.length<6)continue
    const index=median(list.map(r=>r.index))
    out[key]={index,light:median(list.map(r=>r.light)),noise:median(list.map(r=>Math.abs(r.index-index)))}
  }
  return out
}

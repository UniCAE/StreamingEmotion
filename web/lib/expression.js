// A least-squares similarity transform maps the two eyes, nose tip and mouth corners
// to the OpenCV Zoo MobileFaceNet 112 px reference, without a face crop leaving the browser.
const standard=[[38.2946,51.6963],[73.5318,51.5014],[56.0252,71.7366],[41.5493,92.3655],[70.7299,92.2041]]
export const names=['愤怒','嫌恶','害怕','愉快','中性','悲伤','惊讶']

export function transform(points,w,h){
  const pairs=['eyeR','eyeL','nose','lipR','lipL'].map((key,i)=>
    [w*points[key].x,h*points[key].y,...standard[i]])
  const [x,y,u,v]=pairs.reduce((acc,p)=>p.map((z,i)=>acc[i]+z/5),[0,0,0,0])
  let a=0,b=0,d=0
  for(const [px,py,pu,pv] of pairs){
    const dx=px-x,dy=py-y
    d+=dx*dx+dy*dy
    a+=dx*(pu-u)+dy*(pv-v)
    b+=dx*(pv-v)-dy*(pu-u)
  }
  if(d<40)return null
  a/=d;b/=d
  return [a,b,-b,a,u-a*x+b*y,v-b*x-a*y]
}

let ctx
export function prepare(image,face){
  const matrix=transform(face.points,image.width,image.height)
  if(!matrix)return
  ctx??=new OffscreenCanvas(112,112).getContext('2d',{willReadFrequently:true})
  ctx.resetTransform()
  ctx.clearRect(0,0,112,112)
  ctx.setTransform(...matrix)
  ctx.drawImage(image,0,0)
  const pixels=ctx.getImageData(0,0,112,112).data
  const n=112*112, input=new Float32Array(n*3)
  for(let i=0;i<n;i++){
    for(let k=0;k<3;k++)input[k*n+i]=pixels[4*i+k]/127.5-1
  }
  return input
}

export function distribution(values){
  const z=Array.from(values)
  if(z.every(v=>v>=0&&v<=1)&&Math.abs(z.reduce((a,b)=>a+b)-1)<.001)return z
  const max=Math.max(...z),exp=z.map(x=>Math.exp(x-max)),sum=exp.reduce((a,b)=>a+b)
  return exp.map(x=>x/sum)
}

// Keep individual frame scores out of the UI. Two consistent, well-separated readings
// are needed; face model evidence remains distinct from the interpreted conversation.
export class FaceVotes{
  rows=new Map()
  reset(){this.rows.clear()}
  add({id,t,scores,ms}){
    const prev=this.rows.get(id), linked=prev && t-prev.t<.42 && t>prev.t
    const p=scores.map((v,i)=>linked ? .55*v+.45*prev.p[i] : v)
    const order=p.map((v,i)=>[v,i]).sort((a,b)=>b[0]-a[0])
    const [top,index]=order[0],gap=top-order[1][0]
    const label=names[index], consecutive=linked&&label===prev.label?prev.consecutive+1:1
    this.rows.set(id,{t,p,label,consecutive,ready:consecutive>=2 && gap>.2 && top>.56,
      score:+top.toFixed(3),ms})
  }
  at(id,t){
    for(const [k,s] of this.rows)if(t-s.t>.48)this.rows.delete(k)
    const s=this.rows.get(id)
    if(!s||s.t>t||t-s.t>.3)return
    return {at:s.t,label:s.label,stable:s.ready,score:s.score,p:s.p.map(x=>+x.toFixed(3)),ms:s.ms}
  }
}

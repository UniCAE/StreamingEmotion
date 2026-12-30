import test from 'node:test'
import assert from 'node:assert/strict'
import {HeadGesture,HandGesture,stance} from '../web/lib/gesture.js'
import {liveSignals} from '../web/lib/synthesis.js'

const head=(rows,w=.2)=>{const h=new HeadGesture();return rows.map(([t,yaw,pitch=.28])=>h.read({yaw,pitch,w},t)?.name||'')}
const wave=(fps,seconds,f)=>Array.from({length:Math.round(fps*seconds)},(_,i)=>[i/fps,...f(i/fps)])
const has=(rows,name)=>rows.includes(name)
test('a head shake is found at any usual pace, size and frame rate',()=>{
  // People do not shake their heads like a metronome: each way differs a little in length and size.
  const legs=[[.9,.15],[.55,.2],[.5,.23],[.6,.21],[.45,.22],[.7,.19],[.4,.17],[.8,.15]],real=[]
  let at=0,from=0,side=1
  for(const [length,size] of legs){
    for(let i=0;i<length*30;i++)real.push([at+i/30,from+(side*size-from)*(.5-.5*Math.cos(Math.PI*i/(length*30))),.28])
    at+=length;from=side*size;side*=-1
  }
  for(const [pace,size] of [[1,1],[2,1],[1,.4]])assert.ok(has(head(real.map(([t,y,p])=>[t/pace,y*size,p])),'摇头'),pace+' '+size)
  for(const fps of [7,15,30])for(const hz of [.8,1.5,2.5])
    if(fps>hz*5)assert.ok(has(head(wave(fps,3,t=>[.1*Math.sin(2*Math.PI*hz*t)])),'摇头'),fps+' '+hz)
})
test('looking around, turning once, drifting and noise are not a head shake',()=>{
  const at=(...steps)=>wave(30,6,t=>[steps.findLast(([s])=>t>=s)[1]])
  assert.ok(!head(at([0,0],[1,.3],[3,-.05],[5,.3])).some(Boolean))
  assert.ok(!head(at([0,0],[2,.35])).some(Boolean))
  assert.ok(!head(wave(30,6,t=>[t*.05])).some(Boolean))
  // Two to three times the jitter usual in real footage.
  let s=7;const noise=()=>(s=s*16807%2147483647)/2147483647-.5
  assert.ok(!head(wave(30,20,()=>[noise()*.08])).some(Boolean))
  assert.ok(!head(wave(30,3,t=>[.1*Math.sin(9*t)]),.08).some(Boolean),'small face')
})
test('nodding is told apart from shaking',()=>{
  const out=head(wave(30,3,t=>[.01,.28+.04*Math.sin(2*Math.PI*1.5*t)]))
  assert.ok(has(out,'点头')&&!has(out,'摇头'))
})
// A hand seen from the front, turned by an angle around the wrist.
function hand(angle,{fist=true,x=.7}={}){
  const r=angle*Math.PI/180,p=[[0,0],[-.03,-.04],[-.05,-.07],[-.05,-.1],[-.04,-.12]]
  for(const [i,bx] of [[0,-.03],[1,-.01],[2,.01],[3,.03]]){
    const long=!fist||i===0
    for(const y of long?[-.1,-.15,-.18,-.21]:[-.1,-.13,-.11,-.09])p.push([bx,y])
  }
  const joints=p.map(([a,b])=>({x:x+a*Math.cos(r)-b*Math.sin(r),y:.8+a*Math.sin(r)+b*Math.cos(r)}))
  return {point:joints[9],wrist:joints[0],joints,name:'手指弯曲'}
}
const hands=f=>{const h=new HandGesture();return Array.from({length:35},(_,i)=>h.read([f(i*.1)],i*.1,1)[0])}
test('a wagging finger is found, a still or merely moving one is only a finger',()=>{
  const wag=hands(t=>hand(14*Math.sin(2*Math.PI*1.1*t)))
  assert.ok(wag.some(x=>x.gesture?.name==='摆手指'))
  const still=hands(t=>hand(3,{x:.6+.05*t}))
  assert.ok(still.every(x=>!x.gesture&&x.name==='伸出食指'))
  assert.ok(hands(t=>hand(20*Math.sin(2*Math.PI*1.1*t),{fist:false})).some(x=>x.gesture?.name==='摆手'))
  assert.ok(hands(()=>({...hand(0,{fist:false})})).every(x=>!x.gesture))
})
test('no and yes are concluded from clear gestures, a wave alone or a group says nothing',()=>{
  const g=(name,turns=3,size=.1)=>({name,turns,size,start:1}),read=(...a)=>liveSignals([],null,null,null,stance(...a)).map(x=>[x.label,x.hint])
  assert.deepEqual(read(g('摇头'),g('摆手指')),[['否定',false]])
  assert.deepEqual(read(null,g('摆手指')),[['否定',false]])
  assert.deepEqual(read(g('摇头'),null),[['否定',true]])
  assert.deepEqual(read(g('摇头',4),null),[['否定',false]])
  assert.deepEqual(read(g('点头',4),null),[['认同',false]])
  assert.deepEqual(read(null,g('摆手')),[])
  assert.deepEqual(read(g('摇头',5),null,false),[])
  assert.equal(stance(null,null),null)
})

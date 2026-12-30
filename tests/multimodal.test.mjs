import {test} from 'node:test'
import assert from 'node:assert/strict'
import {BodyTrack,observePose,bodyRecord} from '../web/lib/body.js'
import {combine,liveSignals,mergeCurrent} from '../web/lib/synthesis.js'
import {tag,Timeline} from '../web/lib/affect.js'
import {readText} from '../web/lib/language.js'
import {Dialogue} from '../web/lib/fusion.js'

const pt=(x,y,visibility=.95)=>({x,y,visibility})
const joints=(dx=0,dy=0)=>({0:pt(.5+dx,.21),11:pt(.68+dx,.38),12:pt(.32+dx,.38),13:pt(.73+dx,.57),
  14:pt(.27+dx,.56),15:pt(.8+dx,.61-dy),16:pt(.2+dx,.61-dy),23:pt(.63+dx,.89),24:pt(.37+dx,.89)})
const face={id:7,w:.22,h:.28,center:pt(.5,.2)}
const pulse={usable:true,brisk:true,expansion:true,cues:['双手举起','手臂快速移动']}
const calm={voiced:true,cues:[],tone:{stable:true,name:'中性',score:.9}}
const tense={usable:true,brow:true,cues:['眉眼收紧']}
const anger={voiced:true,force:true,tone:{stable:true,score:.9,name:'愤怒'},cues:['重读增强']}
test('in a head-and-shoulders crop, hallucinated wrists need a corresponding hand',()=>{
  const crop={0:pt(.5,.4),11:pt(.8,.79),12:pt(.2,.79),13:pt(.71,.88),15:pt(.58,.54)}
  const absent=observePose([crop],1,1,null,0,[])
  assert.equal(absent.arms,0)
  assert.equal(absent.raised,0)
  const present=observePose([crop],1,1,null,0,[{wrist:pt(.62,.53)}])
  assert.equal(present.raised,1)
})
const mad={label:'恼火',family:'anger'},down={label:'失望',family:'sad'}
function read(labels,f={},body={},audio=calm,manner='direct'){
  return combine({language:readText('搞那么久都没搞出来',{ok:true,manner,point:'怪对方拖拉',labels}),face:f,body,audio})
}
test('shoulder-normalized arm speed rejects global pan and the first image after a cut',()=>{
  const track=new BodyTrack()
  for(let i=0;i<=4;i++){
    const sample=track.push([joints(i*.03)],1,i*.1,null,0)
    assert.equal(sample.brisk,false)
  }
  const after=track.push([joints(0,.32)],1,1.5,null,0)
  assert.equal(after.speed,undefined)
  assert.equal(after.brisk,false)
  assert.equal(track.at(2.3),null)
})
test('repeated fast wrist changes activate a time-local posture cue, without storing raw landmarks',()=>{
  const t=new BodyTrack()
  for(let i=0;i<5;i++)t.push([joints(0,.095*i)],1,i*.1,face,1)
  const pose=t.at(.4)
  assert.equal(pose.brisk,true)
  assert.equal(pose.expansion,true)
  assert.ok(pose.cues.includes('双手举起'))
  assert.equal(t.summary(.02,.45,face).brisk,true)
  assert.equal(t.summary(.7,1,face).usable,false)
  assert.equal('points' in bodyRecord(pose),false)
  assert.equal(t.summary(.02,.45,{id:2}).usable,false)
  assert.equal(t.at(.4,{id:2}).usable,false)
})
test('unseen joints, multiple people and wrong face are withheld',()=>{
  const occluded=joints()
  occluded[11].visibility=.03
  assert.equal(observePose([occluded],1,0,face,1).usable,false)
  assert.equal(observePose([joints(),joints()],1,0,face,2).usable,false)
  const other=joints();for(const k in other)other[k].x+=.4
  assert.equal(observePose([other,joints()],1,0,face,2).usable,true)
  assert.equal(observePose([other],1,0,face,2).usable,false)
  assert.equal(observePose([joints(),joints()],1,0,null,0).usable,false)
  assert.equal(observePose([joints()],1,0,{...face,center:pt(.09,.2)},1).usable,false)
  const cropped=joints()
  for(const j of [23,24,15,16,13,14])delete cropped[j]
  const s=observePose([cropped],1,0,face,1)
  assert.equal(s.lean,null)
  assert.equal(s.status,'肩部可见')
})
test('each feeling of a mixed sentence lists only the channels that support it',()=>{
  const r=read([mad,down],tense,pulse,anger)
  const data=Object.fromEntries(r.tags.map(x=>[x.label,x.signals.map(e=>e.channel).sort()]))
  assert.deepEqual(data['恼火'],['body','face','language','voice'])
  assert.deepEqual(data['失望'],['language'])
  assert.ok(r.tags.every(x=>!x.hint))
  const timeline=new Timeline()
  timeline.turn({id:3,start:.1,end:1,tags:r.tags,final:true})
  assert.equal(timeline.stats(1).rows[0].sources[0].signals.length,4)
})
test('one silent channel is a hint, movement alone names nothing, two channels agree',()=>{
  const smile=[tag('笑意','面部','嘴角上扬')]
  assert.deepEqual(liveSignals([],pulse,null),[])
  assert.equal(liveSignals(smile,null,null)[0].hint,true)
  assert.equal(liveSignals(smile,pulse,null)[0].label,'兴奋感')
  assert.equal(liveSignals([],null,anger)[0].hint,true)
  const glad={voiced:true,tone:{stable:true,score:.9,name:'愉快'},cues:[]}
  assert.equal(liveSignals(smile,null,glad)[0].hint,false)
})
test('a neutral voice is not evidence for anger, and hints do not crowd a spoken reading',()=>{
  const r=read([mad],{},pulse,calm)
  assert.deepEqual(r.tags[0].signals.map(s=>s.channel),['language'])
  assert.deepEqual(mergeCurrent(r,liveSignals([tag('笑意','面部','嘴角上扬')],null,null)),r.tags)
  assert.equal(read([],{},pulse,anger,'quote').tags.length,0)
})
test('saved turns carry their words, manner and evidence without a model',()=>{
  const saved=[]
  const d=new Dialogue({enabled:false,history:()=>[],save:x=>saved.push(x),render:()=>{},body:{summary:()=>pulse}})
  d.read('我感到五味杂陈',0,.9,true)
  assert.equal(saved[0].language.tags[0].label,'五味杂陈')
  assert.equal(saved[0].tags[0].signals[0].channel,'language')
  assert.match(saved[0].tags[0].signals[0].text,/五味杂陈/)
})

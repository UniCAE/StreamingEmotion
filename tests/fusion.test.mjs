import {test} from 'node:test'
import assert from 'node:assert/strict'
import {clauses,recall,Dialogue} from '../web/lib/fusion.js'
import {readText} from '../web/lib/language.js'
import {combine} from '../web/lib/synthesis.js'
import {prosody,faceSummary} from '../web/lib/prosody.js'
import {FaceVotes,distribution,transform} from '../web/lib/expression.js'
import {Timeline} from '../web/lib/affect.js'
import {Tracker} from '../web/lib/signals.js'

const say=(manner,labels,point='依据')=>({ok:true,outcome:'flat',event:'',point,manner,labels})
const calm={cues:[],voiced:true,tone:{stable:true,name:'中性',score:.9}}
test('the reading of the local model is kept as it is, including sarcasm and new words',()=>{
  const irony=readText('你可真会开车',say('irony',[{label:'恼火',family:'anger'}]))
  assert.deepEqual(irony.tags.map(x=>[x.label,x.family]),[['恼火','anger']])
  assert.equal(irony.manner,'irony')
  assert.equal(readText('回来了',say('direct',[{label:'近乡情怯',family:''}])).tags[0].label,'近乡情怯')
  assert.equal(readText('会议改到三点',say('fact',[])).tags.length,0)
})
test('without a model only explicit words count, and denial or filler gives nothing',()=>{
  assert.deepEqual(readText('我并不紧张',null).tags,[])
  assert.deepEqual(readText('我高兴不起来',null).tags,[])
  assert.deepEqual(readText('我有点紧张',null).tags.map(x=>x.label),['紧张'])
  assert.equal(readText('嗯，那个',null).quiet,true)
  assert.equal(readText('你可真准时',null,{waiting:true}).waiting,true)
})
test('quotation blocks attribution, disagreement is reported without changing the reading',()=>{
  const quote=readText('他说他气死了',say('quote',[]))
  const angry={...calm,force:true,cues:['重读增强'],tone:{stable:true,name:'愤怒',score:.95}}
  assert.deepEqual(combine({language:quote,face:{},body:null,audio:angry}).tags,[])
  const praise=readText('你真行',say('direct',[{label:'赞许',family:'joy'}]))
  const r=combine({language:praise,face:{},body:null,audio:angry})
  assert.deepEqual(r.tags.map(x=>x.label),['赞许'])
  assert.match(r.conflict.join(),/反话/)
})
test('earlier turns travel with a sentence, limited in number and age',()=>{
  const turns=Array.from({length:9},(_,i)=>({text:'第'+i+'句',t:i*10,who:'S'+(i%2+1)}))
  const h=recall(turns,85)
  assert.equal(h.length,6)
  assert.deepEqual(h.at(-1),{text:'第8句',who:'S1'})
  assert.equal(recall(turns,200).length,0)
})
test('short facial events are retained with timing and cannot cross identities',()=>{
  const raw=[{id:1,t:.5},{id:1,t:.8}]
  const events=[{id:1,name:'眉间收紧',duration:160,start:.45},{id:1,name:'眼角收紧',duration:130,start:.6}]
  assert.equal(faceSummary(raw,.2,1,events).cluster,true)
  assert.equal(faceSummary([...raw,{id:2,t:.9}],.2,1,events).usable,false)
  assert.equal(faceSummary(raw,.2,1,[events[0],{...events[1],id:2}]).cluster,false)
})
test('eye tension persists above a calibrated baseline during speech, blinks and static poses do not suffice',()=>{
  const tr=new Tracker()
  const get=(t,frown=.07,squint=.5,blink=.2)=>tr.update([{center:{x:.4,y:.4},w:.3,h:.5,pitch:.1,yaw:.1,roll:0,
    values:{jaw:.16,raise:.01,frown,squint,smile:0,blink,press:0,wrinkle:0},points:{}}],t).faces[0]
  get(0);tr.calibrate(1,{frown:.07,squint:.5})
  assert.equal(get(.1).tension.browEye,false)
  assert.equal(get(.2,.17,.62).tension.browEye,false)
  const f=get(.36,.17,.62)
  assert.equal(f.tension.browEye,true)
  assert.equal(f.name,'眉眼收紧')
  assert.equal(get(.56,.18,.65,.87).tension.browEye,false)
})
test('face classifier aligns five points and requires agreement across time',()=>{
  const points={eyeR:{x:38.2946,y:51.6963},eyeL:{x:73.5318,y:51.5014},nose:{x:56.0252,y:71.7366},
    lipR:{x:41.5493,y:92.3655},lipL:{x:70.7299,y:92.2041}}
  const matrix=transform(points,1,1)
  assert.ok(matrix.every((v,i)=>Math.abs(v-[1,0,0,1,0,0][i])<1e-4))
  const votes=new FaceVotes()
  const scores=distribution([8,0,1,2,.1,1,.2])
  votes.add({id:1,t:1,scores})
  assert.equal(votes.at(1,1).stable,false)
  votes.add({id:1,t:1.2,scores})
  assert.equal(votes.at(1,1.22).stable,true)
  assert.equal(votes.at(2,1.2),undefined)
  assert.equal(votes.at(1,2),undefined)
})
test('prosody measures within-stream changes, pauses, and waveform agreement',()=>{
  const h=Array.from({length:42},(_,i)=>({t:i*.08,hz:i<22?135:185,db:i<22?-32:-19,voiced:i<21||i>25}))
  const wave=[2.1,2.9].map(t=>({t,start:.8,scores:{angry:.8,neutral:.2}}))
  const v=prosody(h,wave,1,3.4,'我已经等了两个小时了')
  assert.ok(v.force&&v.shift>4&&v.gain>6&&v.pauses===1&&v.rate>0)
  assert.equal(v.tone.stable,true)
  assert.equal(prosody(h,[wave[0]],1,3.4).tone.stable,false)
  assert.equal(prosody([],[],1,3).hz,null)
})
test('ASR corrections replace provisional tags, retain separate clauses and avoid carry-over after a long silence',()=>{
  const record=[],history=new Timeline()
  const d=new Dialogue({enabled:false,history:()=>[],save:r=>record.push(r),render:r=>history.turn(r)})
  d.read('我很生气',0,1,false)
  assert.ok(history.stats(1).rows.some(row=>row.label==='生气'))
  d.read('我很生日快到了',0,2,true)
  assert.equal(history.stats(2).rows.length,0)
  assert.equal(record.length,1)
  const split=clauses('我很期待。现在失望了。',0,4,[{text:'我很期待。',t:1.5},{text:'现在失望了。',t:4}])
  assert.equal(split[1].start,1.5)
  assert.equal(split[0].t,1.5)
})

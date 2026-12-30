import test from 'node:test'
import assert from 'node:assert/strict'
import {FaceReader} from '../web/lib/face.js'
import {Sounds,soundTag,interjection,plainSigh,Wordless} from '../web/lib/sounds.js'
import {Dialogue} from '../web/lib/fusion.js'
import {combine,liveSignals} from '../web/lib/synthesis.js'
import {readText} from '../web/lib/language.js'

const still={id:1,yaw:0,roll:0,movement:0,horizontal:0,values:{},expression:{p:[0,0,0,0,1,0,0]}}
const watch=(face,seconds,reader=new FaceReader(),from=0)=>{
  let out
  for(let t=from;t<=from+seconds;t+=1/15)out=reader.update(face,t)
  return out
}
test('a pulled-down mouth with a split model reading gives both feelings without speech',()=>{
  const pout={...still,values:{down:.43,squint:.48},expression:{p:[0,.46,0,0,0,.54,0]}}
  assert.deepEqual(watch(pout,.1).tags,[])
  const out=watch(pout,1.6)
  assert.deepEqual(out.tags.map(x=>x.label),['不开心','嫌弃'])
  assert.ok(out.tags[0].firm)
  assert.ok(!liveSignals(out.tags,null,null)[0].hint)
})
test('a neutral face, a turned head and a mouth that is only talking name nothing',()=>{
  assert.deepEqual(watch(still,2).tags,[])
  assert.deepEqual(watch({...still,yaw:.6,values:{down:.5},expression:{p:[0,.5,0,0,0,.5,0]}},2).tags,[])
  assert.deepEqual(watch({...still,movement:.3,values:{down:.25,jaw:.3}},2).tags,[])
})
test('an expression held in silence is reported once, and a new face starts over',()=>{
  const reader=new FaceReader(),smile={...still,values:{smile:.7},expression:{p:[0,0,0,1,0,0,0]}}
  const out=watch(smile,1.8,reader)
  assert.ok(out.held);out.held.told=true
  assert.equal(watch(smile,.5,reader,1.9).held,null)
  assert.deepEqual(reader.update({...smile,id:2},2.5).tags,[])
})
const sigh=(peak,score=.6,extra={})=>({kind:'sigh',id:'s'+peak,start:peak-.5,at:peak+.5,t:peak+.5,peak,score,done:true,...extra})
test('a sigh is resignation, or relief after good news, and panting is neither',()=>{
  assert.equal(soundTag(sigh(1)).label,'无奈')
  assert.equal(soundTag(sigh(1),{language:{outcome:'good'},tags:[]}).label,'松了口气')
  assert.equal(soundTag(sigh(1,.36)).firm,false)
  assert.equal(soundTag({kind:'scream',score:.9}),null)
  const s=new Sounds()
  s.add(sigh(1));assert.equal(s.at(1.5).kind,'sigh')
  s.add(sigh(2.5));s.add(sigh(4))
  assert.equal(s.at(4.2),undefined)
})
test('interjections are told apart from words that merely start with one',()=>{
  assert.ok(plainSigh('唉。')&&interjection('哎…')&&!plainSigh('哎'))
  assert.ok(!interjection('哎呀')&&!interjection('唉，算了'))
})
function room(){
  const saved=[]
  const d=new Dialogue({history:()=>[],render:()=>{},save:x=>saved.push(x)})
  d.enabled=false
  return {d,saved}
}
test('a sigh without any transcript is kept as its own moment, one inside a sentence is not',async()=>{
  const {d,saved}=room()
  d.sound(sigh(3))
  await new Promise(r=>setTimeout(r,550))
  assert.deepEqual(saved.map(x=>[x.text,x.moment,x.tags[0].label]),[['（叹气）','sigh','无奈']])
  d.read('今天又要加班到很晚',10,13,true)
  d.sound(sigh(11.5))
  await new Promise(r=>setTimeout(r,550))
  assert.deepEqual(saved.filter(x=>x.moment).length,1)
})
test('哎 with a sigh behind it counts, 哎 alone does not',()=>{
  const {d,saved}=room()
  d.read('哎',1,1.5,true)
  assert.equal(saved.filter(x=>x.tags.length).length,0)
  d.sound(sigh(8.3))
  d.read('哎',8,8.8,true)
  assert.equal(saved.at(-1).tags[0].label,'无奈')
})
test('praise with a disgusted face is flagged, not rewritten',()=>{
  const language=readText('真不错',{ok:true,outcome:'good',event:'',point:'',manner:'direct',labels:[{label:'赞许',family:'joy'}]})
  const face={usable:true,cues:[],tags:[{label:'嫌弃',family:'disgust',firm:true,evidence:'皱鼻'}]}
  const r=combine({language,face,body:null,audio:null})
  assert.equal(r.tags[0].label,'赞许')
  assert.match(r.conflict[0],/嫌弃/)
})

test('a voiced sigh without any text is caught by its shape, but only in quiet and without a jump',()=>{
  const run=(tones,before=1.2)=>{
    const w=new Wordless();let t=0,out=[]
    const push=(db,hz)=>{t+=.08;const r=w.push({t,db,hz,voiced:db>-48});if(r)out.push(r)}
    for(let i=0;i<before/.08;i++)push(-70,null)
    for(const hz of tones)push(-24,hz)
    for(let i=0;i<14;i++)push(-70,null)
    return out
  }
  assert.equal(run([240,232,220,205,190,178]).length,1)
  assert.equal(run([210,212,214,213,214,216]).length,0)
  assert.equal(run([180,190,205,220,235,250]).length,0)
  assert.equal(run([250,180,130]).length,0)
  assert.equal(run([210,212,214,213,214,216,0,0,0,240,232,220,205,190,178]).length,0)
})
test('a voiced sigh is only a hint until the face agrees, and words at that moment cancel it',async()=>{
  const make=async(tags,turn)=>{
    const saved=[],d=new Dialogue({enabled:false,history:()=>[],save:x=>saved.push(x),render(){},body:null,solo:()=>true})
    if(tags)for(let t=1;t<2.6;t+=.1)d.faces.push({t,id:1,tags})
    if(turn)d.turns.push(turn)
    let t=0
    for(const [n,db,f] of [[16,-70],[6,-24,i=>240-i*12],[12,-70]])for(let i=0;i<n;i++)d.meter({t:t+=.08,db,hz:f?.(i)??null})
    await new Promise(r=>setTimeout(r,480))
    return saved
  }
  assert.equal((await make())[0].tags[0].hint,true)
  assert.ok(!(await make([{label:'嫌弃',family:'disgust',firm:true}]))[0].tags.some(x=>x.label==='无奈'&&x.hint))
  assert.equal((await make(null,{text:'对',start:1.2,t:1.8})).length,0)
})
test('finished sentences still waiting for a model stay on record when it carries on, once each',async()=>{
  const before=globalThis.fetch
  globalThis.fetch=(url,o)=>new Promise((_,no)=>o?.signal?.addEventListener('abort',()=>no(Error('aborted'))))
  try{
    for(const keep of [true,false]){
      const saved=[],d=new Dialogue({enabled:true,history:()=>[],render(){},save:x=>saved.push(x.text)})
      d.read('你怎么现在才来',1,2,true);d.read('我等了一个小时',3,4,true)
      assert.deepEqual(saved,[])
      d.close(keep)
      await new Promise(r=>setTimeout(r,20))
      assert.deepEqual(saved,keep?['你怎么现在才来','我等了一个小时']:[])
    }
  }finally{globalThis.fetch=before}
})

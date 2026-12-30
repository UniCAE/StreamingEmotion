import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {dialogue} from '../web/lib/lab.js'
import {t} from '../web/lib/i18n.js'
import {settings} from '../web/lib/settings.js'
import {alignWords,bands,origin,silences} from '../web/lib/alignment.js'
import {FineFace,sceneChange,FineBody} from '../web/lib/detail.js'
import {revise,segments,peaks,checkLog} from '../web/lib/evidence.js'
test('typed context alternates speakers and ends with the other person',()=>{
  const r=dialogue('你把车刮了\n\n对不起','你可真会开车')
  assert.deepEqual(r.history,[{text:'你把车刮了',who:'S1'},{text:'对不起',who:'S2'}])
  assert.equal(r.who,'S1')
  assert.equal(dialogue('','好').history.length,0)
})
test('every Chinese string of the interface has an English one',()=>{
  settings.ui='en'
  const missing=new Set(),han=/[\u3400-\u9fff]/
  const see=s=>{s=s.trim();if(han.test(s)&&han.test(t(s)))missing.add(s)}
  const html=readFileSync('web/index.html','utf8').replace(/<!--[^]*?-->/g,'').replace(/<(title|button|option)[^>]*lang="zh"[^>]*>[^<]*|<title>[^<]*/g,'')
  for(const m of html.matchAll(/>([^<]+)</g))see(m[1])
  for(const m of html.matchAll(/(?:title|aria-label|placeholder)="([^"]+)"/g))see(m[1])
  for(const m of readFileSync('app/provider.py','utf8').matchAll(/"([^"\n]*[\u3400-\u9fff][^"\n]*)"/g))if(!/【本句】|错误 $/.test(m[1]))see(m[1])
  see('厂商返回错误 500')
  for(const m of readFileSync('web/lib/provider.js','utf8').matchAll(/'([^'\n]*[\u3400-\u9fff][^'\n]*)'/g))see(m[1])
  for(const f of ['main','lib/dashboard','lib/draw','lib/review','lib/recording','lib/lab','lib/poster','lib/cards','lib/demos']){
    const js=readFileSync('web/'+f+'.js','utf8')
    for(const m of js.matchAll(/(?:\btr|\bstatus|\bnotice)\('([^'\n]*)'\)/g))see(m[1])
    for(const m of js.matchAll(/(?:dual|\bbutton)\([^\n]*?'([^'\n]*[\u3400-\u9fff][^'\n]*)'/g))see(m[1])
  }
  // Evidence is composed from parts, so check every literal of these modules.
  for(const f of ['cards','sounds','face','synthesis'])
    for(const m of readFileSync('web/lib/'+f+'.js','utf8').replace(/\/\/.*$/gm,'').replace(/\/[^\/\n]*[\u3400-\u9fff][^\/\n]*\//g,'').matchAll(/'([^'\n,:]*[\u3400-\u9fff][^'\n:]*)'/g))
      if(!/[偏是但]$|^(?:面部|直接|辅助|带着笑意)$/.test(m[1]))see(m[1])
  for(const s of ['连续声段偏愤怒，重读增强','P2 · 眉头收紧','眉间暗纹增强','话是好话，但语气偏愤怒','话是好话，但脸上是嫌弃','手靠近鼻部','轻快语气','表情 · 嘴角上扬 / 语气 · 连续声段偏愉快'])see(s)
  settings.ui='zh'
  assert.deepEqual([...missing],[])
  assert.equal(t('眉头收紧'),'眉头收紧')
})
test('speech is not linked on no sound, narration, competing faces or a cut',()=>{
  const blocks=Array.from({length:21},(_,i)=>({t:i*.08,voiced:true,db:i%4<2?-25:-42}))
  const faces=blocks.map((b,i)=>({t:b.t-.04,shot:1,lips:[{id:3,valid:true,jaw:i%4<2?.4:.05}]}))
  const read=(f,b=blocks)=>origin(f,b,[],0,1.65).person
  assert.equal(read(faces),3)
  assert.equal(read(faces,[]),null)
  assert.equal(read(faces.map(f=>({...f,lips:[{id:3,jaw:0,valid:true}]}))),null)
  assert.equal(read(faces.map(f=>({...f,shot:f.t>1?2:1}))),null)
  assert.equal(read(faces.map(f=>({...f,lips:[...f.lips,{...f.lips[0],id:4}]}))),null)
})
test('spectrum, peak times and contiguous pauses',()=>{
  const x=Int16Array.from({length:512},(_,i)=>Math.round(21000*Math.sin(i*2*Math.PI*520/16000)))
  assert.equal(bands(x).indexOf(Math.max(...bands(x))),5)
  const b=Array.from({length:6},(_,i)=>({t:(i+1)*.08,voiced:i>=4,hz:i>=4?200+i:null,db:-42+i}))
  assert.equal(silences(b).length,1)
  assert.equal(alignWords([{text:'是',start:.3,end:.5}],b,0,1)[0].hz,205)
})
test('blink cycle, sustained sideways look, return and upper-face pulse',()=>{
  const f=new FineFace(),events=[]
  for(let i=0;i<40;i++){
    const pulse=i>=25&&i<=28
    const r=f.read({yaw:0,pitch:.1,roll:0,mouthRatio:.3,horizontal:i<8?.65:0,
      values:{blink:i>=12&&i<16?.7:0,squint:pulse?.1:0,frown:pulse?.13:0}},i/30)
    events.push(...r.events.map(e=>e.name))
  }
  for(const n of ['眨眼','侧视','视线回正','短时眉眼轻收'])assert.ok(events.includes(n))
  assert.ok(sceneChange(new Uint8Array(32),new Uint8Array(32).fill(160)))
})
test('distinct hand region, no intent inferred',()=>{
  const p={x:.45,y:.47},q={x:.7,y:.7}
  const b=new FineBody(),f={id:1,w:.2,points:{nose:p,eyes:q,mouth:q,brow:q,jawTip:q}}
  const frame={faces:[f],hands:[{point:p}]}
  b.read(f,frame,0,1)
  assert.deepEqual(b.read(f,frame,.15,1),['手靠近鼻部'])
})
test('time edits cannot cross a cut or reverse duration, colliding holds consolidated',()=>{
  const log={duration:10,shots:[{t:0,segment:1,shot:1},{t:4,segment:1,shot:2}],edits:[]}
  const a={segment:1,shot:1,peak:3,start:2,end:3.4,text:'笑意',key:'a'}
  assert.throws(()=>revise(log,a,{...a,end:5}))
  assert.throws(()=>revise(log,a,{...a,peak:1}))
  revise(log,a,a)
  assert.equal(log.edits.length,1)
  const cues=[a,{...a,peak:3.3},{...a,peak:7,hide:true}]
  assert.equal(peaks(cues).length,1)
  assert.equal(segments({duration:10,cues},'high',0,true)[0].holds.length,1)
  assert.throws(()=>checkLog({schema:4}))
})

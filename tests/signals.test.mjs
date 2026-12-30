import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Excursion,Tracker,facialActions} from '../web/lib/signals.js'
import {Timeline,tag,wordTags} from '../web/lib/affect.js'
import {lineContrast,TextureBaseline,calibrationTexture,sites} from '../web/lib/texture.js'
import {Acoustics,pitch} from '../web/lib/audio.js'

test('short onset and offset require multiple frames and a stable baseline',()=>{
  const run=(rows)=>{
    const detect=new Excursion()
    return rows.map(([t,x])=>detect.update(x,t)).filter(Boolean)
  }
  assert.equal(run([[0,.05],[.05,.34],[.1,.4],[.18,.09]])[0].duration,130)
  assert.deepEqual(run([[0,.2],[.05,.8],[.08,.2]]),[])
  assert.deepEqual(run([[0,.2],[.05,.8],[.1,.8],[.6,.2]]),[])
  assert.deepEqual(run(Array.from({length:24},(_,i)=>[.04*i,i>0&&i<21?.85:.02])),[])
})
test('multi-label durations allow overlaps while marking model windows separately',()=>{
  const series=new Timeline()
  const a=tag('轻快','面部','a'),b=tag('不舍','措辞','b'),c=tag('错愕之后的释然','GPT','c',[.4,-.1])
  assert.equal(series.stats(1).total,0)
  for(let i=0;i<40;i++)series.add(i/10,{tags:i<20?[a,a,b]:[b],valid:true})
  series.mark(.5,3.9,[c])
  series.mark(1.4,1.4,[tag('久别重逢','自标','d')])
  const {rows,total}=series.stats(4)
  assert.equal(total,4)
  assert.equal(rows.length,4)
  assert.deepEqual(rows.map(x=>x.seconds),[2,4,0,0])
  assert.deepEqual(rows[2].windows,[[.5,3.9]])
  assert.deepEqual(rows[3].points,[1.4])
  series.add(10,{tags:[b],valid:true})
  assert.equal(series.stats(11,3).total,.25)
  series.add(1,{tags:[],valid:false})
  assert.deepEqual(series.stats(1.2).rows,[])
})
test('no forced affect, explicit mixed words and novel self-reports',()=>{
  assert.deepEqual(wordTags('我不紧张').map(t=>t.label),[])
  assert.deepEqual(wordTags('我并没有感到开心').map(t=>t.label),[])
  assert.deepEqual(wordTags('我不开心').map(t=>t.label),['不开心'])
  assert.deepEqual(wordTags('我感到既期待又忐忑').map(t=>t.label),['期待','忐忑'])
  assert.deepEqual(wordTags('I feel hopeful and nervous').map(t=>t.label),['hopeful','nervous'])
  assert.equal(wordTags('我感到五味杂陈')[0].label,'五味杂陈')
  assert.equal(wordTags('我感到五味杂陈')[0].valence,null)
})
test('nose, cheek, lips and jaw can be active together',()=>{
  const actions=facialActions({wrinkle:.65,puff:.63,chin:.52,raiseLip:.6,jaw:.51})
  assert.deepEqual(new Set(actions.map(x=>x.name)),new Set(['皱鼻','鼓腮','下唇上推','上唇抬起','下颌张开']))
})
test('dark line contrast, exposure guard, noise, calibration and two-frame confirmation',()=>{
  const flat=new Float32Array(30*16).fill(140)
  const line=flat.slice()
  line.fill(93,30*8,30*9)
  const neutral=lineContrast(flat,30,16),crease=lineContrast(line,30,16)
  assert.equal(neutral.index,0)
  assert.ok(crease.index>1)
  assert.equal(lineContrast(flat.fill(255),30,16),null)
  const reader=new TextureBaseline()
  for(let i=0;i<8;i++)reader.update(neutral,.1*i)
  assert.equal(reader.update(crease,.8).change,'稳定')
  assert.equal(reader.update(crease,.9).change,'增强')
  assert.equal(reader.update({index:2,light:82},1).status,'光照变化')
  assert.equal(reader.update(null,1.1).status,'曝光异常')
  assert.equal(sites.length,12)
  const ref=calibrationTexture(Array.from({length:8},()=>({regions:[{...crease,key:'forehead'}]})))
  assert.equal(ref.forehead.index,crease.index)
})
test('pitch of a single tone and silence rejection',()=>{
  const tone=Int16Array.from({length:1280},(_,i)=>Math.round(9000*Math.sin(i*2*Math.PI*200/16000)))
  assert.equal(pitch(tone),200)
  assert.equal(pitch(new Int16Array(1280)),null)
  assert.ok(new Acoustics().analyze(tone,1).voiced)
})
test('nearest spatial track survives detector reordering and expires after a gap',()=>{
  const fake=x=>({center:{x,y:.3},w:.25,h:.3,pitch:.1,yaw:.1,values:{jaw:.1},points:{}})
  const t=new Tracker()
  assert.deepEqual(t.update([fake(.2),fake(.7)],0).faces.map(f=>f.id),[1,2])
  assert.deepEqual(t.update([fake(.68),fake(.21)],.04).faces.map(f=>f.id),[2,1])
  assert.equal(t.update([fake(.2)],1).faces[0].id,3)
})
test('calibration removes habitual tension and leaves headroom for deliberate motion', async()=>{
  const {adapt}=await import('../web/lib/signals.js')
  assert.equal(adapt({raise:.6},{raise:.6}).raise,0)
  assert.ok(adapt({raise:.85},{raise:.6}).raise>.6)
  assert.equal(adapt({raise:.85},null).raise,.85)
})

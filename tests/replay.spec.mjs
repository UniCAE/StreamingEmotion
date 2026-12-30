import {test,expect} from '@playwright/test'
import fs from 'node:fs/promises'
import {openFile,scene,complaint,menu,setting,until,ended} from './helper.mjs'

const ready=page=>openFile(page)
async function download(page){
  const getting=page.waitForEvent('download')
  await menu(page,'#export')
  const path=await (await getting).path()
  return JSON.parse(await fs.readFile(path,'utf8'))
}

test('完整原片时序、人物、手部、声音、导出且不向外请求',async({page})=>{
  const problems=[],requests=[]
  page.on('pageerror',e=>problems.push(e.message))
  page.on('request',req=>{if(!/^(?:blob:|data:|http:\/\/127\.0\.0\.1)/.test(req.url()))requests.push(req.url())})
  await ready(page)
  await setting(page,'#skeleton',true)
  await until(page,4.35)
  await page.screenshot({path:'.cache/face.png',fullPage:true})
  await until(page,9.75)
  await page.screenshot({path:'.cache/fingers.png',fullPage:true})
  await ended(page)
  await expect(page.locator('#speech .partial')).toHaveCount(0)
  const log=await download(page)
  await fs.writeFile('.cache/replay.json',JSON.stringify(log,null,2))
  console.log('replay',log.segments,log.speech.map(s=>s.text))
  expect(log.version).toBe(7)
  expect(log.schema).toBe(7)
  expect(log.posture.length).toBeGreaterThan(20)
  expect(log.posture.some(p=>p.usable)).toBeTruthy()
  expect(log.posture.some(p=>p.usable&&p.tiltChange!=null)).toBeTruthy()
  expect(log.samples.some(s=>s.overall.some(x=>x.signals.some(source=>source.channel==='language')))).toBeTruthy()
  expect(log.segments[0].processing.frames).toBeGreaterThan(140)
  expect(log.speech.map(x=>x.text).join('')).toMatch(/heart/i)
  expect(log.samples.some(e=>e.actions?.length>=2)).toBeTruthy()
  expect(log.recent.rows.every(row=>row.seconds<=log.recent.total+.001)).toBeTruthy()
  expect(requests).toHaveLength(0)
  expect(problems).toEqual([])
})
test('空格暂停、拖动进度、换文件都从干净的状态开始',async({page})=>{
  await ready(page)
  await until(page,1.5)
  await page.keyboard.press('Space')
  await expect(page.locator('#video')).toHaveJSProperty('paused',true)
  await page.locator('#seek').focus()
  await page.keyboard.press('ArrowRight')
  await page.click('#play')
  await until(page,2.5)
  await page.setInputFiles('#picker',scene)
  await expect(page.locator('#speech .row')).toHaveCount(0)
  await expect(page.locator('#speech .row').first()).toBeVisible({timeout:12000})
  const data=await download(page)
  expect(data.source).toEqual('file')
  expect(data.samples.some(x=>x.faces>0&&x.action)).toBe(true)
  expect(data.segments.length).toBe(1)
})
test('自己的标注进入记录和情绪轮',async({page})=>{
  await ready(page)
  await until(page,1.3)
  await page.click('#play')
  await menu(page,'#annotate')
  await page.fill('#markWord','苦尽甘来、心潮澎湃、难以言表')
  await page.click('#saveMark')
  await expect(page.locator('#legend')).toContainText('苦尽甘来')
  expect((await download(page)).marks[0].tags.length).toBe(3)
  await menu(page,'#records')
  await expect(page.locator('#words')).toContainText('难以言表')
})

test('合成暗纹验证 12 区采样、光照保护和跟踪隔离',async({page})=>{
  await ready(page)
  const result=await page.evaluate(async()=>{
    const {SkinReader,sites}=await import('/lib/texture.js')
    const source=new OffscreenCanvas(640,480),c=source.getContext('2d')
    const set=(l,crease=false)=>{
      c.fillStyle='rgb('+l+','+l+','+l+')';c.fillRect(0,0,640,480)
      if(crease){c.fillStyle='#595959';c.fillRect(240,125,160,4)}
    }
    const read=new SkinReader()
    const f={center:{x:.5,y:.5},w:.52,h:.80,roll:0,yaw:0,id:1,
      points:Object.fromEntries(sites.map(([key])=>[key,{x:.5,y:key==='forehead'?127/480:.58}]))}
    const step=t=>{read.read(source,[f],t);return f.texture}
    set(140)
    for(let i=0;i<8;i++)step(i*.1)
    set(140,true);step(.8)
    const darker=step(.9)
    read.calibrate(1,{forehead:{index:darker.regions[0].index,light:140,noise:0}})
    const calibrated=step(1)
    set(225)
    const brighter=step(1.1)
    f.id=2;const next=step(1.2)
    f.w=.15;const small=step(1.3)
    return {darker,brighter,next,small,calibrated}
  })
  expect(result.darker.regions.length).toBe(12)
  expect(result.darker.regions[0].change).toBe('增强')
  expect(result.darker.regions.slice(1).every(r=>r.change==='稳定')).toBeTruthy()
  expect(result.calibrated.regions[0].change).toBe('稳定')
  expect(result.calibrated.regions[0].delta).toBe(0)
  expect(result.brighter.regions[0].status).toBe('光照变化')
  expect(result.next.status).toBe('建立基线')
  expect(result.small.status).toBe('脸部过小')
})

test('普通话抱怨：真实转写、波形、语义和证据全链路',async({page})=>{
  const requests=[]
  page.on('request',r=>{if(!/^(?:blob:|data:|http:\/\/127\.0\.0\.1)/.test(r.url()))requests.push(r.url())})
  await openFile(page,complaint)
  await ended(page)
  await expect(page.locator('#subject')).toHaveText('本次回顾')
  await expect(page.locator('#speech .feelings i').first()).toBeVisible()
  await page.screenshot({path:'.cache/complaint.png',fullPage:true})
  const r=await download(page),turn=r.turns.at(-1)
  expect(turn.final).toBe(true)
  expect(turn.language.outcome).toBe('bad')
  expect(turn.tags.length).toBeGreaterThan(0)
  expect(turn.tags.every(tag=>['anger','sad'].includes(tag.family))).toBe(true)
  expect(turn.tags.every(tag=>tag.signals.some(s=>s.channel==='language'))).toBe(true)
  expect(turn.tags.every(tag=>tag.signals.every(s=>!['body','face'].includes(s.channel)))).toBe(true)
  expect(r.waveform.length).toBeGreaterThanOrEqual(3)
  expect(turn.audio.rate).toBeGreaterThan(0)
  expect(turn.audio.tone.windows).toBeGreaterThan(1)
  await page.locator('#speech .row').first().click()
  await expect(page.locator('#evidencePanel')).toBeVisible()
  await expect(page.locator('#evidenceQuote')).toContainText('那么久')
  expect(requests).toEqual([])
})
test('前面的对话随每一句一起送给本机模型',async({page})=>{
  const sent=[]
  page.on('request',r=>{if(r.url().endsWith('/api/meaning'))sent.push(r.postDataJSON())})
  await ready(page)
  await until(page,12)
  expect(sent.some(x=>x.history.length>0&&x.history[0].text.length>4)).toBe(true)
  expect(sent.every(x=>x.lang==='zh'&&x.history.length<=8)).toBe(true)
})
test('换片段后迟到的语义结果不写入新片段',async({page})=>{
  let resolve,started=false
  const hold=new Promise(r=>resolve=r)
  await page.route('**/api/meaning',async route=>{
    if(started)return route.fulfill({json:{ok:false,ms:1}})
    started=true
    await hold
    await route.fulfill({json:{ok:true,outcome:'good',event:'',point:'旧片段',manner:'direct',labels:[{label:'旧片段的激动',family:'joy'}],ms:99}}).catch(()=>{})
  })
  await ready(page)
  await expect.poll(()=>started).toBe(true)
  await page.setInputFiles('#picker',complaint)
  resolve()
  await ended(page)
  await expect(page.locator('#now')).not.toContainText('旧片段')
  expect(JSON.stringify((await download(page)).turns)).not.toContain('旧片段')
})

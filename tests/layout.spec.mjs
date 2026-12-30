import {test,expect} from '@playwright/test'
import {home,openFile,complaint,ended} from './helper.mjs'
const widths=[1536,1334,1180,1024,768,390,350]
test('首页两个入口始终可见，各种宽度都不溢出，弹窗能开能关',async({page})=>{
  await home(page)
  await expect(page.locator('#workspace')).toBeHidden()
  await expect(page.locator('header .live:visible')).toHaveCount(0)
  await expect(page.getByText('参考片段')).toHaveCount(0)
  for(const width of widths){
    await page.setViewportSize({width,height:900})
    await page.evaluate(()=>scrollTo(0,0))
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await expect(page.locator('#camera')).toBeInViewport()
    await expect(page.locator('#file')).toBeInViewport()
    for(const [open,dialog] of [['#settings','#settingsPanel'],['#guide','#help'],['#lab','#testLab']]){
      await page.click(open)
      expect(await page.locator(dialog).evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(0)
      await page.locator(dialog+' .close').click()
      await expect(page.locator(dialog)).toBeHidden()
    }
  }
})
test('画面和结论始终在最上面，四路线索始终展开、等高、有图',async({page})=>{
  await openFile(page,complaint)
  await ended(page)
  for(const width of widths){
    await page.setViewportSize({width,height:900})
    const {boxes,scroll}=await page.evaluate(()=>({
      boxes:[...document.querySelectorAll('.overview>.panel,.signals>.panel')].map(el=>el.getBoundingClientRect().toJSON()),
      scroll:document.documentElement.scrollWidth}))
    const [video,now,...rest]=boxes
    expect(scroll).toBeLessThanOrEqual(width)
    if(width>900){expect(now.x).toBeGreaterThan(video.right);expect(now.bottom).toBeCloseTo(video.bottom,0)}
    else expect(now.y).toBeGreaterThan(video.bottom)
    expect(rest[0].y).toBeGreaterThan(Math.max(video.bottom,now.bottom)-1)
    expect(rest).toHaveLength(4)
    for(const box of rest)expect(box.height).toBeCloseTo(rest[0].height,0)
    if(width>1100)expect(rest[3].bottom).toBeLessThanOrEqual(900)
    for(const id of ['faceMap','faceScores','activity','contour','speech','outcome','wheel'])await expect(page.locator('#'+id)).toBeVisible()
    expect(await page.locator('.cardBody').evaluateAll(all=>all.map(e=>e.scrollHeight-e.clientHeight).filter(x=>x>1))).toEqual([])
  }
  for(const k of ['face','body','voice','language']){
    await page.click('#'+k+'Card .cardMore')
    await expect(page.locator('#'+k+'Detail')).toBeInViewport()
    await page.keyboard.press('Escape')
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(350)
})
test('三种情绪并存不溢出，点情绪词看到各路依据',async({page})=>{
  await openFile(page,complaint)
  await ended(page)
  await page.evaluate(async()=>{
    const {combine}=await import('/lib/synthesis.js')
    const {readText}=await import('/lib/language.js')
    const {showOverall}=await import('/lib/dashboard.js')
    const text='搞那么久都没搞出来，我又有点紧张'
    const face={id:7,usable:true,brow:true,cues:['眉眼收紧']},body={usable:true,brisk:true,cues:['手臂快速移动']}
    const audio={voiced:true,force:true,cues:['重读增强'],tone:{stable:true,name:'愤怒',score:.88}}
    const language=readText(text,{ok:true,manner:'direct',point:'怪对方拖拉',labels:[
      {label:'恼火',family:'anger'},{label:'失望',family:'sad'},{label:'紧张',family:'tense'}]})
    const r=combine({language,face,body,audio})
    window.show=()=>showOverall({...r,turn:{...r,language,start:2,end:6,final:true,text,face,body,audio}},6)
    window.show()
  })
  const lines=page.locator('#fusedTags .resultLine')
  await expect(lines).toHaveCount(3)
  await expect(lines.nth(0).locator('[data-channel]')).toHaveCount(4)
  await expect(lines.nth(1).locator('[data-channel]')).toHaveCount(1)
  for(const width of widths){
    await page.setViewportSize({width,height:900})
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    expect(await page.locator('#now').evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(1)
  }
  await page.setViewportSize({width:1334,height:900})
  await page.waitForTimeout(300)
  await page.evaluate(()=>window.show())
  await lines.first().locator('.resultName').click()
  await expect(page.locator('#evidenceList .cueRow')).toHaveCount(4)
  await expect(page.locator('#evidenceList')).toContainText('手臂快速移动')
})

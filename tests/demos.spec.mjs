import {test,expect} from '@playwright/test'
import {readFileSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {home} from './helper.mjs'
const all=JSON.parse(readFileSync('web/demos/list.json','utf8'))
// Clips that may not be redistributed are only here after scripts/demos.py has run.
const list=all.filter(x=>existsSync('web/demos/'+x.id+'.mp4')),need=id=>test.skip(!list.some(x=>x.id===id),id+' has not been fetched')
test('示例高清、写明来源，难度从易到难，缺少的不显示',()=>{
  expect(all).toHaveLength(17)
  for(const id of ['heart','beg','bullied','punch','robot','lied','tears','loathsome','joke','alone'])expect(list.map(x=>x.id)).toContain(id)
  expect(list.map(x=>x.level)).toEqual([...list.map(x=>x.level)].sort())
  for(const d of list){
    for(const k of ['source','license','page'])expect(d[k]).toBeTruthy()
    for(const k of ['zh','en'])expect(d.title[k]&&d.look[k]).toBeTruthy()
    expect(existsSync('web/demos/'+d.id+'.jpg')).toBe(true)
    const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_name,width,height:format=duration','-of','json','web/demos/'+d.id+'.mp4']))
    const v=info.streams.find(s=>s.width)
    expect(v.codec_name).toBe('h264')
    expect(Math.max(v.width,v.height*4/3),d.id).toBeGreaterThanOrEqual(960)
    expect(Math.abs(+info.format.duration-d.seconds)).toBeLessThan(.6)
  }
})
const start=async(page,id)=>{await page.locator('.demo').nth(list.findIndex(x=>x.id===id)).click();await expect(page.locator('#workspace')).toBeVisible()}
test('没有声音的示例只凭表情得出情绪，并能换下一段',async({page})=>{
  need('surprise')
  await home(page)
  await expect(page.locator('.demo')).toHaveCount(list.length)
  await start(page,'surprise')
  await expect(page.locator('#demoNote')).toContainText('看点')
  await expect(page.locator('#now')).toHaveAttribute('data-family','surprise',{timeout:12000})
  await expect(page.locator('#fusedTags .resultName').first()).toHaveText('惊讶')
  await page.click('#nextDemo')
  await expect(page.locator('#filename')).toHaveText(list[list.findIndex(x=>x.id==='surprise')+1].title.zh)
  await expect(page.locator('#speech .row')).toHaveCount(0)
})
test('叹气没有文字也进入对话和结论',async({page})=>{
  need('sigh')
  test.setTimeout(100000)
  await home(page)
  await start(page,'sigh')
  await expect(page.locator('#speech .row',{hasText:'（叹气）'}).first()).toBeVisible({timeout:40000})
  await expect(page.locator('#speech .row',{hasText:'（叹气）'}).first().locator('[data-family=sad]').first()).toBeVisible()
})

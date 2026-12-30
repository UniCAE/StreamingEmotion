// Usage: node scripts/offline.mjs movie.mp4 new-folder [dark|light] [all|clip|high]
import {chromium} from '@playwright/test'
import {resolve,join,extname} from 'node:path'
import {mkdir,access,readFile} from 'node:fs/promises'
import {setTimeout as sleep} from 'node:timers/promises'
const [source,target,style,coverage='high']=process.argv.slice(2)
if(!source||!target||style&&!['dark','light'].includes(style)||!['all','clip','high'].includes(coverage))
  throw Error('node scripts/offline.mjs 输入.mp4 新目录 [dark|light] [all|clip|high]')
await access(source)
await mkdir(resolve(target))
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--autoplay-policy=no-user-gesture-required']})
try{
  const page=await browser.newPage({locale:'zh-CN'})
  page.on('pageerror',e=>console.warn(e.message))
  await page.goto('http://127.0.0.1:8825/')
  await page.getByText('就绪',{exact:true}).first().waitFor()
  await page.locator('#picker').setInputFiles(resolve(source))
  await page.waitForFunction(()=>document.querySelector('#video').ended,null,{timeout:0})
  await page.waitForFunction(()=>document.querySelector('#asr').dataset.state==='done',null,{timeout:12000}).catch(()=>{})
  await sleep(2100)
  const download=async(id,base)=>{
    const p=page.waitForEvent('download',{timeout:0})
    await page.locator('#'+id).evaluate(el=>el.click())
    const item=await p
    const dest=join(target,base+extname(item.suggestedFilename()))
    await item.saveAs(dest)
    console.log(dest)
    return dest
  }
  const log=JSON.parse(await readFile(await download('export','observations'),'utf8'))
  console.log(log.segments.at(-1).processing)
  if(style){
    await page.locator('#review').evaluate(el=>el.click())
    await page.selectOption('#format',style)
    const points=page.locator('#cueList button')
    const n=Math.min(5,await points.count())
    for(let i=0;i<n;i++){
      await points.nth(i).click();await sleep(350);await download('still','still-'+(i+1))
    }
    await page.selectOption('#range',n?coverage:'all')
    await Promise.race([download('makeMovie','review'),page.waitForFunction(()=>
      /失败|超时|中断|无法|没有可用/.test(document.querySelector('#reviewStatus').textContent),null,{timeout:(log.duration+80)*2200})
      .then(()=>{throw Error('导出未完成，请在回放页检查片源')})])
  }
}finally{await browser.close()}

import {test,expect} from '@playwright/test'
import {execFileSync} from 'node:child_process'
import {mkdirSync} from 'node:fs'
import {openFile} from './helper.mjs'

async function ready(page){
  page.on('pageerror',e=>console.error('error',e.message))
  page.on('console',e=>{if(e.text().includes('Recorder setup:'))console.log(e.text().slice(0,220))})
  await page.setViewportSize({width:1334,height:745})
  await openFile(page)
  await page.click('#play')
  await page.waitForFunction(()=>document.querySelector('video').paused)
}
async function downloaded(page,op,stem){
  const event=page.waitForEvent('download',{timeout:13000})
  await op()
  const file=await event
  mkdirSync('.cache',{recursive:true})
  const path='.cache/'+stem+'.'+file.suggestedFilename().split('.').at(-1)
  await file.saveAs(path)
  const data=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','format=duration,size:stream=codec_type,width,height,codec_name','-of','json',path]))
  console.log(path,data)
  const video=data.streams.find(s=>s.codec_type==='video')
  expect(video).toBeTruthy()
  return {path,video,audio:data.streams.some(s=>s.codec_type==='audio')}
}
test('完整工作台包括视口以下面板、原声、录制暂停和独立下载',async({page})=>{
  await ready(page)
  await page.evaluate(()=>{navigator.mediaDevices.getDisplayMedia=()=>{throw Error('unexpected display capture')}})
  await page.click('#recordPage')
  await page.screenshot({path:'.cache/dialog.png'})
  await page.click('#startRecording')
  await expect(page.locator('#stopRecording')).toBeEnabled()
  await expect(page.locator('#stopRecording')).toBeVisible()
  await expect(page.locator('#signals')).toBeVisible()
  await page.click('#bigPlay')
  await page.waitForFunction(()=>document.querySelector('video').currentTime>1)
  await page.click('#pauseRecording')
  await expect(page.locator('#pauseRecording')).toHaveText('继续')
  await page.waitForTimeout(450)
  await page.click('#pauseRecording')
  await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight))
  await page.waitForFunction(()=>document.querySelector('video').currentTime>4.8)
  const result=await downloaded(page,()=>page.click('#stopRecording'),'workbench')
  expect(result.video.height).toBeGreaterThan(745)
  expect(result.audio).toBe(true)
  await expect(page.locator('#lastMovie')).toBeVisible()
  execFileSync('ffmpeg',['-v','error','-y','-i',result.path,'-ss','3.9','-frames:v','1','-vf','scale=1340:-2','.cache/movie.png'])
  const pcm=execFileSync('ffmpeg',['-v','error','-i',result.path,'-ac','1','-ar','16000','-f','s16le','pipe:1'])
  expect(pcm.some(n=>n>12)).toBeTruthy()
})

test('取消共享不启动录制，选择窗口后可从浏览器结束无声录制',async({page})=>{
  await ready(page)
  await page.evaluate(()=>{
    navigator.mediaDevices.getDisplayMedia=()=>Promise.reject(new DOMException('cancel','NotAllowedError'))
  })
  await page.click('#recordPage')
  await page.check('#captureDisplay')
  await page.click('#startRecording')
  await expect(page.locator('#notice')).toContainText('已取消')
  await expect(page.locator('#recordPage')).toBeVisible()
  // Substitute only the picker, never capture the host desktop in a test.
  await page.evaluate(()=>{
    navigator.mediaDevices.getDisplayMedia=async opts=>{
      window.options=opts
      const c=document.createElement('canvas')
      c.width=640;c.height=480
      const stream=c.captureStream(20)
      const timer=setInterval(()=>c.getContext('2d').drawImage(document.querySelector('#video'),0,0,640,480),50)
      window.endDisplay=()=>{
        clearInterval(timer)
        const track=stream.getVideoTracks()[0]
        track.stop()
        track.dispatchEvent(new Event('ended'))
      }
      return stream
    }
  })
  await page.click('#recordPage')
  await page.uncheck('#recordSound')
  await page.click('#startRecording')
  await expect(page.locator('#stopRecording')).toBeVisible()
  await page.click('#bigPlay')
  await page.waitForTimeout(1450)
  const result=await downloaded(page,()=>page.evaluate(()=>window.endDisplay()),'display')
  expect(result.audio).toBe(false)
  expect(result.video.width).toBe(640)
  expect(await page.evaluate(()=>window.options.audio)).toBe(false)
  await expect(page.locator('#recordPage')).toBeVisible()
})

import {expect} from '@playwright/test'
export const scene='web/demos/heart.mp4',complaint='tests/fixtures/complaint.mp4'
export async function home(page){
  await page.goto('/')
  await expect(page.locator('#health')).toHaveText('就绪',{timeout:15000})
}
export async function openFile(page,path=scene){
  await home(page)
  await page.setInputFiles('#picker',path)
  await expect(page.locator('#workspace')).toBeVisible()
}
export const menu=async(page,id)=>{await page.click('#more');await page.click(id)}
export const setting=async(page,id,on)=>{
  await page.click('#settings');await page.setChecked(id,on);await page.keyboard.press('Escape')
}
export const until=(page,seconds)=>page.waitForFunction(s=>document.querySelector('video').currentTime>s,seconds,{timeout:35000})
export const ended=async page=>{
  await page.waitForFunction(()=>document.querySelector('video').ended,null,{timeout:45000})
  await expect(page.locator('#asr')).toHaveAttribute('data-state','done',{timeout:12000})
}

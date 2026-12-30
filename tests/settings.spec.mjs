import {test,expect} from '@playwright/test'
import {openFile,complaint,ended} from './helper.mjs'
test.describe('英文界面',()=>{
  test.use({locale:'en-GB'})
  test('按浏览器语言显示英文，没有残留中文，说中文也用英文解释',async({page})=>{
    test.setTimeout(90000)
    const left=()=>page.evaluate(()=>{
      const out=[],skip='#speech .words,#captions,#quote,#evidenceQuote,[lang=zh],script,style'
      const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT)
      for(let n=walk.nextNode();n;n=walk.nextNode()){
        const el=n.nodeType===3?n.parentElement:n
        if(el.closest(skip))continue
        const all=n.nodeType===3?[n.data]:['title','aria-label','placeholder'].map(a=>n.getAttribute(a)||'')
        out.push(...all.filter(x=>/[\u3400-\u9fff]/.test(x)))
      }
      return out
    })
    await page.goto('/')
    await expect(page.locator('#brand h1')).toHaveText('Undersay')
    await expect(page).toHaveTitle('Undersay')
    await expect(page.locator('#health')).toHaveText('Ready',{timeout:15000})
    expect(await left()).toEqual([])
    const asked=page.waitForRequest('**/api/meaning')
    await page.setInputFiles('#picker',complaint)
    expect((await asked).postDataJSON().lang).toBe('en')
    await ended(page)
    await expect(page.locator('#speech .row').first()).toContainText(/[\u3400-\u9fff]/)
    await expect(page.locator('#fusedTags .resultName').first()).toHaveText(/^[A-Za-z' -]+$/)
    expect(await left()).toEqual([])
    await page.click('#more');await page.click('#review')
    await expect(page.locator('#journal h2')).toHaveText('Frame-by-frame replay')
  })
})
test('界面和分析语言分开设置，立即生效并在刷新后保留',async({page})=>{
  await openFile(page,complaint)
  await page.selectOption('#ui','en')
  await page.click('#settings')
  await expect(page.locator('#settingsPanel h2')).toHaveText('Settings')
  await page.click('[data-setting=lang] [value=zh]')
  await page.keyboard.press('Escape')
  await page.goto('/')
  await expect(page.locator('#health')).toHaveText('Ready',{timeout:15000})
  const asked=page.waitForRequest('**/api/meaning')
  await page.setInputFiles('#picker',complaint)
  expect((await asked).postDataJSON().lang).toBe('zh')
  await ended(page)
  await expect(page.locator('#fusedTags .resultName').first()).toHaveText(/[\u3400-\u9fff]/)
})
test('选厂商、填 Key：错的不保存，连上后整句由它再判断，断了就用本机结果',async({page})=>{
  test.setTimeout(80000)
  const state={active:'local',options:[{id:'openai',name:'OpenAI',keys:'https://platform.openai.com/api-keys',ready:false,model:null,models:[]}]}
  const sent=[]
  await page.route('**/api/provider',async route=>{
    const body=route.request().postDataJSON()
    if(body){
      sent.push(body)
      if(body.key==='bad-key-1234')return route.fulfill({status:400,json:{detail:'API Key 不对'}})
      state.active=body.id
      if(body.id==='openai')Object.assign(state.options[0],{ready:true,model:'m-1',models:['m-1','m-2']})
    }
    return route.fulfill({json:state})
  })
  let broken=false
  await page.route('**/api/refine',route=>broken?route.fulfill({status:502,json:{detail:'连接超时'}}):
    route.fulfill({json:{ok:true,outcome:'bad',event:'测试',point:'来自厂商的解释',manner:'direct',labels:[{label:'心寒',family:'sad'}],by:'OpenAI · m-1',ms:9}}))
  await openFile(page,complaint)
  await page.click('#run')
  await page.click('#settings')
  await page.selectOption('#vendor','openai')
  await page.fill('#apiKey','bad-key-1234');await page.click('#saveKey')
  await expect(page.locator('#keyState')).toHaveText('API Key 不对')
  await page.fill('#apiKey','good-key-1234');await page.click('#saveKey')
  await expect(page.locator('#keyState')).toHaveText('已连接')
  await expect(page.locator('#apiKey')).toHaveValue('')
  await expect(page.locator('#model')).toHaveValue('m-1')
  await page.keyboard.press('Escape')
  await page.setInputFiles('#picker',complaint);await ended(page)
  await expect(page.locator('#speech .row').first()).toContainText('心寒')
  broken=true
  await page.setInputFiles('#picker',complaint);await ended(page)
  await expect(page.locator('#speech .row').first().locator('.feelings i').first()).toBeVisible()
  await expect(page.locator('#speech')).not.toContainText('心寒')
  await page.click('#settings')
  await page.selectOption('#vendor','local')
  await expect(page.locator('#keyForm')).toBeHidden()
  expect(sent.at(-1)).toEqual({id:'local'})
})

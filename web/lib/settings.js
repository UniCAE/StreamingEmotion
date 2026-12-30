const store='undersay.settings'
const toggles=['withMic','saveTake','labels','hands','skeleton','skinOverlay','perf']
const get=k=>document.getElementById(k)
let saved={}
try{saved=JSON.parse(localStorage.getItem(store))||{}}catch{}
export const settings={ui:/^zh/i.test(navigator.language)?'zh':'en',lang:'auto',captions:true,...saved}
export const analysisLanguage=()=>settings.lang==='auto'?settings.ui:settings.lang
export function remember(key,value){
  settings[key]=value
  try{localStorage.setItem(store,JSON.stringify(settings))}catch{}
}
export function installSettings(change){
  for(const id of toggles){
    const box=get(id)
    if(typeof settings[id]==='boolean')box.checked=settings[id]
    box.addEventListener('change',()=>{remember(id,box.checked);change(id)})
  }
  const paint=()=>document.querySelectorAll('.segment').forEach(group=>{
    for(const b of group.children)b.setAttribute('aria-pressed',String(b.value===settings[group.dataset.setting]))
  })
  document.querySelectorAll('.segment button').forEach(b=>b.addEventListener('click',()=>{
    remember(b.parentElement.dataset.setting,b.value);paint();change(b.parentElement.dataset.setting)
  }))
  get('ui').value=settings.ui
  get('ui').onchange=()=>{remember('ui',get('ui').value);change('ui')}
  get('settings').onclick=()=>get('settingsPanel').showModal()
  paint()
}

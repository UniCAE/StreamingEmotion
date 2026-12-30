import {t as tr} from './i18n.js'
const $=id=>document.getElementById(id)
// Which model reads finished sentences. The key goes to the local service once and is never read back.
export const provider={active:'local',options:[]}
export const refining=()=>provider.active!=='local'
async function call(body){
  const r=await fetch('/api/provider',body?{method:'POST',headers:{'Content-Type':'application/json','X-Observe':'1'},body:JSON.stringify(body)}:{})
  const data=await r.json()
  if(!r.ok)throw Error(data.detail)
  Object.assign(provider,data)
}
export async function refine({text,who,history,lang},signal){
  const r=await fetch('/api/refine',{method:'POST',signal,headers:{'Content-Type':'application/json','X-Observe':'1'},
    body:JSON.stringify({text,lang,...(who?{who}:{}),history})})
  const data=await r.json()
  if(!r.ok)throw Error(data.detail)
  return data
}
let note=()=>{}
export const troubled=message=>note(message,true)
export async function installProvider(){
  const vendor=$('vendor')
  let message='',bad=false
  note=(text,wrong=false)=>{
    message=text;bad=wrong
    $('keyState').textContent=tr(text);$('keyState').hidden=!text;$('keyState').classList.toggle('wrong',bad)
  }
  const chosen=()=>provider.options.find(x=>x.id===vendor.value)
  function paint(){
    const now=vendor.value,v=chosen()
    vendor.replaceChildren(vendor.options[0],...provider.options.map(x=>new Option(x.name,x.id)))
    vendor.value=v?now:'local'
    $('keyForm').hidden=!v
    if(!v)return
    $('apiKey').value='';$('apiKey').placeholder=v.ready?'••••••••••••':''
    $('forgetKey').hidden=!v.ready||!v.keys
    $('keyLink').hidden=!v.keys||v.ready
    if(v.keys)$('keyLink').href=v.keys
    const models=v.models.length?v.models:v.model?[v.model]:[]
    $('modelRow').hidden=!v.ready||!models.length
    $('model').replaceChildren(...models.map(m=>new Option(m.split('/').at(-1),m)))
    $('model').value=v.model
  }
  async function send(body,done){
    note('正在连接…')
    for(const el of [vendor,$('saveKey'),$('model')])el.disabled=true
    try{await call(body);note(done)}
    catch(e){note(e.message,true)}
    for(const el of [vendor,$('saveKey'),$('model')])el.disabled=false
    paint()
  }
  vendor.onchange=()=>{
    paint();note('')
    const v=chosen()
    // Going back to this Mac, or to a vendor whose key is already saved, needs no further step.
    if(!v)send({id:'local'},'')
    else if(v.ready)send({id:v.id},'已连接')
    else $('apiKey').focus()
  }
  $('keyForm').onsubmit=e=>{
    e.preventDefault()
    const key=$('apiKey').value.trim()
    if(!key&&!chosen().ready)return $('apiKey').focus()
    send({id:vendor.value,...(key?{key}:{})},'已连接')
  }
  $('model').onchange=()=>send({id:vendor.value,model:$('model').value},'已连接')
  $('forgetKey').onclick=()=>send({id:vendor.value,forget:true},'已移除')
  // Leaving the dialog half way shows what is really in use the next time.
  $('settingsPanel').addEventListener('close',()=>{vendor.value=provider.active;$('apiKey').value='';paint();if(!bad)note('')})
  try{await call()}catch{}
  vendor.replaceChildren(vendor.options[0],...provider.options.map(x=>new Option(x.name,x.id)))
  vendor.value=provider.active;paint()
  return {repaint:()=>note(message,bad)}
}

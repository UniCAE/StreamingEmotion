import {askMeaning,manners} from './language.js'
import {analysisLanguage} from './settings.js'
import {t as tr} from './i18n.js'

const get=k=>document.getElementById(k)
const cases={
  zh:{A:['我把你借我的车刮了一道。','你可真会开车。'],B:['我刚带着外婆安安稳稳开了八百公里。','你可真会开车。']},
  en:{A:['I scratched the car you lent me.','You really know how to drive.'],B:['I just drove grandma eight hundred kilometres without a hitch.','You really know how to drive.']}}
// Lines alternate between two people, ending with the other person before this line.
export function dialogue(before,text){
  const lines=before.split('\n').map(x=>x.trim().slice(0,160)).filter(Boolean).slice(-6)
  return {text,who:'S1',history:lines.map((x,i)=>({text:x,who:(lines.length-i)%2?'S2':'S1'}))}
}
export function installLab(){
  const out=get('tryResult')
  let job=0
  const clear=()=>{job++;out.replaceChildren()}
  get('lab').onclick=()=>get('testLab').showModal()
  get('tryForm').oninput=clear
  for(const k of ['A','B'])get('example'+k).onclick=()=>{
    const [a,b]=cases[analysisLanguage()][k]
    clear();get('before').value=a;get('phrase').value=b;get('tryForm').requestSubmit()
  }
  get('tryForm').onsubmit=async e=>{
    e.preventDefault()
    const text=get('phrase').value.trim()
    if(!text)return
    const id=++job
    out.textContent=tr('正在理解这句话')
    try{
      const a=await askMeaning({...dialogue(get('before').value,text),lang:analysisLanguage()},AbortSignal.timeout(8000))
      if(id!==job)return
      if(!a.ok){out.textContent=tr('没有得到可靠的结果，换个说法再试');return}
      const head=document.createElement('div'),why=document.createElement('p'),foot=document.createElement('small')
      for(const x of a.labels){
        const el=document.createElement('b');el.className='resultName';el.dataset.family=x.family;el.textContent=x.label;head.append(el)
      }
      if(!a.labels.length)head.textContent=tr('没有流露明显情绪')
      why.textContent=a.point
      foot.textContent=[tr(manners[a.manner]),a.event,a.ms+' ms'].filter(Boolean).join(' · ')
      out.replaceChildren(head,why,foot)
    }catch(e){if(id===job)out.textContent=tr(e.name==='TimeoutError'?'本机语义模型没有及时返回':e.message)}
  }
}

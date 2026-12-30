import {$,time} from './draw.js'
import {settings} from './settings.js'
import {t as tr} from './i18n.js'
const pick=x=>typeof x==='string'?x:x?.[settings.ui]||x?.zh||''
// The clips are listed in /demos/list.json together with where they come from.
export function installDemos(open){
  let list=[],now=null
  function paint(){
    $('demos').hidden=!list.length
    $('demoList').replaceChildren(...list.map(d=>{
      const b=document.createElement('button'),box=document.createElement('span'),img=document.createElement('img'),len=document.createElement('time')
      const name=document.createElement('b'),look=document.createElement('small')
      b.className='demo';box.className='thumb';img.src='/demos/'+d.id+'.jpg';img.alt='';img.loading='lazy'
      len.textContent=time(d.seconds);name.textContent=pick(d.title);look.textContent=pick(d.look)
      box.append(img,len);b.append(box,name,look);b.onclick=()=>open({...d,title:pick(d.title)})
      return b
    }))
    if(now){note(now);$('filename').textContent=$('filename').title=pick(list.find(x=>x.id===now.id)?.title)}
  }
  function note(d){
    now=d
    $('demoNote').hidden=$('nextDemo').hidden=!d
    if(!d)return
    const lead=document.createElement('b'),text=document.createTextNode(pick(list.find(x=>x.id===d.id)?.look)),from=document.createElement('a')
    lead.textContent=tr('看点');from.textContent=pick(d.source)+' · '+tr(d.license);from.href=d.page;from.target='_blank';from.rel='noopener'
    $('demoNote').replaceChildren(lead,text,from)
  }
  $('nextDemo').onclick=()=>{const d=list[(list.findIndex(x=>x.id===now?.id)+1)%list.length];open({...d,title:pick(d.title)})}
  // Clips that may not be redistributed are fetched by scripts/demos.py, so some can be absent.
  const present=d=>fetch('/demos/'+d.id+'.mp4',{method:'HEAD'}).then(r=>r.ok)
  fetch('/demos/list.json').then(r=>r.ok?r.json():[])
    .then(async x=>{const has=await Promise.all(x.map(present));list=x.filter((_,i)=>has[i]);paint()}).catch(()=>{})
  return {note,paint}
}

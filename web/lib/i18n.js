import {settings,analysisLanguage} from './settings.js'
import {en,patterns} from './en.js'

// Chinese strings double as keys for observations and logs. They are translated only
// when shown, so records stay comparable between interface languages.
const breaks=/( · | \/ |、|，|；|\n| {2})/
const tidy={'、':', ','，':', ','；':'; '}
function english(s){
  if(!/[\u3400-\u9fff]/.test(s))return s
  if(en[s]!=null)return en[s]
  for(const [p,f] of patterns){const m=p.exec(s);if(m)return f(m,english)}
  const parts=s.split(breaks)
  return parts.length>1?parts.map(x=>tidy[x]??english(x)).join(''):s
}
export const t=s=>s==null?'':settings.ui==='en'?english(String(s)):String(s)
// Emotion words follow the analysis language, like the words the local model writes.
export const label=s=>analysisLanguage()==='en'?english(String(s)):String(s)
export const join=(mark='、')=>settings.ui==='en'?tidy[mark]:mark

const known=new Map()
const attrs=['title','aria-label','placeholder']
function write(node,attr,zh){
  if(!attr){const old=node.nodeType===3?node.data:node.textContent;if(old!==t(zh))node.nodeType===3?node.data=t(zh):node.textContent=t(zh)}
  else node.setAttribute(attr,t(zh))
}
function keep(node,attr,zh){
  if(!known.has(node))known.set(node,{})
  known.get(node)[attr]=zh
  write(node,attr,zh)
}
export function dual(el,attr,zh){keep(el,attr,zh)}
export function scan(root){
  const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT)
  for(let n=walk.currentNode;n;n=walk.nextNode()){
    if(n.nodeType===3){if(/[\u3400-\u9fff]/.test(n.data)&&!n.parentElement.closest('[lang=zh],script,style'))keep(n,'',n.data.trim())}
    else for(const a of attrs)if(/[\u3400-\u9fff]/.test(n.getAttribute?.(a)||''))keep(n,a,n.getAttribute(a))
  }
}
let scanned=false
export function localize(){
  document.documentElement.lang=settings.ui==='en'?'en':'zh-CN'
  document.title=t('观微')
  if(!scanned){scanned=true;scan(document.body);return}
  for(const [node,all] of known){
    if(!node.isConnected){known.delete(node);continue}
    for(const [attr,zh] of Object.entries(all))write(node,attr,zh)
  }
}

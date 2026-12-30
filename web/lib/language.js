import {tag,wordTags} from './affect.js'

export const manners={direct:'直说',irony:'反话',indirect:'委婉',joke:'玩笑',quote:'转述',fact:'陈述',question:'提问'}
const filler=/^(?:[嗯呃额啊哎诶唔]|那个|这个|然后|就是|um+|uh+|hmm+|like|so|well)+$/i
export const spoken=s=>s.replace(/[\s，,。.！!？?、；;…—-]/g,'')
export const empty=text=>{const s=spoken(text);return !s||filler.test(s)}

// The local model reads the sentence in its conversation. Words found in the
// transcript only stand in when no model is available.
export function readText(text,answer,{complete=true,waiting=false}={}){
  if(empty(text))return {tags:[],manner:null,point:'',event:'',quiet:true}
  if(answer?.ok){
    const {manner,point,event,outcome}=answer
    const tags=answer.labels.map(x=>tag(x.label,'语言',point,null,x.family))
    return {tags,manner,point,event,outcome,guard:manner==='quote'}
  }
  if(waiting)return {tags:[],manner:null,point:'',event:'',waiting:true}
  return {tags:wordTags(text,complete),manner:null,point:'',event:'',words:true}
}

export async function askMeaning({text,who,history,lang},signal){
  const response=await fetch('/api/meaning',{method:'POST',signal,
    headers:{'Content-Type':'application/json','X-Observe':'1'},
    body:JSON.stringify({text,lang,...(who?{who}:{}),history})})
  if(!response.ok)throw Error('本机语义模型未返回')
  return response.json()
}

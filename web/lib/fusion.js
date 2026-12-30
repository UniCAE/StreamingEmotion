import {prosody,faceSummary} from './prosody.js'
import {Sounds,Wordless,maybeSigh,falling,written,misheard,interjection,plainSigh} from './sounds.js'
import {readText,askMeaning,empty} from './language.js'
import {combine} from './synthesis.js'
import {refining,refine,troubled} from './provider.js'

// One ASR endpoint may contain several sentences. Use the timestamps of
// received text deltas, and fall back to relative position for bundled revisions.
export function clauses(text,start,end,words=[]){
  const parts=text.match(/[^。？！!?]+[。？！!?]*|[。？！!?]+/g)??[]
  if(parts.length<2 || end-start<1.5)return [{text,start,t:end}]
  const tail=words.map(w=>w.text).join('')
  const offset=tail.endsWith(text)?tail.length-text.length:-1
  let index=0,from=start
  return parts.map((part,i)=>{
    index+=part.length
    let boundary=start+(end-start)*index/text.length
    if(offset>=0){
      let cursor=0
      const hit=words.find(w=>(cursor+=w.text.length)>=index+offset)
      if(hit && hit.t>from+.25 && hit.t<end-.2)boundary=hit.t
    }
    const t=i===parts.length-1?end:Math.min(end,Math.max(from,boundary))
    const item={text:part.trim(),start:from,t}
    from=t
    return item
  }).filter(x=>x.text)
}

// Six turns and ninety seconds of conversation go with each sentence.
export function recall(turns,start,limit=6,seconds=90){
  return turns.filter(x=>x.text&&start-x.t<seconds).slice(-limit)
    .map(x=>({text:x.text.slice(-120),...(x.who?{who:x.who}:{})}))
}
const speaker=job=>job.attached?.origin?.speaker?'S'+job.attached.origin.speaker:null

export class Dialogue{
  constructor({enabled,local=true,history,save,render,body,lang=()=>'zh',solo=()=>false}){
    this.solo=solo;this.local=local
    this.body=body;this.enabled=enabled;this.history=history;this.save=save;this.render=render;this.lang=lang
    this.faces=[];this.brief=[];this.waves=[];this.turns=[];this.working=false;this.queue=[];this.part=0;this.latest=null
    this.sounds=new Sounds();this.wordless=new Wordless();this.moments=[]
    this.lastSent=-10;this.lastFace=-10;this.saving=Promise.resolve();this.open=[]
  }
  // When the same record carries on, finished sentences still waiting for a model are kept as they stand.
  close(keep=false){
    const left=keep?[...this.open,...[this.now,...this.queue].filter(x=>x?.final).map(job=>({job,answer:null}))]:[]
    for(const {job,answer} of left)this.deliver(job,answer,true)
    this.closed=true;this.controller?.abort();this.queue=[];this.open=[];this.now=null
  }
  face(f,t,count,events=[],tags=[]){
    if(events.length)this.brief=this.brief.filter(x=>x.start>t-15).concat(events)
    if(t-this.lastFace<.075 || !f)return
    this.lastFace=t
    this.faces=this.faces.filter(x=>x.t>t-15)
    this.faces.push({t,tags,id:f.id,multi:count>1,brow:f.tension?.browEye,press:f.tension?.pressed,
      smile:f.values.smile>.36,expression:f.expression?.stable?f.expression.label:null,
      crease:f.texture?.regions.some(x=>x.key==='glabella'&&x.change==='增强')})
  }
  sound(message){
    const event=this.sounds.add(message)
    // A sound inside a sentence is evidence for that sentence. On its own it is a
    // moment worth keeping even though nobody said a word.
    if(message.done&&written[event.kind]&&!event.kept){
      event.kept=true
      setTimeout(()=>!this.closed&&!event.breath&&this.settle(event),450)
    }
  }
  // Every 80 ms of the microphone. Only with one person at a camera: a film has music.
  meter(row){
    const found=this.wordless.push(row)
    // Words for this moment may still be on their way.
    if(found&&this.solo())setTimeout(()=>!this.closed&&this.voiced(found),450)
  }
  voiced(found){
    const {start,end}=found,peak=(start+end)/2
    const heard=x=>x&&x.text&&x.start<end+.3&&x.t>start-.2
    if(heard(this.latest)||this.turns.some(heard)||this.sounds.within(start-1,end+1).length)return
    this.commit('sigh',start,Math.max(end,start+.6),written.sigh,'唉……（长长地叹了口气）',[{kind:'sigh',score:this.low(start,end)?.6:.38,peak,start}])
  }
  // An unhappy face at the same moment settles it.
  low(start,end){
    return this.faces.some(x=>x.t>start-.6&&x.t<end+.9&&x.tags?.some(q=>['sad','disgust','anger'].includes(q.family)&&!q.hint))
  }
  settle(event){
    // Film noise can resemble a breath. One person at a camera is a much cleaner source.
    if(event.score<(event.kind==='sigh'?this.solo()?.34:.45:.6))return
    const inside=x=>x&&x.text&&!x.moment&&x.start-.15<=event.peak&&x.t-.3>=event.peak
    if(inside(this.latest)||this.turns.some(inside))return
    const words=event.kind==='sigh'?'唉……（长长地叹了口气）':null
    this.commit(event.kind,event.start,Math.max(event.at,event.start+.6),written[event.kind],words,[event])
  }
  // Something shown without words: a sound, or an expression held in silence.
  commit(kind,start,t,text,ask=null,sounds=[],gesture=null){
    // Without breath or an unhappy face it stays a guess, and the language model is not asked.
    if(kind==='sigh'&&!sounds.some(x=>x.score>=.42))text=maybeSigh,ask=null
    if(this.closed||this.moments.some(x=>x.kind===kind&&start-x.t<(kind==='face'?4:1.2)))return
    this.moments=[...this.moments,{kind,t}].slice(-8)
    const job={id:'m'+kind+start.toFixed(2),moment:kind,text,ask,start,t,final:true,sounds,gesture,attached:this.trace?.(start,t),created:performance.now()}
    job.history=recall(this.turns,start);job.before=this.turns.at(-1)&&start-this.turns.at(-1).t<20?this.turns.at(-1).result:null
    if(kind!=='face')this.turns=[...this.turns,job].slice(-12)
    if(!ask||!this.enabled)return this.deliver(job,null,true)
    this.queue=this.queue.filter(q=>q.final);this.queue.push(job);this.pump()
  }
  wave(data){
    this.waves=this.waves.filter(x=>x.t>data.t-15)
    this.waves.push(data)
    if(this.latest && !this.latest.final && this.current && data.t<=this.latest.t+.05)
      this.deliver(this.latest,this.current.semantic,false)
  }
  read(text,start,t,final,words=[]){
    const split=clauses(text,start,t,words)
    if(!final){
      const part=split.at(-1)
      this.submit(part.text,part.start,part.t,false,split.slice(0,-1))
      return
    }
    for(const part of split)this.submit(part.text,part.start,part.t,true)
  }
  // How a line was said changes what it means, so the model gets it as a stage direction:
  // "I'm fine" while crying is not "I'm fine". Only clear sounds and faces are passed on.
  stage(job,near){
    const {text,start,t}=job
    const loud=(kind,least)=>near.some(x=>x.kind===kind&&x.score>=least)
    if(loud('cry',.75))return '（一边哭一边说）'+text
    if(loud('laugh',.8))return '（大笑着说）'+text
    if(/^[哎唉诶]/.test(text)&&loud('sigh',.34))return '唉（叹气），'+text.replace(/^[哎唉诶][\s，,]*/,'')
    if(loud('sigh',.62))return '（叹着气说）'+text
    const face=this.linked(job)
    if(!face)return null
    const frames=(job.attached?.faces||this.faces).filter(x=>x.t>=start&&x.t<=t)
    for(const [family,how] of [['disgust','一脸嫌弃地'],['joy','笑着'],['anger','皱着眉'],['sad','垮着脸']])
      if(frames.length>4&&frames.filter(x=>x.tags?.some(q=>q.family===family&&q.firm)).length>frames.length*.5)return '（'+how+'说）'+text
    return null
  }
  // In front of a camera with one face in view, the voice is that person's.
  linked(job,visual=faceSummary(job.attached?.faces||this.faces,Math.max(job.start,job.t-5),job.t,[])){
    const origin=job.attached?.origin
    return !!job.moment||!origin||visual.usable&&this.solo()||origin.person!=null&&visual.id===origin.person
  }
  submit(text,start,t,final,lead=[]){
    const alone=interjection(text)||this.lang()==='zh'&&misheard(text)
    // The recogniser may place a lone syllable up to a second away from the sound itself.
    const near=this.sounds.within(start-(alone?1.3:.3),t+(alone?.5:0))
    const sigh=near.some(x=>x.kind==='sigh')||alone&&falling(this.wordless.rows.filter(x=>x.t>start-.5&&x.t<t&&x.db>-48))>=3||alone&&this.low(start,t)
    // The recogniser writes most sighs as 哎, which reads like a plain "hey".
    if(alone&&(plainSigh(text)||sigh)){
      if(final){this.part++;this.latest=null;this.commit('sigh',start,t,written.sigh,'唉……（长长地叹了口气）',near.length?near:[{kind:'sigh',score:plainSigh(text)||this.low(start,t)?.5:.38,peak:start}])}
      return
    }
    const attached=this.trace?.(start,t)
    const job={id:this.part,text:text.slice(-155),start,t,final,attached,created:performance.now()}
    job.ask=this.stage(job,near)
    job.who=speaker(job)
    job.history=recall([...this.turns,...lead.map(x=>({...x,who:job.who}))],start)
    this.latest=job
    job.before=this.turns.at(-1)?.result
    if(final){this.part++;this.turns=[...this.turns,job].slice(-12)}
    const old=this.current
    // A growing sentence keeps its last reading until the next one arrives, unless a
    // word that can turn the meaning has been added.
    const reuse=this.enabled && old?.id===job.id && old.semantic?.ok && text.startsWith(old.text) &&
      text.length-old.text.length<12 && !/[但却没不别无]|\b(?:but|not|no|never)\b/i.test(text.slice(old.text.length))
    const skip=!this.enabled||empty(text)
    this.deliver(job,reuse?old.semantic:null,skip)
    if(skip)return
    if(!final && (text.length<4 || t-this.lastSent<.46))return
    this.lastSent=t
    this.queue=this.queue.filter(q=>q.final)
    this.queue.push(job)
    this.pump()
  }
  deliver(job,answer,commit,settling=false){
    const {id,start,t,text,final,history,who}=job
    const a=job.attached
    const origin=a?.origin
    const visual=faceSummary(a?.faces||this.faces,Math.max(start,t-5),t,a?.brief||this.brief)
    const linked=this.linked(job,visual)
    const face=linked?visual:{cues:[origin.reason],usable:false}
    const audio={...prosody(a?.audio||this.history(),this.waves,start,t,job.moment?'':text),sounds:job.sounds||this.sounds.within(start-.3,t)}
    const body=linked?(a?.body||this.body?.summary(start,t,face))??{usable:false,cues:[]}:{usable:false,cues:[]}
    const language=readText(job.moment&&!answer?'':text,answer,{complete:final,waiting:this.enabled&&!commit&&!settling})
    if(job.moment)Object.assign(language,{manner:null,guard:false})
    const result={id,start,end:t,text,who,history,face,body,language,audio,semantic:answer,moment:job.moment,...combine({language,face,body,audio,before:job.before,moment:job.moment,gesture:job.gesture}),
      motion:linked?a?.motion:[],origin,words:a?.tokens,asrAt:a?.at,
      interpretMs:Math.round(performance.now()-job.created),final:final&&commit,settling}
    job.result=result
    const current=this.latest===job||job.moment
    if(current&&!(job.moment&&this.current&&this.current.end>t+.4))this.current=result
    // An expression that has faded by now would leave an empty line.
    if(result.final&&!(job.moment==='face'&&!result.tags.some(x=>!x.hint)))this.save(result)
    if(current)this.render(result)
  }
  // The local reading shows at once. A chosen vendor then reads the finished sentence, and
  // what it says is what goes on record. If it fails or is slow, the local reading stays.
  settleWith(job,answer){
    this.deliver(job,answer,false,true)
    const wait={job,answer}
    this.open.push(wait)
    const second=(async()=>{
      try{
        const better=await refine({...job,text:(job.ask||job.text).slice(0,190),lang:this.lang()},AbortSignal.timeout(9000))
        return better.ok?better:answer
      }catch(e){if(e.name!=='TimeoutError')troubled(e.message);return answer}
    })()
    this.saving=this.saving.then(async()=>{const best=await second;if(this.closed)return;this.open=this.open.filter(x=>x!==wait);this.deliver(job,best,true)})
  }
  async pump(){
    if(this.working||this.closed)return
    this.working=true
    while(this.queue.length&&!this.closed){
      const job=this.now=this.queue.shift()
      if(!this.local){this.now=null;if(job.final)this.settleWith(job,null);continue}
      const controller=this.controller=new AbortController()
      const timeout=setTimeout(()=>controller.abort(),3500)
      let answer=null
      try{answer=await askMeaning({...job,text:(job.ask||job.text).slice(0,190),lang:this.lang()},controller.signal)}
      catch{}finally{clearTimeout(timeout)}
      if(this.closed)return
      this.now=null
      if(job.final&&refining())this.settleWith(job,answer)
      else if(this.latest===job||job.final)this.deliver(job,answer,true)
      // Do not let an earlier hypothesis replace an ASR revision. A stable prefix can
      // still inform the live preview while the longer transcript is being interpreted.
      else if(answer&&this.latest?.id===job.id&&!this.latest.final&&this.latest.text.startsWith(job.text)
        &&this.latest.t-job.t<.8)this.deliver(this.latest,answer,false)
    }
    this.working=false
  }
}

import {tag} from './affect.js'
// Sighs, laughter, sobs and gasps come from the sound classifier on this Mac, because
// the transcript drops them: a lone 唉 usually comes back as no text at all.
export const soundNames={sigh:'叹气',laugh:'笑声',cry:'抽泣',gasp:'倒吸气'}
export const maybeSigh='（像在叹气）'
export const written={sigh:'（叹气）',laugh:'（笑）',cry:'（抽泣）'}
const said={sigh:'叹了口气',laugh:'笑出声',cry:'声音里带着抽泣',gasp:'倒吸了一口气'}
const good=turn=>turn&&(turn.language?.outcome==='good'||turn.tags?.some(x=>x.family==='joy'&&!x.hint)&&
  !turn.tags.some(x=>['sad','anger'].includes(x.family)))

// The same sigh can be weariness or relief. What was just said decides.
export function soundTag(event,before=null){
  if(!event)return null
  const {kind,score}=event,firm=score>=(kind==='sigh'?.42:.6)
  const [word,family]=kind==='sigh'?good(before)?['松了口气','joy']:['无奈','sad']:
    {laugh:['开心','joy'],cry:['难过','sad'],gasp:['惊讶','surprise']}[kind]||[]
  if(!word)return null
  return {...tag(word,'原声',said[kind],null,family),kind,firm:firm&&kind!=='gasp'}
}
const rank={cry:3,sigh:2,laugh:2,gasp:1}
// A voiced 唉 has little breath in it and the recogniser drops nine in ten. What is left
// is its shape: one sound, long enough, sliding down, with nothing said around it.
export function falling(rows){
  const tones=rows.filter(x=>x.hz>=70&&x.hz<=430).map(x=>({t:x.t,y:12*Math.log2(x.hz/100)}))
  if(tones.length<3||rows.at(-1).t-rows[0].t<.31)return 0
  // Halved or doubled readings are common at the edges, so compare with the median neighbourhood.
  const mid=[...tones].sort((a,b)=>a.y-b.y)[tones.length>>1].y
  const kept=tones.filter(x=>Math.abs(x.y-mid)<8)
  if(kept.length<3||kept.length<tones.length*.7)return 0
  const n=kept.length,mt=kept.reduce((s,x)=>s+x.t,0)/n,my=kept.reduce((s,x)=>s+x.y,0)/n
  const stt=kept.reduce((s,x)=>s+(x.t-mt)**2,0),sty=kept.reduce((s,x)=>s+(x.t-mt)*(x.y-my),0),syy=kept.reduce((s,x)=>s+(x.y-my)**2,0)
  const slope=sty/stt,drop=-slope*(kept.at(-1).t-kept[0].t)
  // It must slide rather than wobble, and a clipped fourth-tone word such as 对 falls twice as fast.
  return sty*sty/(stt*syy+1e-9)<.55||-slope>26?0:drop
}
export class Wordless{
  rows=[];run=[]
  push(row){
    this.rows=this.rows.filter(x=>x.t>row.t-10);this.rows.push(row)
    const floor=[...this.rows].sort((a,b)=>a.db-b.db)[Math.floor(this.rows.length*.2)].db
    if(row.db>Math.max(-48,Math.min(floor+10,-26))){
      if(!this.run.length)this.quiet=row.t-(this.last??-9)
      this.last=row.t;this.run.push(row)
      return null
    }
    if(!this.run.length||row.t-this.last<.6)return null
    const run=this.run;this.run=[]
    const start=run[0].t-.08,end=run.at(-1).t
    return this.quiet>.5&&end-start<2.6&&falling(run)>=3?{start,end}:null
  }
}
export class Sounds{
  events=[]
  add(m){
    const old=this.events.find(x=>x.id===m.id)
    if(old)Object.assign(old,m)
    else{
      this.events=this.events.filter(x=>x.t>m.t-90)
      // Several breaths in a few seconds are panting, not a string of sighs.
      const near=this.events.filter(x=>['sigh','gasp'].includes(x.kind)&&Math.abs(x.peak-m.peak)<7)
      const breath=['sigh','gasp'].includes(m.kind)&&near.filter(x=>Math.abs(x.peak-m.peak)>.9).length>=2
      this.events.push({...m,breath})
      if(breath)for(const x of near)x.breath=true
    }
    return old||this.events.at(-1)
  }
  within(a,b){return this.events.filter(x=>!x.breath&&x.peak>=a&&x.peak<=b)}
  at(t){
    return this.within(t-3.5,t+.3).sort((a,b)=>rank[b.kind]-rank[a.kind]||b.peak-a.peak)[0]
  }
}
export const interjection=text=>/^[\s，,。.！!…]*(?:[唉哎诶嗐嗨欸]|ai|hai|sigh)+[\s，,。.！!…]*$/i.test(text)
// In a Chinese conversation the recogniser also writes a lone 唉 as one of these.
export const misheard=text=>/^\W*(?:hi|eh|uh|i)\W*$/i.test(text)
export const plainSigh=text=>/^[\s，,。.！!…]*[唉嗐]+[\s，,。.！!…]*$/.test(text)

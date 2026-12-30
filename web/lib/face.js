import {tag} from './affect.js'
// What a face shows on its own, without words. Each feeling adds up two independent
// readings: measured muscle movement and the expression model. Neither has to pass a
// hard limit alone, so a faint frown with a matching model reading still counts.
const ramp=(x,a,b)=>Math.max(0,Math.min(1,((x||0)-a)/(b-a)))
const model={anger:0,disgust:1,tense:2,joy:3,sad:5,surprise:6}
const NEUTRAL=4

export function muscles(v,{aside=0,tilt=0}={}){
  const calm=1-ramp(v.smile,.12,.35)
  const down=ramp(v.down,.14,.42)*calm,pout=ramp(v.chin,.25,.6)*calm
  const brow=ramp(v.frown,.12,.42),narrow=ramp(v.squint,.42,.7)
  const nose=ramp(v.wrinkle,.1,.32),lip=ramp(v.raiseLip,.2,.5)*calm
  const press=ramp(v.press,.18,.45)*calm,lift=ramp(v.raise,.2,.6)
  const cold=Math.max(ramp(aside,.18,.42),narrow,ramp(Math.abs(tilt),9,20)*.7)
  return {
    joy:ramp(v.smile,.22,.55),
    sad:Math.max(down*(.75+.25*lift),.55*pout+.45*down,.5*lift*calm),
    disgust:Math.max(nose,lip*.9,down*cold*.85),
    anger:Math.max(brow*Math.max(press,narrow,.45),press*.6),
    tense:Math.max(brow*.6*lift,press*lift),
    surprise:Math.max(ramp(v.wide,.12,.36)*Math.max(lift,.4),lift*ramp(v.jaw,.12,.4),.55*ramp(v.jaw,.35,.7)),
  }
}
const said={
  joy:v=>v.squint>.4||v.cheekRaise>.15?'嘴角上扬，眼角收紧':'嘴角上扬',
  sad:v=>[v.down>.2&&'嘴角下压',v.chin>.35&&'下唇上推',v.raise>.35&&'眉头上抬'],
  disgust:(v,s)=>[v.wrinkle>.18&&'皱鼻',v.raiseLip>.3&&'上唇抬起',v.down>.2&&'嘴角下压',v.squint>.5&&'眯眼',s.aside>.25&&'侧视'],
  anger:v=>[v.frown>.2&&'眉间收紧',v.press>.25&&'双唇抿紧',v.squint>.5&&'眯眼'],
  tense:v=>[v.frown>.2&&'眉间收紧',v.raise>.35&&'眉头上抬',v.press>.25&&'双唇抿紧'],
  surprise:v=>[v.raise>.35&&'提眉',v.wide>.18&&'睁眼',v.jaw>.16&&'张口'],
}
const modelName={anger:'愤怒',disgust:'嫌恶',tense:'害怕',joy:'愉快',sad:'悲伤',surprise:'惊讶'}
const word={joy:'笑意',sad:'不开心',disgust:'嫌弃',anger:'不满',tense:'紧张',surprise:'惊讶'}

// One reader per face. Scores rise in about a third of a second and fall slower, and a
// feeling that is already shown needs less evidence to stay than a new one to appear.
export class FaceReader{
  constructor(){this.reset()}
  reset(){this.id=null;this.t=null;this.s={};this.on={};this.out=null;this.since=null}
  update(face,t){
    if(!face?.values||this.t!=null&&(t<=this.t-.001||t-this.t>.7)||face.id!==this.id)this.reset()
    if(!face?.values)return null
    const dt=this.t==null?.05:Math.max(0,t-this.t)
    if(dt===0)return this.out
    this.id=face.id;this.t=t
    const v=face.values.blink>.62?{...face.values,squint:0}:face.values,p=face.expression?.p
    // A turned head distorts the mouth corners and brows first. A smile still reads from further round.
    const yaw=Math.abs(face.yaw),near=1-ramp(yaw,.24,.42),wide=1-ramp(yaw,.34,.56)
    const tilted=Math.abs(face.roll)>36,shut=v.blink>.62
    const side={aside:Math.abs(face.horizontal||0),tilt:face.roll||0}
    const m=muscles(v,side),talk=ramp(face.movement,.05,.16)
    const seen={}
    for(const k of Object.keys(model)){
      const q=p?ramp(p[model[k]],.22,.78):0
      // Talking moves the mouth, so mouth-based readings weigh less while the jaw moves.
      const a=m[k]*(k==='joy'||k==='surprise'?1-.35*talk:1-.5*talk)
      // Agreement adds up. Either side alone needs to be strong.
      const front=k==='joy'?wide:near
      const now=tilted||front<=0?0:(1-(1-.72*a)*(1-.66*q))*(.55+.45*front)*(shut?.8:1)
      // Two clear readings that agree need less time, so a half-second smile is not lost.
      const old=this.s[k]??0,both=Math.min(a,q),rate=now>old?.3+.25*talk-.2*both*both:.55
      this.s[k]=old+(now-old)*(1-Math.exp(-dt/rate))
      seen[k]={a,q}
      const need=this.on[k]?.4:.58
      this.on[k]=this.s[k]>=need?{since:this.on[k]?.since??t}:null
    }
    const neutral=p?p[NEUTRAL]:0
    const list=Object.keys(model).filter(k=>this.on[k]).sort((a,b)=>this.s[b]-this.s[a]).slice(0,2)
      .filter((k,i,l)=>i===0||this.s[k]>this.s[l[0]]*.8)
    // Sad and disgusted faces share the pulled-down mouth. When the model is split between
    // the two, say both instead of hiding the runner-up.
    const low=['sad','disgust','anger']
    if(list.length===1&&low.includes(list[0])){
      const next=low.filter(k=>k!==list[0]).sort((a,b)=>this.s[b]-this.s[a])[0]
      if(this.s[next]>.27&&seen[next].q>.2)list.push(next)
    }
    const tags=list.map((k,i)=>{
        const parts=said[k](v,side),text=(Array.isArray(parts)?parts.filter(Boolean).slice(0,3).join('、'):parts)
        const {a,q}=seen[k],both=a>.35&&q>.25
        const x=tag(word[k],'面部',[text,q>.25&&'表情模型偏'+modelName[k]].filter(Boolean).join('，')||'表情模型偏'+modelName[k],null,k)
        // Held for over half a second with both readings in agreement, a face is a finding.
        return {...x,strength:+this.s[k].toFixed(2),firm:both&&this.s[k]>.68&&t-(this.on[k]?.since??t)>.5}
      })
    if(tags[1])tags[1].firm=tags[0].firm
    // An expression held in silence is worth a line in the record, once.
    const key=tags.map(x=>x.label).join()
    if(!tags.length||talk>.5)this.since=null
    else if(!this.since||this.since.family!==tags[0].family)this.since={t,family:tags[0].family,told:false}
    const held=this.since&&!this.since.told&&t-this.since.t>1.1?this.since:null
    return this.out={t,id:face.id,key,held,tags,neutral,scores:{...this.s},talk}
  }
}

import {familyOf,labelKey,tag} from './affect.js'
import {soundTag} from './sounds.js'
export const channels={face:'表情',body:'动作',voice:'语气',language:'语言'}
const nameForTone={愤怒:'愤怒语气',悲伤:'低沉悲伤的语气',害怕:'不安语气',愉快:'轻快语气',惊讶:'惊讶语气',嫌恶:'嫌恶语气'}
const has=(items,key)=>items.some(x=>x.family===key)
const clue=(channel,text,role='直接')=>({channel,role,text})
export function attachEvidence(item,evidence){
  const seen=new Set()
  const signals=evidence.filter(x=>{
    if(!x?.text||seen.has(x.channel))return false
    seen.add(x.channel);return true
  })
  // One silent channel is a hint, unless that channel is already clear by itself: a face
  // where muscles and model agree for a while, or an unmistakable sigh.
  const hint=!item.firm&&!seen.has('language')&&signals.filter(x=>x.role==='直接').length<2
  return {...item,signals,hint,source:signals.map(x=>channels[x.channel]).join(' + '),
    evidence:signals.map(x=>channels[x.channel]+' · '+x.text).join(' / ')}
}
export function vocalTag(audio){
  const tone=audio?.tone,label=nameForTone[tone?.name]
  if(!label||!tone.stable||tone.score<.78||!audio.voiced)return null
  const pos=tag(tone.name,'','')
  return attachEvidence(tag(label,'原声','',[pos.valence,pos.arousal]),
    [clue('voice',['连续声段偏'+tone.name,...audio.cues].join('，'))])
}
function disagreement(tags,visual,tone,mood){
  const heard=tone&&mood?'语气偏'+tone:''
  const face=visual.tags?.find(x=>x.firm)
  if(has(tags,'joy')&&!tags.some(x=>['anger','sad'].includes(x.family))){
    if(['disgust','anger','sad'].includes(face?.family))return ['话是好话，但脸上是'+face.label,'可能是勉强，也可能是反话']
    if(['anger','sad','disgust'].includes(mood))return ['话是好话，但'+heard,'也可能是反话']
    if(visual.label==='愤怒'||visual.brow&&visual.pressed)return ['话是好话，但眉眼收紧','也可能是反话']
  }
  if(has(tags,'anger')&&(visual.smile||mood==='joy'))
    return ['话说得重，但'+(visual.smile?'带着笑意':heard),'也可能是玩笑']
  if(has(tags,'sad')&&!has(tags,'joy')&&(visual.smile||mood==='joy'))
    return ['话里有失落，但'+(visual.smile?'带着笑意':heard),'可能在掩饰']
  return null
}
// Words decide which feeling is named. Face, voice and movement support it, disagree
// with it, or stand as a hint when the words are plain.
export function combine({language,face,body,audio,before,moment,gesture}){
  if(language.guard)return {tags:[],conflict:null}
  const visual=face?.usable?face:{}
  const tone=audio?.tone?.stable?audio.tone.name:null,mood=familyOf(tone)
  const tension=visual.brow||visual.pressed||visual.cluster
  const moving=body?.usable&&body.brisk&&!(face?.usable===false&&face?.cues?.length)
  const seen=visual.tags||[]
  const items=language.tags.map(item=>{
    const key=item.family
    // Nobody spoke: the model only judged what a sigh means here, the evidence is the sigh.
    if(moment){
      const twin=seen.find(x=>x.family===key||key==='sad'&&['disgust','anger'].includes(x.family))
      return attachEvidence({...item,firm:true},[clue('voice',soundTag(audio.sounds?.[0],before)?.evidence||item.evidence),...(twin?[clue('face',twin.evidence)]:[])])
    }
    const cues=[clue('language',item.evidence)]
    const match=key&&seen.find(x=>x.family===key)
    if(match)cues.push(clue('face',match.evidence))
    else if(key==='joy'&&visual.smile)cues.push(clue('face','嘴角持续上扬'))
    else if(tension&&['anger','tense'].includes(key))
      cues.push(clue('face',visual.cues.filter(x=>!/偏|嘴角/.test(x)).slice(0,2).join('，')||'眉眼收紧','辅助'))
    else if(key&&familyOf(visual.label)===key)cues.push(clue('face','表情模型偏'+visual.label,'辅助'))
    const active=['anger','surprise','joy','tense'].includes(key)
    const noise=audio?.sounds?.map(x=>soundTag(x)).find(x=>x&&(x.family===key||x.kind==='sigh'&&['sad','anger','tense'].includes(key)))
    if(noise)cues.push(clue('voice',noise.evidence))
    else if(key&&mood===key)cues.push(clue('voice',['连续声段偏'+tone,...audio.cues].join('，')))
    else if(active&&audio?.force&&(!mood||mood===key))
      cues.push(clue('voice',audio.cues.join('，')||'重读伴音高变化','辅助'))
    else if(key==='sad'&&audio?.gain<=-5&&audio.shift<=-2.5)
      cues.push(clue('voice','音量放轻，音调降低','辅助'))
    if(moving&&active&&cues.length>1&&(key!=='joy'||body.expansion))
      cues.push(clue('body',body.cues.filter(x=>/快速|举起|展开|抬手/.test(x)).join('，')||'手臂快速移动','辅助'))
    return attachEvidence(item,cues)
  })
  if(items.length)return {tags:items,conflict:disagreement(items,visual,tone,mood)}
  return {tags:nonverbal(seen,body,audio,before,gesture),conflict:null}
}
function nonverbal(seen,body,audio,before,gesture){
  const out=seen.map(x=>attachEvidence(x,[clue('face',x.evidence)]))
  if(gesture?.tag)out.unshift(attachEvidence(gesture.tag,[clue('body',gesture.text)]))
  const voice=vocalTag(audio)
  const same=voice?.family?out.findIndex(x=>x.family===voice.family):-1
  const event=audio?.sounds?.at(-1),noise=soundTag(event,before)
  if(noise){
    const cue=clue('voice',noise.evidence)
    const twin=out.findIndex(x=>x.family===noise.family||noise.kind==='sigh'&&['disgust','anger'].includes(x.family)&&noise.family==='sad')
    if(twin>=0)out[twin]=attachEvidence(out[twin],[cue,...out[twin].signals])
    else out.unshift(attachEvidence(noise,[cue]))
  }
  if(same>=0)out[same]=attachEvidence(out[same],[...out[same].signals,...voice.signals])
  else if(voice&&!noise)out.push(voice)
  // A smile with a large, fast arm expansion adds activation. Movement alone names nothing.
  if(body?.usable&&body.brisk&&body.expansion){
    const smile=out.find(x=>x.label==='笑意')
    if(smile&&(!voice||voice.family==='joy'))out.unshift(attachEvidence(
      tag('兴奋感','','',[.76,.78]),[...smile.signals,clue('body','双臂展开或举起，伴快速动作','辅助')]))
  }
  return out
}
export const liveSignals=nonverbal
export function mergeCurrent(turn,local){
  const merged=[...(turn?.tags||[])]
  const spoken=merged.length&&merged.some(x=>!x.hint)
  for(const item of local){
    if(merged.some(x=>labelKey(x.label)===labelKey(item.label)||x.family&&x.family===item.family))continue
    if(spoken&&item.hint)continue
    merged.push(item)
  }
  return merged
}

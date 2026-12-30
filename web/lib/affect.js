import {clamp} from './signals.js'

// Local seed words supply rough plotting coordinates, not a list of permitted labels.
// A model reading, explicit self-description or operator mark may introduce a new name.
const seeds=[
  [.82,.48,'开心 高兴 快乐 喜悦 欣喜 愉快 happy joyful glad delighted'],
  [.87,.83,'兴奋 激动 狂喜 雀跃 振奋 兴高采烈 thrilled excited ecstatic'],
  [.52,.57,'期待 盼望 憧憬 希望 eager hopeful'],
  [.43,.34,'好奇 兴趣 着迷 感兴趣 curious interested fascinated'],
  [.64,-.4,'安心 安慰 安稳 放心 宽慰 释然 如释重负 relieved'],
  [.72,-.65,'放松 轻松 安宁 惬意 悠闲 relaxed peaceful'],
  [.18,-.64,'平静 平和 淡定 冷静 calm'],
  [.76,-.18,'满足 满意 欣慰 幸福 温暖 content satisfied'],
  [.59,.08,'信任 信赖 亲近 安全感 trusted'],
  [.73,.25,'感激 感谢 感动 感恩 爱意 喜爱 喜欢 依恋 grateful thankful moved'],
  [.66,.43,'自豪 骄傲 钦佩 敬佩 赞叹 崇拜 proud admiration'],
  [.12,.5,'敬畏 震撼 awe'],
  [.05,.82,'惊讶 吃惊 震惊 惊奇 诧异 surprised astonished'],
  [.77,.75,'惊喜 惊艳'],
  [.68,.52,'好笑 逗乐 乐不可支 amused'],
  [-.47,.47,'紧张 不安 忐忑 焦虑 担心 担忧 着急 nervous anxious worried'],
  [-.76,.82,'害怕 恐惧 惊恐 慌张 惊慌 恐慌 畏惧 scared afraid terrified'],
  [-.78,.74,'气愤 愤怒 生气 恼火 暴怒 愤慨 angry furious'],
  [-.55,.42,'憋屈 恼怒 烦躁 厌烦 烦恼 不耐烦 懊恼 不满 frustrated annoyed'],
  [-.78,.27,'厌恶 反感 嫌弃 恶心 讨厌 disgusted'],
  [-.72,-.36,'难过 不开心 不高兴 悲伤 伤心 悲痛 难受 伤感 sad unhappy'],
  [-.57,-.27,'挫败 怅然 心凉 失落 失望 遗憾 后悔 灰心 受挫 disappointed'],
  [-.55,-.58,'孤独 寂寞 无助 无奈 无力 空虚 低落 沮丧 lonely'],
  [-.29,-.72,'无聊 疲惫 困倦 厌倦 bored tired'],
  [-.44,.17,'尴尬 难为情 害羞 羞愧 惭愧 内疚 愧疚 ashamed embarrassed guilty'],
  [-.25,.24,'疑惑 困惑 迷茫 犹豫 怀疑 纠结 茫然 confused puzzled'],
  [-.55,.07,'委屈 心酸 心疼 嫉妒 嫌恶 苦恼 苦涩 羡慕 jealous'],
  [.14,-.12,'怀念 怀旧 思念 nostalgia nostalgic'],
]
const lexicon=new Map()
for(const [v,a,names] of seeds)for(const name of names.split(' '))lexicon.set(name,[v,a])
const matcher=new RegExp([...lexicon.keys()].sort((a,b)=>b.length-a.length)
  .map(k=>/^[a-z]/.test(k)?'\\b'+k+'\\b':k).join('|'),'ig')
const negation=/(?:不|没|没有|并非|不是|谈不上|毫无|别|不再|没有感到|不觉得|\bnot|\bnever)\s*(?:太|很|特别|really|very)?\s*$/i
// Chinese denies ability after the word: 高兴不起来, 开心不了.
const undone=/^(?:不起来|不了|不到|不出来|个(?:头|屁|鬼))/
export const labelKey=name=>name.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase()
// The seven families only group words for colour, merging and a rough place on the
// wheel. The label itself stays free text.
export const families={anger:[-.7,.58],sad:[-.6,-.34],joy:[.7,.32],tense:[-.5,.5],
  shame:[-.44,.17],surprise:[.08,.76],disgust:[-.72,.27]}
const patterns=[
  ['anger',/愤|怒|恼|生气|不满|抱怨|烦|火大|不耐|怨|\bang(?:er|ry)|annoy|irritat|furious|resent|impatien|frustrat|upset/i],
  ['disgust',/嫌|厌恶|反感|恶心|轻蔑|disgust/i],
  ['tense',/紧绷|紧张|担[忧心]|焦虑|不安|害怕|恐|忐忑|慌|为难|犹豫|fear|nervous|worr|anxi|scared|afraid|tense|hesita|reluctan/i],
  ['shame',/尴尬|羞|愧|内疚|自责|难为情|asham|embarrass|guilt|awkward/i],
  ['sad',/悲|沮丧|失望|低落|难过|难受|失落|伤心|伤感|心凉|委屈|无奈|遗憾|后悔|孤独|寂寞|疲惫|不舍|绝望|心碎|破碎|崩溃|空虚|受伤|脆弱|凄凉|心疼|挫败|\bsad|disappoint|hurt|lonely|regret|wistful/i],
  ['surprise',/惊讶|吃惊|惊奇|震惊|诧异|意外|surpris|astonish|shock/i],
  ['joy',/笑意|喜|开心|高兴|快乐|愉快|雀跃|兴奋|好笑|轻快|激动|欢|满意|满足|感激|感谢|感动|自豪|期待|释然|安心|放心|赞|认可|happy|joy|excit|glad|relie|proud|grateful|amus|delight|pleased|admir/i],
]
export const familyOf=s=>patterns.find(([,p])=>p.test(s||''))?.[0]||''
export function tag(label,source,evidence,coords=null,family=familyOf(label)){
  const position=coords??lexicon.get(labelKey(label))??families[family]
  return {label:label.trim(),source,evidence,family,
    valence:Number.isFinite(position?.[0])?clamp(position[0],-1,1):null,
    arousal:Number.isFinite(position?.[1])?clamp(position[1],-1,1):null}
}
export function wordTags(raw,complete=true) {
  const text=complete?raw:raw.slice(-48)
  const result=new Map()
  for(const found of text.matchAll(matcher)){
    const token=found[0], key=labelKey(token)
    if(negation.test(text.slice(0,found.index))||undone.test(text.slice(found.index+token.length)))continue
    result.set(key,tag(token,'措辞','转写含「'+token+'」'))
  }
  // Keep a novel, bounded first-person quote unprojected if its meaning is unknown.
  const pattern=/(?:我(?:此刻|现在|有时)?(?:感到|感觉到|觉得自己很|有一种)|我?心里(?:有点|很)|i (?:feel|am feeling) )([^，。？！、,.!?；;]{2,30})/ig
  for(const match of text.matchAll(pattern)){
    const clause=match[1]
    if(!complete && match.index+match[0].length===text.length)continue
    const parts=clause.split(/(?:但又|又有点|同时|又|并且|还有|和|\band\b)/i)
    for(let value of parts){
      value=value.trim().replace(/^(?:有点|非常|很|特别|一种|既|有些|十分|好像|quite |very )/i,'').replace(/(?:的感觉|的心情|极了|了)$/,'')
      if(value.length<2||value.length>18||/^(?:没|不|毫无|自己|这个|这件|他|她|你|not\b)|[是否能把将]/i.test(value))continue
      if([...result.keys()].some(k=>labelKey(value).includes(k)))continue
      const key=labelKey(value)
      result.set(key,tag(value,'自述片段','转写「'+match[0].trim()+'」，需核对原话'))
    }
  }
  return [...result.values()]
}

// A timeline is a set of possibly concurrent channels, not a probability distribution.
// Local holds stop after 250 ms. A model window or a point annotation has no inferred duration.
export class Timeline{
  entries=[]
  marks=[]
  add(t,reading) {
    const prev=this.entries.at(-1)
    if(prev && t<prev.t){this.entries=[];this.marks=[]}
    if(prev && t===prev.t)this.entries.pop()
    this.entries.push({t,...reading})
    while(this.entries[0]?.t<t-30)this.entries.shift()
    this.marks=this.marks.filter(m=>m.end>=t-30)
  }
  mark(start,end,tags){this.marks.push({start,end,tags})}
  turn(r){
    // An ASR revision replaces the provisional window rather than adding an event.
    this.marks=this.marks.filter(x=>x.turn!==r.id)
    if(r.tags.length)this.marks.push({turn:r.id,start:r.start,end:r.end,tags:r.tags,preview:!r.final})
  }
  stats(t,seconds=12){
    const start=Math.max(0,t-seconds), map=new Map()
    let total=0
    const touch=(item,from,to,mode)=>{
      const key=labelKey(item.label)
      if(!key)return
      if(!map.has(key))map.set(key,{key,label:item.label,family:item.family,valence:null,arousal:null,seconds:0,firm:false,
        sources:[],local:[],windows:[],points:[],mentions:[],utterances:[]})
      const row=map.get(key)
      if(item.valence!=null && item.arousal!=null){
        row.valence=item.valence;row.arousal=item.arousal
      }
      if(!item.hint)row.firm=true
      const prev=row.sources.findIndex(x=>x.source===item.source)
      const info={source:item.source,evidence:item.evidence,signals:item.signals,from,to}
      if(prev<0)row.sources.push(info)
      else row.sources[prev]=info
      if(mode==='local'){
        const last=row.local.at(-1)
        if(last && last[1]>=from-1e-5)last[1]=Math.max(last[1],to)
        else row.local.push([from,to])
      }else if(mode==='windows'||mode==='utterances')row[mode].push([from,to])
      else row[mode].push(to)
    }
    for(let i=0;i<this.entries.length;i++){
      const e=this.entries[i]
      if(e.t>t||e.t+.25<start)continue
      const from=Math.max(start,e.t),to=Math.min(t,e.t+.25,this.entries[i+1]?.t??t)
      if(to<from)continue
      if(e.valid)total+=to-from
      for(const x of e.tags)touch(x,from,to,'local')
    }
    for(const mark of this.marks){
      if(mark.end<start||mark.start>t)continue
      for(const x of mark.tags)touch(x,mark.start,mark.end,
        mark.turn!=null?'utterances':x.source==='GPT'?'windows':x.source==='自标'?'points':'mentions')
    }
    const rows=[...map.values()]
    for(const row of rows)row.seconds=+row.local.reduce((sum,[a,b])=>sum+b-a,0).toFixed(3)
    return {start,end:t,total,rows}
  }
}

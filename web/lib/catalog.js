import {$,time} from './draw.js'
import {labelKey} from './affect.js'
import {t as tr,label as word} from './i18n.js'

// Keep unabridged, time-stamped evidence across seeks; samples alone can miss short events.
export class Catalog{
  records=new Map()
  buttons=new Map()
  selected=null
  constructor(jump){
    this.jump=jump
    $('words').replaceChildren()
    $('wordInfo').replaceChildren()
    $('wordsBox').hidden=true
  }
  hasSpeech(tag,start,segment){
    const history=this.records.get(labelKey(tag.label))?.occurrences
    return history?.some(e=>e.segment===segment && e.source===tag.source && e.to>=start)
  }
  observe(tags,from,to,segment,who){
    for(const item of tags){
      const key=labelKey(item.label)
      if(!key)continue
      if(!this.records.has(key)){
        const entry={label:item.label,occurrences:[]}
        this.records.set(key,entry)
        const button=document.createElement('button')
        button.textContent=word(item.label)
        button.onclick=()=>this.select(key)
        this.buttons.set(key,button)
        $('words').append(button)
        $('wordsBox').hidden=false
      }
      const entry=this.records.get(key)
      const subject=item.source==='表情'&&who!=null?'P'+who:'场景'
      const last=entry.occurrences.at(-1)
      if(from===to && !['自标','GPT'].includes(item.source) && last && last.segment===segment &&
        last.subject===subject && last.source===item.source && last.evidence===item.evidence &&
        from>=last.to && from-last.to<=.25){
        last.to=to
      }else{
        entry.occurrences.push({...item,from,to,subject,segment})
        if(this.selected===key || !this.selected)this.select(key)
      }
    }
  }
  select(key){
    this.buttons.get(this.selected)?.setAttribute('aria-pressed','false')
    this.selected=key
    this.buttons.get(key).setAttribute('aria-pressed','true')
    const info=$('wordInfo')
    info.replaceChildren()
    const history=this.records.get(key).occurrences
    for(let i=history.length-1;i>=0;i--){
      const event=history[i], row=document.createElement('div')
      const when=document.createElement(this.jump?'button':'time')
      when.textContent=time(event.from)
      if(this.jump){
        when.onclick=()=>this.jump(event.from)
      }
      const evidence=document.createElement('span')
      evidence.textContent=tr(event.evidence)
      row.append(when,evidence)
      info.append(row)
    }
  }
}

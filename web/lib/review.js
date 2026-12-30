import {lanes,build,checkLog,revise,peaks,stamp,closest} from './evidence.js'
import {paint,exportClip,save} from './poster.js'
import {explain} from './dashboard.js'
import {t as tr,label as word,scan} from './i18n.js'

const dom=String.raw`<form method="dialog"><button class="close" aria-label="关闭回放">×</button></form>
<h2>逐帧回放</h2>
<div class="filters tools">
  <select id="part" title="每次拖动或更换取景单独记录"></select>
  <button id="importLog">载入记录</button><input id="logFile" type="file" accept=".json" hidden>
  <button id="link">关联原片</button><input id="mediaFile" type="file" accept="video/*" hidden>
  <button id="saveChanges">保存记录</button><span id="filenameHint"></span>
</div>
<div class="reviewGrid">
  <div>
    <canvas id="poster" aria-label="关键画面、眼部与嘴部放大、频谱及四路时间线"></canvas>
    <div class="reviewControl">
      <button id="playBack">播放</button><button id="backOne" aria-label="退一帧">‹</button>
      <input id="scrub" type="range" min="0" step="0.01" value="0" aria-label="回放时间">
      <button id="nextOne" aria-label="进一帧">›</button><b id="cursor"></b>
    </div>
    <div id="closeWords"></div>
    <div id="liveNote"></div>
    <div class="filters" id="laneSet">
      <select id="format"><option value="dark">深色 · 16∶9</option><option value="light">白卡 · 1∶1</option></select>
      <select id="window" aria-label="时间范围"><option value="12">12 s</option><option value="6">6 s</option></select>
      <label><input id="original" type="checkbox">全景</label>
    </div>
    <div class="filters tools">
      <select id="range"><option value="clip">此处前后 3 秒</option><option value="high">关键片段</option><option value="all">完整视频</option></select>
      <label><input id="freeze" type="checkbox" checked>关键处定格 1.2 秒</label>
      <button id="still">保存截图</button><button id="makeMovie">导出成片</button>
    </div>
    <p id="reviewStatus" role="status"></p>
  </div>
  <aside>
    <div class="filters">
      <button data-view="key">关键时刻</button><button data-view="talk">发言</button>
      <button data-view="all">全部线索</button><button data-view="edits">已修订</button>
    </div>
    <div id="cueList"></div>
    <div id="inspectCue"></div>
    <form id="correct" hidden>
      <input type="text" id="correction" aria-label="修订标签" required maxlength="80">
      <div class="edits">
        <label>开始<input type="number" step="0.001" id="onset" required></label>
        <label>参考峰<input type="number" step="0.001" id="apex" required></label>
        <label>结束<input type="number" step="0.001" id="offset" required></label>
      </div>
      <div class="filters"><label><input type="checkbox" id="reject">排除</label>
        <button type="button" id="restoreCue">恢复原始</button><button type="submit" id="applyCue">应用修订</button>
      </div>
    </form>
  </aside>
</div>`
function button(text,action){
  const b=document.createElement('button')
  b.textContent=text;b.onclick=action;return b
}
export function openReview(log,url,at,shift=0){
  const dlg=document.createElement('dialog')
  dlg.id='journal';dlg.innerHTML=dom
  document.body.append(dlg)
  scan(dlg)
  const $=k=>dlg.querySelector('#'+k)
  const src=document.createElement('video')
  src.playsInline=true
  const first=url,origin=shift
  let part,raw,view,selected,filter='key',temp,job,frame=0,liveKey,modified=false
  const show=Object.fromEntries(Object.keys(lanes).map(k=>[k,true]))
  const settings=()=>({show,range:$('range').value,style:$('format').value,window:+$('window').value,original:$('original').checked,freeze:$('freeze').checked})
  const status=s=>$('reviewStatus').textContent=tr(s)
  function refresh(){
    raw=build(log,part)
    view={...raw,shift,cues:raw.cues.filter(c=>!c.hide&&show[c.lane])}
    liveKey=null
  }
  function draw(){
    if(job)return
    paint($('poster'),src,view,at,settings())
    $('scrub').value=at
    $('cursor').textContent=stamp(at)
    const key=Math.floor(at*5)
    if(liveKey===key)return
    liveKey=key
    const list=view.tokens.filter(x=>x.start<=at+2.7&&x.end>=at-2.7)
    $('closeWords').replaceChildren(...(show.language?list:[]).map(w=>{
      const b=button(w.text.replaceAll('▁',' '),()=>seek(w.start))
      b.classList.toggle('on',w.start<=at&&at<=w.end)
      b.title=[stamp(w.start)+' – '+stamp(w.end),w.timing==='estimate'?tr('时间为估计'):'',
        w.hz?w.hz+' Hz':'',w.db!=null?w.db+' dBFS':''].filter(Boolean).join(' · ')
      return b
    }))
    const w=list.find(w=>w.start<=at&&at<=w.end)
    const s=closest(view.samples,at)
    const b=closest(view.sound,at)
    $('liveNote').textContent=[
      w&&show.language&&w.text,
      show.voice&&b&&Math.abs(at-b.t)<.17&&[b.hz?b.hz+' Hz':'',b.db+' dBFS'].filter(Boolean).join(' · '),
      show.face&&s&&Math.abs(at-s.t)<.19&&tr(s.detail?.gaze),
      show.body&&s&&Math.abs(at-s.t)<.19&&s.fine?.map(x=>tr(x)).join(' · ')].filter(Boolean).join('　')
  }
  function pause(){cancelAnimationFrame(frame);src.pause();$('playBack').textContent=tr('播放')}
  function seek(t){
    if(job)return
    pause()
    at=Math.max(url?shift:0,Math.min(view.duration,t))
    if(url&&src.readyState>=1)src.currentTime=at-shift
    liveKey=null;draw()
  }
  function inspect(c,move=true){
    selected=c
    $('correct').hidden=!c
    if(!c){$('inspectCue').textContent=tr('这里没有记录，可切到全部线索');return}
    const r=c.turn
    if(move)seek(c.peak)
    $('inspectCue').textContent=[
      tr(c.self?'自己写的':lanes[c.lane])+'  '+word(c.text),
      r?.text&&'“'+r.text+'”',c.signals?.map(x=>tr(lanes[x.channel])+' · '+tr(x.text)).join('\n'),explain(r),
      c.speechRelated?tr('可能只是说话时的口型'):'',c.updated?tr('原始')+'  '+word(c.source.text)+'  '+stamp(c.source.start)+' – '+stamp(c.source.end):''].filter(Boolean).join('\n')
    $('correction').value=word(c.text);$('onset').value=c.start;$('apex').value=c.peak;$('offset').value=c.end
    $('reject').checked=!!c.hide
    for(const b of $('cueList').children)b.classList.toggle('on',b.dataset.key===c.key)
  }
  function renderList(){
    for(const b of dlg.querySelectorAll('[data-view]'))b.classList.toggle('on',b.dataset.view===filter)
    const rows=filter==='edits'?raw.cues.filter(x=>x.updated):filter==='key'?peaks(view.cues):
      filter==='talk'?view.cues.filter(x=>x.turn&&x.lane==='language'):view.cues
    $('cueList').replaceChildren(...rows.map(c=>{
      const b=button(stamp(c.peak)+'  '+tr(c.hide?'已排除':lanes[c.lane])+'  '+word(c.text)+(c.conflict?' · '+tr('有分歧'):''),()=>inspect(c))
      b.dataset.key=c.key
      b.title=c.turn?.text||c.text
      return b
    }))
    if(!rows.length)$('cueList').textContent=tr('没有对应的记录')
    inspect(rows.find(x=>x.key===selected?.key)||rows.find(x=>x.start<=at&&x.end>=at)||rows[0],false)
    draw()
  }
  function link(next){
    pause();if(url!==next)shift=view.shift=next===first?origin:0
    url=next
    src.removeAttribute('src')
    if(url)src.src=url
    src.load()
    $('playBack').disabled=$('makeMovie').disabled=!url
    status(url?'':'这里只有测量记录，没有画面。可以关联同一个视频；摄像头需要先在设置里打开“暂存画面供回放”。')
  }
  function load(){
    part=log.segments.at(-1).segment
    $('part').replaceChildren(...log.segments.map((s,i)=>new Option(tr('第')+' '+(i+1)+' '+tr('段')+' · '+stamp(s.from),s.segment)))
    $('part').value=part
    $('filenameHint').textContent=log.filename||''
    $('scrub').max=log.duration
    refresh();renderList();seek(at>=log.duration-.1&&selected?selected.peak:at)
  }
  $('part').onchange=()=>{part=+$('part').value;selected=null;refresh();seek(log.segments.find(x=>x.segment===part).from);renderList()}
  $('playBack').onclick=async()=>{
    if(!src.paused)return pause()
    if(at>=view.duration-.05)seek(0)
    try{await src.play()}catch{return status('无法播放，请关联同一原片。')}
    $('playBack').textContent=tr('暂停')
    const tick=()=>{
      at=src.currentTime+shift;draw()
      if(src.paused||src.ended||at>=view.duration)return pause()
      frame=requestAnimationFrame(tick)
    }
    tick()
  }
  src.onloadedmetadata=()=>{
    if(Number.isFinite(src.duration)&&Math.abs(src.duration+shift-log.duration)>1.25){
      link(null);status('时长与记录不符，已取消关联。');return
    }
    src.currentTime=Math.max(0,at-shift)
  }
  src.onseeked=src.onloadeddata=()=>draw()
  src.onerror=()=>{if(url)status('无法解码原片，请重新关联。')}
  $('scrub').oninput=e=>seek(+e.target.value)
  $('backOne').onclick=()=>seek(at-1/30)
  $('nextOne').onclick=()=>seek(at+1/30)
  for(const [k,name] of Object.entries(lanes)){
    const label=document.createElement('label'),box=document.createElement('input')
    box.type='checkbox';box.checked=true;box.dataset.lane=k
    box.onchange=()=>{show[k]=box.checked;refresh();renderList()}
    label.append(box,tr(name));$('laneSet').append(label)
  }
  for(const b of dlg.querySelectorAll('[data-view]'))b.onclick=()=>{filter=b.dataset.view;renderList()}
  for(const id of ['window','original','format'])$(id).onchange=draw
  $('correct').onsubmit=e=>{
    e.preventDefault()
    try{
      revise(log,selected,{start:+$('onset').value,end:+$('offset').value,peak:+$('apex').value,text:$('correction').value,hide:$('reject').checked})
      modified=true;refresh();renderList();status('已保留原始线索。保存记录后可在其他设备继续复核。')
    }catch(err){status(err.message)}
  }
  $('restoreCue').onclick=()=>{
    const s=selected.source
    $('correction').value=word(s.text);$('onset').value=s.start;$('offset').value=s.end;$('apex').value=s.peak
    $('reject').checked=false;$('correct').requestSubmit()
  }
  $('saveChanges').onclick=()=>{
    save(new Blob([JSON.stringify(log)],{type:'application/json'}),'undersay-review-'+Date.now()+'.json')
    modified=false;status('记录包含原始结果及全部校订历史，不包含原片。')
  }
  $('importLog').onclick=()=>$('logFile').click()
  $('logFile').onchange=async e=>{
    const f=e.target.files[0];e.target.value=''
    if(!f)return
    if(f.size>128*1024**2)return status('记录超过 128 MB，请分段载入。')
    const old=log
    try{
      const fresh=checkLog(JSON.parse(await f.text()))
      build(fresh,fresh.segments.at(-1).segment)
      if(modified&&!confirm(tr('修订还没有保存，确定载入其他记录？')))return
      log=fresh;link(null);at=0;selected=null;filter='key';load();modified=false
      status('已载入本机记录。请选择同一原片以查看画面，时间一致不代表内容相同。')
    }catch{log=old;load();status('无法读取，请选择观微导出的 JSON 记录。')}
  }
  $('link').onclick=()=>$('mediaFile').click()
  $('mediaFile').onchange=e=>{
    const f=e.target.files[0];e.target.value=''
    if(!f)return
    if(temp)URL.revokeObjectURL(temp)
    link(temp=URL.createObjectURL(f))
  }
  $('still').onclick=()=>$('poster').toBlob(b=>save(b,'undersay-'+Math.floor(at*1000)+'.png'))
  $('makeMovie').onclick=async()=>{
    if(job)return job.abort()
    pause()
    const blocked=[...dlg.querySelectorAll('button,input,select')].filter(x=>x!==$('makeMovie')&&!x.disabled)
    blocked.forEach(x=>x.disabled=true)
    job=new AbortController()
    $('makeMovie').textContent=tr('取消导出')
    try{
      await exportClip(url,view,settings(),at,$('poster'),job.signal,status)
      status('成片已生成，原始记录和视频保留。')
    }catch(e){status(e.message)}
    finally{
      job=null;blocked.forEach(x=>x.disabled=false);$('makeMovie').textContent=tr('导出成片')
      draw()
    }
  }
  dlg.oncancel=e=>{if(job){e.preventDefault();job.abort()}}
  dlg.onclose=()=>{
    pause();job?.abort();src.removeAttribute('src');src.load()
    if(temp)URL.revokeObjectURL(temp)
    dlg.remove()
  }
  dlg.showModal()
  if(!Number.isFinite(log.duration)||log.duration<=0)log.duration=Math.max(.1,at)
  load();link(url)
}

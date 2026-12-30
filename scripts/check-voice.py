"""Reproducible diagnostic: one identical English sentence, 7 emotions x 24 actors.
Supply RAVDESS Audio_Speech_Actors_01-24.zip locally. No recordings are saved by this script.
"""
import json
import subprocess
import sys
from pathlib import Path
from zipfile import ZipFile

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from app.voice import VoiceBuffer, VoiceModel

truth = {1:'中性',3:'愉快',4:'悲伤',5:'愤怒',6:'害怕',7:'嫌恶',8:'惊讶'}
model=VoiceModel(ROOT/'models/voice')
rows=[]
with ZipFile(sys.argv[1]) as corpus:
    for actor in range(1,25):
        for emotion,name in truth.items():
            key=f'Actor_{actor:02}/03-01-{emotion:02}-01-01-01-{actor:02}.wav'
            pcm=subprocess.check_output(['ffmpeg','-v','error','-i','pipe:0','-ar','16000',
                '-ac','1','-f','s16le','pipe:1'],input=corpus.read(key))
            buf=VoiceBuffer()
            waves=[]
            for i in range(0,len(pcm)+2560,2560):
                block=pcm[i:i+2560]
                buf.append(block)
                if chunk:=buf.take(finish=not block):
                    result=model.score(*chunk)
                    waves.append({**result,'t':result['at']})
            rows.append(dict(key=key,label=name,waves=waves,end=buf.samples/16000))
        print(f'{actor} / 24',flush=True)
# Use exactly the same aggregation and abstention logic as the UI.
js="""
import {prosody} from './web/lib/prosody.js'
import fs from 'node:fs'
const data=JSON.parse(fs.readFileSync(0,'utf8'))
const counts={}
for(const row of data){
  const v=prosody([],row.waves,0,row.end).tone
  const out=v?.stable?v.name:'未定'
  counts[row.label]??={}
  counts[row.label][out]=(counts[row.label][out]||0)+1
  row.result=out
}
console.log(JSON.stringify({counts,rows:data}))
"""
out=json.loads(subprocess.check_output(['node','--input-type=module','-e',js],cwd=ROOT,input=json.dumps(rows).encode()))
print(out['counts'])
(ROOT/'.cache/voice.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))

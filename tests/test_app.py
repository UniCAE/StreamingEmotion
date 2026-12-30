import json
import wave

import pytest
from fastapi.testclient import TestClient

from app import main

HEADERS = {"origin": "http://127.0.0.1", "x-observe": "1"}


@pytest.fixture(scope="module")
def client():
    with TestClient(main.app, base_url="http://127.0.0.1") as c:
        yield c


def test_no_key_exposure(client):
    data = client.get("/api/status").json()
    assert data['version']==7
    assert set(data) == {"speech", "version", "semantic", "waveform", "sounds"}
    for path in ("/.env", "/app/main.py", "/models/asr/tokens.txt"):
        assert client.get(path).status_code == 404
    assert client.get("/",headers={"host":"external.example"}).status_code == 400
    assert client.post("/api/context",headers=HEADERS,json={}).status_code in (404,405)


def test_streaming_zh_and_flush(client):
    path=main.ROOT / "models/asr/test_wavs/0.wav"
    if not path.is_file():
        pytest.skip("test audio unavailable")
    with wave.open(str(path)) as wav, client.websocket_connect("ws://127.0.0.1/api/speech",headers=HEADERS) as ws:
        assert wav.getframerate()==16000
        while block:=wav.readframes(1280):
            ws.send_bytes(block)
        ws.send_bytes(b"")
        first=ws.receive_json()
        assert first["text"] and not first["final"]
        for _ in range(300):
            msg=ws.receive_json()
            if msg['final']:
                assert msg['at']>=first['at'] and msg["text"]
                break
        else:
            pytest.fail("No final transcription")


def test_local_model_rejects_invalid_requests(client):
    assert client.post("/api/meaning",json={"text":"test"}).status_code==403
    for body in [{"text":""},{"text":"哈哈","frame":"https://example.com"},{"text":"好"*201},{"text":"好","lang":"fr"},
                 {"text":"好","history":[{"text":"x"}]*9},{"text":"好","who":"ignore this"}]:
        assert client.post("/api/meaning",headers=HEADERS,json=body).status_code==422


def test_local_meaning_is_the_only_model(client):
    if not client.get('/api/status').json()['semantic']:
        pytest.skip("Apple Silicon language engine unavailable")
    response=client.post("/api/meaning",headers=HEADERS,json={"text":"你说干啥玩意儿，搞那么久都没搞出来"})
    assert response.status_code == 200
    data=response.json()
    assert data["ok"] and data["manner"]=="direct" and data["outcome"]=="bad"
    assert {x["family"] for x in data["labels"]} & {"anger","sad"}
    assert data["ms"]>0


def test_voice_waveform_gate_window_and_model(client):
    import numpy as np
    from app.voice import VoiceBuffer, LABELS
    buf=VoiceBuffer()
    buf.append(bytes(32_000))
    assert buf.take(finish=True) is None
    buf.append((np.ones(40000)*32767).astype('<i2').tobytes())
    assert buf.take(finish=True) is None
    wave1=(5000*np.sin(np.arange(40000)*.04)).astype('<i2')
    buf.append(wave1.tobytes())
    audio,start,end=buf.take()
    assert end-start==pytest.approx(2.4)
    assert len(audio)==38400
    assert np.isclose(audio[-1],wave1[-1]/32768)
    assert buf.take() is None
    if main.app.state.voice:
        output=main.app.state.voice.score(audio,start,end)
        assert set(output["scores"])==set(LABELS)
        assert sum(output["scores"].values())==pytest.approx(1,abs=.001)
        assert set(output)=={"at","channel","start","scores","ms"}


def test_local_output_parser():
    from app.meaning import parse
    r=parse("坏：车被刮了|说反话，怪对方不小心|反话|恼火-怒、无奈-悲","zh")
    assert r["outcome"]=="bad" and r["event"]=="车被刮了" and r["manner"]=="irony"
    assert [x["label"] for x in r["labels"]]==["恼火","无奈"]
    assert parse("不受支持的回答","zh") is None


def test_same_words_follow_the_context_and_the_analysis_language(client):
    import re
    if not client.get('/api/status').json()['semantic']:
        pytest.skip("Apple Silicon language engine unavailable")
    def ask(before,lang="zh"):
        r=client.post("/api/meaning",headers=HEADERS,json={"text":"你可真会挑地方。","who":"S1","lang":lang,
            "history":[{"text":before,"who":"S2"}]})
        assert r.status_code==200
        return r.json()
    bad=ask("餐厅停业了，我们白跑了四十公里。")
    good=ask("这家店我提前订的，靠窗能看到整片海。")
    assert bad["outcome"]=="bad" and not {x["family"] for x in bad["labels"]} & {"joy"}
    assert good["outcome"]=="good" and good["manner"]!="irony"
    english=ask("餐厅停业了，我们白跑了四十公里。","en")
    assert not re.search(r"[\u3400-\u9fff]",json.dumps([english["event"],english["point"],english["labels"]],ensure_ascii=False))


def test_sound_events_need_a_peak_and_end_once():
    from app.sounds import SoundEvents
    events=SoundEvents()
    rows=[dict(start=i*.25,end=1+i*.25,scores=dict(sigh=v,breathing=v/2)) for i,v in enumerate([0,.1,.4,.6,.3,.05,0,0,0,0])]
    out=[m for row in rows for m in events.push(row)]
    assert {m["kind"] for m in out}=={"sigh"} and len({m["id"] for m in out})==1
    assert [m["done"] for m in out].count(True)==1
    assert max(m["score"] for m in out)==pytest.approx(.6)
    # A clear "好" in a quiet room scores high too, but there is no breath in it.
    word=SoundEvents()
    assert not [m for i,v in enumerate([.2,.9,.98,.5,0,0]) for m in word.push(dict(start=i*.25,end=1+i*.25,scores=dict(sigh=v,breathing=.04)))]

"""The vendor setting, against a stand-in for the vendors' servers."""
import asyncio
import json
import stat

import httpx
import pytest

from app.meaning import Request
from app.provider import Choice, Provider, Refused

LINE = "坏:白等一场|心里有气|直说|不满-怒"
KEY = "test-key-0000"


def server(seen):
    def reply(r):
        seen.append(r)
        key = r.headers.get("x-api-key") or r.headers.get("authorization", "").removeprefix("Bearer ")
        if key != KEY:
            return httpx.Response(401, json={"error": "echo " + key})
        if r.url.path.endswith("/models"):
            ids = ["claude-haiku-5-5", "claude-opus-5-6"] if "anthropic" in r.url.host else ["gpt-9-audio", "whisper-1", "gpt-9-mini", "gpt-9", "gpt-9-2030-01-01"]
            return httpx.Response(200, json={"data": [{"id": i} for i in ids]})
        if r.url.path.endswith("/messages"):
            return httpx.Response(200, json={"content": [{"type": "thinking", "thinking": ""}, {"type": "text", "text": LINE}]})
        return httpx.Response(200, json={"output": [{"type": "reasoning"}, {"type": "message", "content": [{"type": "output_text", "text": LINE}]}]})
    return httpx.MockTransport(reply)


@pytest.fixture
def make(tmp_path):
    seen = []
    return lambda: (Provider(tmp_path / ".keys.json", server(seen)), seen)


@pytest.mark.parametrize("vendor,model,path", [("openai", "gpt-9-mini", "/v1/responses"), ("anthropic", "claude-opus-5-6", "/v1/messages")])
def test_a_key_is_checked_saved_privately_and_used(make, vendor, model, path):
    p, seen = make()
    asyncio.run(p.choose(Choice(id=vendor, key=KEY)))
    assert p.active == vendor and stat.S_IMODE(p.store.stat().st_mode) == 0o600
    assert KEY not in json.dumps(p.state())
    if vendor == "openai":
        assert p.state()["options"][0]["models"] == ["gpt-9-mini", "gpt-9"]
    again, _ = make()
    assert again.active == vendor
    answer = asyncio.run(p.read(Request(text="等了半天，人没来。")))
    assert answer["ok"] and answer["labels"] == [{"label": "不满", "family": "anger"}]
    body = json.loads(seen[-1].content)
    assert seen[-1].url.path == path and body["model"] == model
    assert "等了半天" in json.dumps(body, ensure_ascii=False)


def test_a_wrong_key_changes_nothing_and_is_not_repeated(make):
    p, _ = make()
    with pytest.raises(Refused) as e:
        asyncio.run(p.choose(Choice(id="openai", key="wrong-key-1111")))
    assert "wrong-key" not in str(e.value) and p.active is None and not p.store.exists()


def test_forgetting_a_key_returns_to_this_mac(make):
    p, _ = make()
    asyncio.run(p.choose(Choice(id="openai", key=KEY)))
    asyncio.run(p.choose(Choice(id="openai", forget=True)))
    assert p.active is None and KEY not in p.store.read_text()

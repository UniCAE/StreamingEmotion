"""An optional second reading of each finished sentence by a vendor the user picks.

Only text leaves this Mac: the sentence and up to six earlier ones. Keys typed in the
settings stay in .keys.json, readable by this user alone, and are never sent back to the
page.
"""
import json
import os
import re
from pathlib import Path
from time import perf_counter

import httpx
from pydantic import BaseModel, ConfigDict, Field

from .meaning import EN, EN_SHOTS, ZH, ZH_SHOTS, Request, compose, parse

VENDORS = {
    "openai": dict(name="OpenAI", base="https://api.openai.com/v1", style="responses",
                   keys="https://platform.openai.com/api-keys", prefer=None, show=r"^(gpt-\d|o\d)"),
    "anthropic": dict(name="Anthropic", base="https://api.anthropic.com/v1", style="messages",
                      keys="https://platform.claude.com/settings/keys", prefer="claude-opus-5-6", show=r"^claude-"),
}
SKIP = re.compile(r"audio|realtime|\blive\b|image|transcribe|tts|search|embed|codex|instruct|healthcare|-pro\b|-\d{4}-\d\d-\d\d$", re.I)


class Choice(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id: str = Field(max_length=20)
    key: str | None = Field(default=None, max_length=400)
    model: str | None = Field(default=None, max_length=100)
    forget: bool = False


class Refused(Exception):
    """Carries a message that is safe to show."""


def explain(exc: Exception) -> str:
    if isinstance(exc, httpx.HTTPStatusError):
        return {401: "API Key 不对", 403: "这个 Key 没有权限", 404: "没有这个模型", 429: "额度不足或请求太快"}.get(
            exc.response.status_code, "厂商返回错误 " + str(exc.response.status_code))
    if isinstance(exc, httpx.TimeoutException):
        return "连接超时"
    return "连不上这个厂商" if isinstance(exc, httpx.HTTPError) else "没有返回可用的结果"


class Provider:
    def __init__(self, store: Path, transport=None):
        self.store = store
        self.client = httpx.AsyncClient(timeout=httpx.Timeout(20, connect=6), trust_env=False, transport=transport)
        try:
            self.saved = json.loads(store.read_text())
        except (OSError, ValueError):
            self.saved = {}
        self.saved.setdefault("keys", {})
        self.saved.setdefault("models", {})
        self.lists = {}

    @property
    def vendors(self):
        return VENDORS

    @property
    def active(self):
        chosen = self.saved.get("active")
        return chosen if chosen in self.vendors and self.key(chosen) else None

    def key(self, vendor):
        return self.saved["keys"].get(vendor)

    def write(self):
        temp = self.store.with_suffix(".tmp")
        with open(os.open(temp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w") as f:
            json.dump(self.saved, f)
        temp.replace(self.store)

    def state(self):
        return {"active": self.active or "local", "options": [
            {"id": i, "name": v["name"], "keys": v["keys"], "ready": bool(self.key(i)),
             "model": self.saved["models"].get(i), "models": self.lists.get(i, [])} for i, v in self.vendors.items()]}

    def headers(self, vendor, key):
        if self.vendors[vendor]["style"] == "messages":
            return {"x-api-key": key, "anthropic-version": "2023-06-01"}
        return {"Authorization": "Bearer " + key}

    async def models(self, vendor, key):
        v = self.vendors[vendor]
        r = await self.client.get(v["base"] + "/models", headers=self.headers(vendor, key),
                                  params={"limit": 100} if v["style"] == "messages" else None)
        r.raise_for_status()
        rows = sorted(r.json()["data"], key=lambda m: str(m.get("created_at") or m.get("created") or ""), reverse=True)
        return [m["id"] for m in rows if re.search(v["show"], m["id"]) and not SKIP.search(m["id"])]

    async def choose(self, choice: Choice):
        """Nothing is saved until the vendor has accepted the key."""
        if choice.id == "local":
            self.saved["active"] = None
            return self.write()
        v = self.vendors.get(choice.id)
        if not v:
            raise Refused("没有这个厂商")
        if choice.forget:
            self.saved["keys"].pop(choice.id, None)
            self.lists.pop(choice.id, None)
            if self.saved.get("active") == choice.id:
                self.saved["active"] = None
            return self.write()
        key = (choice.key or "").strip() or self.key(choice.id)
        if not key:
            raise Refused("请先填 API Key")
        if not key.isascii() or re.search(r"\s", key):
            raise Refused("API Key 不对")
        if choice.key or choice.id not in self.lists:
            try:
                found = await self.models(choice.id, key)
            except Exception as exc:
                raise Refused(explain(exc)) from None
            if not found:
                raise Refused("这个 Key 没有可用的模型")
            self.lists[choice.id] = found
        found = self.lists[choice.id]
        model = choice.model or self.saved["models"].get(choice.id)
        if model not in found:
            model = next((m for m in found if m == v["prefer"]), found[0])
        if choice.key:
            self.saved["keys"][choice.id] = key
        self.saved["models"][choice.id] = model
        self.saved["active"] = choice.id
        self.write()

    async def read(self, req: Request):
        vendor = self.active
        if not vendor:
            raise Refused("没有选择厂商")
        v, model, started = self.vendors[vendor], self.saved["models"][vendor], perf_counter()
        # A large model can read either language, so it writes the answer directly in the one wanted.
        guide, shots, mark = (ZH, ZH_SHOTS, "【本句】") if req.lang == "zh" else (EN, EN_SHOTS, "[NOW] ")
        turns = [t for q, a in shots for t in ({"role": "user", "content": q if mark.strip() in q else mark + q},
                                               {"role": "assistant", "content": a})]
        turns.append({"role": "user", "content": compose(req, req.lang)})
        if v["style"] == "messages":
            # Older Claude models reject the effort setting.
            effort = {} if re.search(r"-4-5|-3-", model) else {"output_config": {"effort": "low"}}
            url, body = "/messages", {"model": model, "max_tokens": 2000, "system": guide, "messages": turns, **effort}
        else:
            effort = {"reasoning": {"effort": "low"}} if re.match(r"gpt-[5-9]|o\d", model) else {}
            url, body = "/responses", {"model": model, "max_output_tokens": 2000, "store": False,
                                       "instructions": guide, "input": turns, **effort}
        try:
            r = await self.client.post(v["base"] + url, headers=self.headers(vendor, self.key(vendor)), json=body)
            r.raise_for_status()
            data = r.json()
            blocks = data["content"] if v["style"] == "messages" else [
                p for m in data["output"] if m.get("type") == "message" for p in m["content"]]
            text = "".join(p["text"] for p in blocks if p.get("type") in ("text", "output_text"))
        except Exception as exc:
            raise Refused(explain(exc)) from None
        answer = parse(text, req.lang)
        return {"ok": answer is not None, **(answer or {}), "by": v["name"] + " · " + model,
                "ms": round((perf_counter() - started) * 1000)}

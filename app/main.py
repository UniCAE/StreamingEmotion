import asyncio
from concurrent.futures import ThreadPoolExecutor
import logging
from .meaning import Meaning, Request as Utterance
from .provider import Choice, Provider, Refused
from .voice import VoiceBuffer, VoiceModel
import os
from contextlib import asynccontextmanager
from pathlib import Path

import uvicorn
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request, WebSocket, WebSocketDisconnect
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.trustedhost import TrustedHostMiddleware

from .speakers import Encoder, Groups
from .sounds import SoundStream
from .speech import SpeechStream, load_recognizer

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env", override=True)
SOUNDS = ROOT / "bin/sounds"
PORT = int(os.getenv("APP_PORT", "8825"))


logger = logging.getLogger("uvicorn.error")


def load_local(factory, path):
    try:
        if path.is_dir():
            return factory(path)
    except Exception as exc:
        logger.warning("Optional %s unavailable (%s)", factory.__name__, type(exc).__name__)
    return None


@asynccontextmanager
async def lifespan(app: FastAPI):
    loop = asyncio.get_running_loop()
    app.state.language = ThreadPoolExecutor(max_workers=1, thread_name_prefix="local-meaning")
    app.state.sem_lock = asyncio.Lock()
    app.state.rec, app.state.voice, app.state.meaning = await asyncio.gather(
        asyncio.to_thread(load_recognizer, ROOT / "models/asr"),
        asyncio.to_thread(load_local, VoiceModel, ROOT / "models/voice"),
        loop.run_in_executor(app.state.language, load_local, Meaning, ROOT / "models/semantic"),
    )
    app.state.speakers = await asyncio.to_thread(load_local, Encoder, ROOT / "models")
    app.state.audio_lock = asyncio.Lock()
    app.state.provider = Provider(ROOT / ".keys.json")
    try:
        yield
    finally:
        await app.state.provider.client.aclose()
        app.state.language.shutdown(wait=True,cancel_futures=True)


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1"])


def same_origin(headers):
    return headers.get("origin") == "http://" + headers.get("host", "")


@app.middleware("http")
async def local_only(request: Request, call_next):
    if request.method == "POST":
        if not same_origin(request.headers) or request.headers.get("x-observe") != "1":
            return JSONResponse({"detail": "仅接受本站请求"}, status_code=403)
        size = request.headers.get("content-length", "")
        if not size.isdigit() or int(size) > 790_000:
            return JSONResponse({"detail": "请求过大"}, status_code=413)
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Cross-Origin-Resource-Policy"] = "same-origin"
    response.headers["Referrer-Policy"] = "no-referrer"
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response


@app.exception_handler(RequestValidationError)
async def invalid_input(request, exc):
    return JSONResponse({"detail": "窗口格式错误"}, status_code=422)


@app.get("/api/status")
async def status():
    return {"version":7, "sounds":SOUNDS.is_file(), "semantic":app.state.meaning is not None, "waveform":app.state.voice is not None,
            "speech": app.state.rec is not None}


@app.post("/api/meaning")
async def meaning(utterance: Utterance):
    if not app.state.meaning:
        raise HTTPException(503, "本机语义模型未就绪")
    if app.state.sem_lock.locked():
        raise HTTPException(429, "本机语义分析忙")
    async with app.state.sem_lock:
        try:
            return await asyncio.get_running_loop().run_in_executor(
                app.state.language, app.state.meaning.read, utterance)
        except Exception as exc:
            logger.warning("Local meaning error (%s)", type(exc).__name__)
            raise HTTPException(503, "本机语义分析中断") from None


@app.get("/api/provider")
async def provider():
    return app.state.provider.state()


@app.post("/api/provider")
async def choose(choice: Choice):
    try:
        await app.state.provider.choose(choice)
    except Refused as exc:
        raise HTTPException(400, str(exc)) from None
    return app.state.provider.state()


@app.post("/api/refine")
async def refine(utterance: Utterance):
    try:
        return await app.state.provider.read(utterance)
    except Refused as exc:
        raise HTTPException(502, str(exc)) from None


@app.websocket("/api/speech")
async def speech(socket: WebSocket):
    if not same_origin(socket.headers) or not app.state.rec:
        return await socket.close(code=1008)
    await socket.accept()
    stream = SpeechStream(app.state.rec)
    voice = VoiceBuffer() if socket.query_params.get("wave") == "1" and app.state.voice else None
    groups = Groups(app.state.speakers)
    pending = None
    sounds = await SoundStream.open(SOUNDS, socket.send_json) if socket.query_params.get("wave") == "1" else None

    async def publish():
        nonlocal pending,voice
        try:
            result = await pending
        except Exception as exc:
            logger.warning("Local voice error (%s)", type(exc).__name__)
            result = {"channel":"voice","error":True}
            voice = None
        pending = None
        await socket.send_json(result)

    try:
        while True:
            pcm = await socket.receive_bytes()
            if len(pcm) > 8192 or len(pcm) % 2:
                return await socket.close(code=1009)
            if sounds and pcm:
                sounds.feed(pcm)
            async with app.state.audio_lock:
                result = await asyncio.to_thread(stream.feed, pcm, not pcm)
            final = bool(result and result["final"])
            if result and not final:
                await socket.send_json(result)
            # Publish a completed acoustic job independently. Never queue old windows.
            if pending and (final or not pcm or pending.done()):
                await publish()
            if voice:
                voice.append(pcm)
                if not pending and (chunk:=voice.take(finish=final or not pcm)):
                    pending=asyncio.create_task(asyncio.to_thread(groups.score,app.state.voice,*chunk))
            if final:
                if pending:
                    await publish()
                await socket.send_json(result)
            if not pcm:
                if pending:
                    await publish()
                if sounds:
                    await sounds.finish()
                return await socket.close()
    except WebSocketDisconnect:
        pass
    finally:
        if sounds:
            sounds.close()
        if pending:
            pending.cancel()
            await asyncio.gather(pending,return_exceptions=True)


app.mount("/ort", StaticFiles(directory=ROOT / "node_modules/onnxruntime-web/dist"))
app.mount("/vision", StaticFiles(directory=ROOT / "node_modules/@mediapipe/tasks-vision"))
app.mount("/", StaticFiles(directory=ROOT / "web", html=True))

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=PORT, access_log=False, ws_max_size=8192)

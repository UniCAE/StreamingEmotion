"""Sighs, laughter, sobs and gasps, which a transcript leaves out.

macOS ships a sound classifier. app/sounds.swift feeds it the same 16 kHz stream the
recogniser gets, in a separate process, and this module turns its overlapping windows
into single events. Without the helper everything else keeps working.
"""
import asyncio
import json
from pathlib import Path

GROUPS = {
    "sigh": ("sigh",),
    "laugh": ("laughter", "giggling", "chuckle_chortle", "belly_laugh", "snicker"),
    "cry": ("crying_sobbing",),
    "gasp": ("gasp",),
    "scream": ("screaming",),
}
# Window scores needed to start an event, and to keep one going.
START = {"sigh": .34, "laugh": .55, "cry": .5, "gasp": .5, "scream": .6}
WINDOW = 1.0
# A short word in a quiet room can score .9 as a sigh. Only a real one also sounds like breath.
BREATH = .2


class SoundEvents:
    """Windows overlap by three quarters, so one sigh shows up in several of them."""
    def __init__(self):
        self.open = {}

    def push(self, row):
        out = []
        scores = row["scores"]
        for kind, names in GROUPS.items():
            value = max((scores.get(n, 0.) for n in names), default=0.)
            if kind == "sigh" and scores.get("breathing", 0.) < BREATH:
                value = min(value, START[kind] * .6)
            event = self.open.get(kind)
            if event:
                if value >= START[kind] * .5 and row["end"] - event["start"] < 12:
                    event["last"] = row["end"]
                    if value > event["score"]:
                        event.update(score=value, peak=(row["start"] + row["end"]) / 2)
                else:
                    del self.open[kind]
                    out.append(self.message(kind, event, True))
            elif value >= START[kind]:
                event = dict(start=row["start"], last=row["end"], score=value,
                             peak=(row["start"] + row["end"]) / 2, id=f'{kind}-{row["start"]:.2f}')
                self.open[kind] = event
                out.append(self.message(kind, event, False))
        return out

    @staticmethod
    def message(kind, event, done):
        return dict(channel="sound", kind=kind, id=event["id"], start=round(event["start"], 2),
                    at=round(event["last"], 2), peak=round(event["peak"], 2),
                    score=round(event["score"], 3), done=done)


class SoundStream:
    def __init__(self, process, publish):
        self.process, self.events = process, SoundEvents()
        self.task = asyncio.create_task(self.read(publish))

    @classmethod
    async def open(cls, binary: Path, publish):
        if not binary.is_file():
            return None
        try:
            process = await asyncio.create_subprocess_exec(
                str(binary), str(WINDOW), stdin=asyncio.subprocess.PIPE,
                stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.DEVNULL)
        except OSError:
            return None
        return cls(process, publish)

    async def read(self, publish):
        while line := await self.process.stdout.readline():
            for message in self.events.push(json.loads(line)):
                await publish(message)

    def feed(self, pcm: bytes):
        pipe = self.process.stdin
        # Skip audio rather than fall behind the live stream.
        if self.process.returncode is None and not pipe.is_closing() and pipe.transport.get_write_buffer_size() < 160_000:
            pipe.write(pcm)

    async def finish(self):
        """Read what is left in the pipe after the last block."""
        if not self.process.stdin.is_closing():
            self.process.stdin.close()
        try:
            await asyncio.wait_for(asyncio.shield(self.task), 2)
        except (asyncio.TimeoutError, RuntimeError):
            pass

    def close(self):
        self.task.cancel()
        if self.process.returncode is None:
            self.process.kill()

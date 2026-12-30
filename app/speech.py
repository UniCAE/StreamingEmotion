"""State is isolated per live stream. All audio stays on the loopback interface."""
from pathlib import Path

import numpy as np
import sherpa_onnx

RATE = 16000


def load_recognizer(path: Path):
    files = {k: str(path / name) for k, name in {
        "encoder": "encoder.int8.onnx", "decoder": "decoder.onnx",
        "joiner": "joiner.int8.onnx", "tokens": "tokens.txt"
    }.items()}
    if not all(Path(p).is_file() for p in files.values()):
        return None
    return sherpa_onnx.OnlineRecognizer.from_transducer(
        **files, num_threads=3, sample_rate=RATE, enable_endpoint_detection=True,
        rule2_min_trailing_silence=0.48, rule3_min_utterance_length=12,
    )


class SpeechStream:
    def __init__(self, recognizer):
        self.rec = recognizer
        self.stream = recognizer.create_stream()
        self.last = ""
        self.samples = 0

    def feed(self, pcm: bytes, finish: bool = False):
        audio = np.frombuffer(pcm, dtype="<i2").astype(np.float32) / 32768
        self.samples += len(audio)
        if finish:
            # Give the encoder its trailing context without extending the media clock.
            audio = np.concatenate((audio, np.zeros(RATE, dtype=np.float32)))
        self.stream.accept_waveform(RATE, audio)
        if finish:
            self.stream.input_finished()
        while self.rec.is_ready(self.stream):
            self.rec.decode_stream(self.stream)
        text = self.rec.get_result(self.stream).strip()
        final = finish or self.rec.is_endpoint(self.stream)
        changed = text and (self.last != text or final)
        spans = []
        if changed:
            origin = self.rec.start_time(self.stream)
            marks = self.rec.timestamps(self.stream)
            limit = self.samples / RATE
            for token, offset in zip(self.rec.tokens(self.stream), marks):
                at = min(limit, max(0., origin+offset))
                if spans:
                    spans[-1]["end"] = round(min(at,spans[-1]["start"]+.55),3)
                spans.append(dict(text=token, start=round(at,3), end=round(min(at+.16,limit),3)))
        self.last = text
        if final:
            if not finish:
                # Retain encoder state across turns so the next onset is not clipped.
                self.rec.reset(self.stream)
            self.last = ""
        if changed:
            return {"text": text, "final": final, "at": self.samples / RATE, "tokens": spans}

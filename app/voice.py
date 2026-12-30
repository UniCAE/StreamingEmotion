"""In-memory raw waveform classification on the same local stream as the ASR."""
import json
from pathlib import Path
from time import perf_counter

import numpy as np

RATE = 16_000
LABELS = ('angry', 'disgusted', 'fearful', 'happy', 'neutral', 'other', 'sad', 'surprised', 'unknown')


class VoiceBuffer:
    """Keep only the most recent 2.4 s, including the leading and trailing dynamics."""
    def __init__(self):
        self.data = bytearray()
        self.samples = 0
        self.last = 0

    def append(self, pcm: bytes):
        self.samples += len(pcm)//2
        self.data.extend(pcm)
        del self.data[:-2*38400]

    def take(self, finish=False):
        step = self.samples-self.last
        if self.samples < (9600 if finish else 17920) or step < (3200 if finish else 10240):
            return None
        self.last = self.samples
        audio = np.frombuffer(self.data, dtype='<i2').astype(np.float32) / 32768
        # Gate near-silence and heavily clipped signals before calling the network.
        blocks = audio[-(len(audio)//320)*320:].reshape(-1,320)
        active = np.mean(blocks**2, axis=1) > 10**(-48/10)
        if active.sum()<16 or not active[-32:].any() or (np.abs(audio)>.995).mean()>.1:
            return None
        return audio, (self.samples-len(audio))/RATE, self.samples/RATE


class VoiceModel:
    def __init__(self, root: Path):
        import onnxruntime as ort
        options=ort.SessionOptions()
        options.intra_op_num_threads=3
        options.inter_op_num_threads=1
        options.add_session_config_entry("session.intra_op.allow_spinning", "0")
        self.session=ort.InferenceSession(str(root/'emotion2vec_plus_base.onnx'),
            options,providers=['CPUExecutionProvider'])
        self.name=self.session.get_inputs()[0].name
        head=json.loads((root/'emotion2vec_head.json').read_text())
        if tuple(head['labels'])!=LABELS:
            raise ValueError('Bad speech labels')
        self.weights=np.array(head['weight'],dtype=np.float32)
        self.bias=np.array(head['bias'],dtype=np.float32)
        self.score(np.zeros(16000,dtype=np.float32),0,1)

    def score(self, audio, start, end):
        begin=perf_counter()
        embeddings=self.session.run(None,{self.name:audio[None,:]})[0]
        logits=self.weights @ embeddings[0].mean(axis=0) + self.bias
        probs=np.exp(logits-logits.max())
        probs/=probs.sum()
        if not np.isfinite(probs).all():
            raise ValueError('Invalid voice output')
        return dict(channel='voice',at=end,start=start,
                    scores={key:round(float(p),4) for key,p in zip(LABELS,probs)},
                    ms=round(1000*(perf_counter()-begin)))

"""Short-window online diarization. Never persist embeddings or link sessions."""
from threading import Lock
import numpy as np
import sherpa_onnx

class Encoder:
    def __init__(self, root):
        config = sherpa_onnx.SpeakerEmbeddingExtractorConfig(
            model=str(root/'speaker.onnx'), num_threads=2)
        self.extractor = sherpa_onnx.SpeakerEmbeddingExtractor(config)
        self.lock = Lock()

    def vector(self, audio):
        with self.lock:
            stream = self.extractor.create_stream()
            stream.accept_waveform(16000, audio)
            stream.input_finished()
            if self.extractor.is_ready(stream):
                return np.asarray(self.extractor.compute(stream))

class Groups:
    def __init__(self, encoder):
        self.encoder = encoder
        self.centers = []
        self.last = -2
        self.pending = None

    def identify(self, v):
        if v is None or not np.isfinite(v).all() or np.linalg.norm(v)<1e-7:
            return None
        v = v/np.linalg.norm(v)
        if not self.centers:
            self.centers.append(v)
            return 1
        sims = np.array(self.centers) @ v
        i = int(np.argmax(sims))
        if sims[i] >= .44 and (len(sims)==1 or sorted(sims)[-2] < sims[i]-.06):
            self.pending = None
            if sims[i]>.56:
                current = .84*self.centers[i]+.16*v
                self.centers[i] = current/np.linalg.norm(current)
            return i+1
        if sims[i]<.32 and len(sims)<8:
            if self.pending is not None and v@self.pending>.48:
                current = self.pending+v
                self.centers.append(current/np.linalg.norm(current))
                self.pending = None
                return len(self.centers)
            self.pending = v
        return None

    def score(self, voice, audio, start, end):
        out = voice.score(audio, start, end)
        if self.encoder and end-self.last>=.58:
            self.last = end
            x = audio[-22400:]
            energy = (x[-(len(x)//320)*320:].reshape(-1,320)**2).mean(axis=1)
            if (energy>10**-4.6).sum()>=34:
                try:
                    out["speaker"] = self.identify(self.encoder.vector(x))
                    out["speakerStart"] = round(end-len(x)/16000,3)
                except (RuntimeError, ValueError):
                    out["speaker"] = None
        return out

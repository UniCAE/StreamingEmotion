"""Fetch versioned model files, checking digests before unpacking or installing."""
import hashlib
import json
import platform
import shutil
import subprocess
import tarfile
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
VISION = ROOT / "web/assets"
ASR = ROOT / "models/asr"
MODEL = "sherpa-onnx-x-asr-160ms-streaming-zipformer-transducer-zh-en-punct-int8-2026-06-05"
DIGEST = "8a6fca056e1a342546edd78be4d50274e2c01898e7b8ae8fc336f6410319c399"


def matches(path, digest):
    if not path.is_file():
        return False
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest() == digest


def fetch(url, path, digest):
    if matches(path, digest):
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=path.parent) as tmp:
        file = Path(tmp) / "download"
        subprocess.run(["curl", "-fL", "--retry", "2", "--max-time", "1200", url, "-o", file],
                       check=True)
        if not matches(file, digest):
            raise ValueError(f"Digest mismatch for {path.name}")
        file.replace(path)


def install():
    manifest = json.loads((ROOT / "scripts/models.json").read_text())
    for name, spec in manifest.items():
        if name.startswith("models/semantic/") and (platform.system(), platform.machine()) != ("Darwin","arm64"):
            continue
        fetch(spec["url"], ROOT / name, spec["sha256"])
    for name, digest in {
        "face_landmarker": "64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff",
        "hand_landmarker": "fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1",
    }.items():
        url = f"https://storage.googleapis.com/mediapipe-models/{name}/{name}/float16/1/{name}.task"
        fetch(url, VISION / (name + ".task"), digest)
    files = ["tokens.txt", "encoder.int8.onnx", "decoder.onnx", "joiner.int8.onnx",
             "bpe.model", "README.md", "test_wavs/0.wav"]
    if all((ASR / f).is_file() for f in files):
        return
    archive = ROOT / ".cache/asr.tar.bz2"
    fetch(f"https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/{MODEL}.tar.bz2",
          archive, DIGEST)
    with tarfile.open(archive, "r:bz2") as tar:
        for f in files:
            dest = ASR / f
            dest.parent.mkdir(parents=True, exist_ok=True)
            with tar.extractfile(MODEL + "/" + f) as src, dest.open("wb") as out:
                shutil.copyfileobj(src, out)


if __name__ == "__main__":
    install()

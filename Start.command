#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
if [[ ! -s models/speaker.onnx || ! -x .venv/bin/python || ! -d node_modules/@mediapipe/tasks-vision || ! -s web/assets/pose_landmarker_lite.task || ! -s web/assets/face_landmarker.task || ! -s models/asr/encoder.int8.onnx ||
      ! -d node_modules/onnxruntime-web || ! -s web/assets/expression.onnx ||
      ! -s models/voice/emotion2vec_plus_base.onnx || ! -s models/voice/emotion2vec_head.json ||
      ( "$(uname -m)" = "arm64" && ! -s models/semantic/model.safetensors ) ]]; then
  ./scripts/setup.sh
fi
# Sighs, laughter and sobs come from the classifier built into macOS.
if [[ ! -x bin/sounds ]] && command -v swiftc >/dev/null; then ./scripts/sounds.sh || true; fi
export HF_HUB_OFFLINE=1
port="$(.venv/bin/python -c 'from app.main import PORT; print(PORT)')"
url="http://127.0.0.1:$port"
open_ui(){
  /usr/bin/open -a 'Google Chrome' "$url" || /usr/bin/open "$url"
}
if curl -fsS --max-time 1 "$url/api/status" 2>/dev/null | grep -q '"version":7'; then
  open_ui
  exit 0
fi
(
  for n in {1..240}; do
    if curl -fsS --max-time 1 "$url/api/status" >/dev/null 2>&1; then
      open_ui
      break
    fi
    sleep .25
  done
) &
echo "Undersay · 观微   $url   ·   Ctrl+C to quit"
exec .venv/bin/python -m app.main

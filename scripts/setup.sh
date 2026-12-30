#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if [[ ! -x .venv/bin/python ]]; then
  "${PYTHON:-python3}" -m venv .venv
fi
.venv/bin/python -m pip install --disable-pip-version-check -r requirements.txt
npm ci --no-audit --no-fund
.venv/bin/python scripts/models.py
if command -v swiftc >/dev/null; then ./scripts/sounds.sh
else echo 'No swiftc: sighs and laughter will not be recognised. Run xcode-select --install, then this script again.'; fi
if command -v ffmpeg >/dev/null; then .venv/bin/python scripts/demos.py surprise laptop || true; fi
if [[ ! -e .env ]]; then
  install -m 600 .env.example .env
fi
echo 'Ready. Start it with ./Start.command'

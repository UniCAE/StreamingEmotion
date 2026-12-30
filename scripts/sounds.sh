#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p bin
swiftc -O app/sounds.swift -o bin/sounds

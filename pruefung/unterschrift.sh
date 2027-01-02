#!/bin/bash
# unterschrift.sh <datei> <schluessel.pub> <version>: passt <datei>.sig zu Schlüssel und Version? Sonst Abbruch, kein Release.
set -euo pipefail
command -v minisign >/dev/null || { sudo apt-get update -q; sudo apt-get install -yq minisign; } >/dev/null
T=$(mktemp -d); base64 -d "$2" > "$T/pub"; base64 -d "$1.sig" > "$T/sig"
minisign -Vm "$1" -x "$T/sig" -p "$T/pub" -q -Q | tr '\t' '\n' | grep -Fx "version:$3"
echo "Unterschrift passt"

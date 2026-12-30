#!/bin/bash
# Packs the Windows app on this Linux machine:  desktop/build.sh [where the zip goes]
# Needs: node, npm, python3, unzip. Downloads Electron once (kept in $SLOP_CACHE) and checks it against two independent lists of checksums.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd);WEB=$(dirname "$HERE");OUT=${1:-/mnt/project-files/slop-party-browser/SlopParty-win64.zip}
V=${ELECTRON_VERSION:-45.8.3};RESEDIT=3.1.1;FUSES=$(cat "$HERE/fuses.version" 2>/dev/null || echo latest);CACHE=${SLOP_CACHE:-$HOME/.cache/slop-party-desktop};WORK=$(mktemp -d);trap 'rm -rf "$WORK"' EXIT
ZIP=electron-v$V-win32-x64.zip;URL=https://github.com/electron/electron/releases/download/v$V;mkdir -p "$CACHE/$V" "$CACHE/tools"
get(){ [ -s "$2" ] || { echo "downloading $(basename "$2")";curl -fsSL --retry 3 -o "$2.part" "$1";mv "$2.part" "$2";}; }
get "$URL/SHASUMS256.txt" "$CACHE/$V/SHASUMS256.txt";get "$URL/$ZIP" "$CACHE/$V/$ZIP"
[ -s "$CACHE/$V/checksums.json" ] || { (cd "$WORK" && npm pack --silent "electron@$V" >/dev/null && tar xzf electron-*.tgz package/checksums.json);mv "$WORK/package/checksums.json" "$CACHE/$V/checksums.json"; }
SUM=$(sha256sum "$CACHE/$V/$ZIP" | cut -d' ' -f1)
A=$(grep -F "$ZIP" "$CACHE/$V/SHASUMS256.txt" | cut -d' ' -f1);B=$(python3 -I -c 'import json,sys;print(json.load(open(sys.argv[1]))[sys.argv[2]])' "$CACHE/$V/checksums.json" "$ZIP")
[ "$SUM" = "$A" ] && [ "$SUM" = "$B" ] || { echo "CHECKSUM MISMATCH for $ZIP: got $SUM, GitHub says $A, npm says $B. Deleting it.";rm -f "$CACHE/$V/$ZIP";exit 1; }
echo "checksum ok ($SUM, same on GitHub and npm)"
[ -d "$CACHE/tools/node_modules/resedit" ] && [ -d "$CACHE/tools/node_modules/@electron/fuses" ] || (cd "$CACHE/tools" && npm init -y >/dev/null && npm i --silent --no-audit --no-fund "resedit@$RESEDIT" "@electron/fuses@$FUSES")

APP="$WORK/Slop Party";mkdir "$APP";unzip -q "$CACHE/$V/$ZIP" -d "$APP";mv "$APP/electron.exe" "$APP/Slop Party.exe"
rm -f "$APP/resources/default_app.asar";find "$APP/locales" -name '*.pak' ! -name 'en-US.pak' -delete;mv "$APP/LICENSE" "$APP/LICENSE.electron.txt"
cp -r "$HERE/app" "$APP/resources/app"
G="$APP/resources/game";mkdir "$G";(cd "$WEB" && cp -r index.html js audio fonts vendor "$G/" && mkdir "$G/img" && cp -r img/cards "$G/img/");rm -f "$G/js/view.js"
VER=$(python3 -I -c 'import json,sys;print(json.load(open(sys.argv[1]))["version"])' "$HERE/app/package.json")
echo "{\"version\":\"$VER\",\"built\":\"$(date -u +%FT%TZ)\",\"files\":$(find "$G" -type f | wc -l)}" > "$G/version.json"
[ -s "$G/index.html" ] && [ -s "$G/js/main.js" ] && [ -s "$G/img/cards/sheets.json" ] || { echo "the game files are missing";exit 1; }
find "$G/js" -name '*.js' -print0 | while IFS= read -r -d '' f;do sed -n p "$f" > "$WORK/check.mjs";node --check "$WORK/check.mjs" || { echo "broken game file: ${f#"$G/"}";exit 1; };done
node "$HERE/brand.mjs" "$CACHE/tools" "$APP/Slop Party.exe" "$HERE/icon.ico" "$VER"
sed 's/$/\r/' "$HERE/READ ME FIRST.txt" > "$APP/READ ME FIRST.txt"
python3 -I - "$WORK" "$WORK/out.zip" <<'P'
import os,sys,zipfile
root,out=sys.argv[1:];top=os.path.join(root,'Slop Party')
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for d,_,fs in os.walk(top):
        for f in sorted(fs):p=os.path.join(d,f);z.write(p,os.path.relpath(p,root))
assert zipfile.ZipFile(out).testzip() is None
P
mkdir -p "$(dirname "$OUT")";cp "$WORK/out.zip" "$OUT.part" && mv "$OUT.part" "$OUT"
[ "$(sha256sum < "$WORK/out.zip")" = "$(sha256sum < "$OUT")" ] || { echo "the copy at $OUT is damaged";exit 1; }
echo "ready: $OUT ($(du -m "$WORK/out.zip" | cut -f1) MB, unpacked $(du -sm "$APP" | cut -f1) MB, game files $(du -sm "$G" | cut -f1) MB, version $VER)"

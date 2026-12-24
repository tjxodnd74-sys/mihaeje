#!/bin/bash
# 사용: bash reels/fault/setup.sh  → /home/claude/ff/web 준비 (three, Kenney GLB, 폰트, fault.html)
set -e
R=/home/claude/mihaeje/reels
mkdir -p /home/claude/ff/web && cd /home/claude/ff
[ -d node_modules/three ] || (npm init -y >/dev/null && npm i three@0.170.0 --silent)
rm -rf web/three web/glb; cp -r node_modules/three web/three; cp -r $R/fault/glb web/glb
cp $R/pipeline/fonts/*.woff2 web/; cp $R/fault/*.html web/; cp $R/fault/render.js $R/fault/mix.py $R/fault/mix2.py /home/claude/ff/
cp $R/fault/kr_cast.js web/   # 고정 출연진·디테일 차(12/24)
cp $R/fault/kr_road.js web/   # 한국 도로 현실감 키트(12/22)
[ -d web/fonts/nanum-pen-script ] || { npm i @fontsource/nanum-pen-script --silent; mkdir -p web/fonts; cp -r node_modules/@fontsource/nanum-pen-script web/fonts/; }
echo ready

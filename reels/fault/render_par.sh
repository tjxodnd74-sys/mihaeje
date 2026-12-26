#!/bin/bash
# par.sh spec out parts : parallel render (start/end) + concat
S=$1;O=$2;N=${3:-3};cd /home/claude/ff
T=$(python3 -c "import json;print(json.load(open('$S'))['total'])");rm -f ${O}_p*.mp4 ${O}_l.txt
for i in $(seq 0 $((N-1)));do python3 - <<P
import json
d=json.load(open('$S'));F=round(d['total']*30);a=F*$i//$N;b=F*($i+1)//$N;d['start']=a/30;d['end']=b/30;json.dump(d,open('${O}_s$i.json','w'))
P
echo "file '$(realpath -m ${O}_p$i.mp4)'">>${O}_l.txt; PORT=$((8771+i+${4:-0})) node render.js ${O}_s$i.json ${O}_p$i.mp4 > ${O}_r$i.log 2>&1 & done;wait
ffmpeg -v error -y -f concat -safe 0 -i ${O}_l.txt -c copy ${O}.mp4 && ffprobe -v error -show_entries format=duration -of csv=p=0 ${O}.mp4 > ${O}.done

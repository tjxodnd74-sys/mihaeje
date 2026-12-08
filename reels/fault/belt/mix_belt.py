# 12/9 패딩 안전띠 reel (1인칭 운전석) mix — Higgsfield sandbox ~/rl/belt
# inputs (download first in same dir): silent.mp4, narr.mp3 (vidIQ Chris x1.12), bed.mp3 click.mp3 zip.mp3 skid.mp3 puff.mp3 pull.mp3 (Epidemic Sound)
import subprocess
T=36.3; NO=0.5; SFX='/home/user/rl/mon/sfx/'
cuts=[7.4,12.7,14.2,19.1,23.2,27.2,32.6]
E=[(0.0,'puff.mp3',0.5,2.2),(3.9,'puff.mp3',0.35,1.5),(15.0,'puff.mp3',0.6,1.6),
   (8.45,'skid.mp3',0.9,2.0),(16.05,'click.mp3',1.0,1),(21.35,'click.mp3',0.9,1),(29.15,'click.mp3',0.8,1),
   (16.8,'zip.mp3',0.8,2.0),(25.05,'pull.mp3',1.0,1.5),(33.0,SFX+'ding.wav',0.3,2)]
E+=[(c-0.05,SFX+'whoosh_soft.wav',0.3,1) for c in cuts]
inp=['-i','silent.mp4','-i','narr.mp3','-i','bed.mp3']
flt=[f'[1:a]aresample=44100,aformat=channel_layouts=stereo,adelay={int(NO*1000)}:all=1[n]',
     f'[2:a]atrim=5:{5+T},asetpts=PTS-STARTPTS,volume=0.55,afade=t=in:d=0.2,afade=t=out:st={T-1.2}:d=1.2,aresample=44100,aformat=channel_layouts=stereo[b]']
lab=['[n]','[b]']
for i,(tt,f,v,d) in enumerate(E):
    inp+=['-i',f]
    flt.append(f'[{i+3}:a]aresample=44100,aformat=channel_layouts=stereo,atrim=0:{d},afade=t=out:st={max(d-0.3,0.05)}:d=0.3,volume={v},adelay={int(tt*1000)}:all=1[s{i}]'); lab.append(f'[s{i}]')
flt.append(''.join(lab)+f'amix=inputs={len(lab)}:normalize=0:duration=longest,atrim=0:{T},loudnorm=I=-14:TP=-1.5,alimiter=limit=0.7:level=false[a]')
subprocess.run(['ffmpeg','-v','error','-y']+inp+['-filter_complex',';'.join(flt),'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','192k','-t',str(T),'-movflags','+faststart','final.mp4'],check=True)
print('ok')

# 12/7 블랙아이스 reel (1인칭 운전석 편집) mix — Higgsfield sandbox ~/rl/ice
import subprocess
T=35.0; NO=0.5; SFX='/home/user/rl/mon/sfx/'
cuts=[4.32,9.31,11.52,13.16,15.08,18.31,21.99,24.72,28.83]
E=[(1.9,'chime.mp3',0.7),(3.0,'crack.mp3',3.0),(4.4,'crack.mp3',4.0),(11.52,'chime.mp3',0.6),(13.16,'chime.mp3',0.6),(15.08,'chime.mp3',0.6),(21.99,'chime.mp3',0.6),(26.6,'gear.mp3',1.4),(32.4,SFX+'ding.wav',0.3)]
E+=[(c-0.05,SFX+'whoosh_soft.wav',0.35) for c in cuts]
inp=['-i','silent.mp4','-i','narr.mp3','-i','road.mp3']
flt=[f'[1:a]aresample=44100,aformat=channel_layouts=stereo,adelay={int(NO*1000)}:all=1[n]',
     f'[2:a]atrim=10:{10+T},asetpts=PTS-STARTPTS,volume=0.9,afade=t=in:d=0.3,afade=t=out:st={T-1.2}:d=1.2,aresample=44100,aformat=channel_layouts=stereo[b]']
lab=['[n]','[b]']
for i,(tt,f,v) in enumerate(E):
    inp+=['-i',f]; ms=int(tt*1000)
    extra=',atrim=0:1.6,afade=t=out:st=1.1:d=0.5' if 'crack' in f else ''
    flt.append(f'[{i+3}:a]aresample=44100,aformat=channel_layouts=stereo{extra},volume={v},adelay={ms}:all=1[s{i}]'); lab.append(f'[s{i}]')
flt.append(''.join(lab)+f'amix=inputs={len(lab)}:normalize=0:duration=longest,atrim=0:{T},loudnorm=I=-14:TP=-1.5,alimiter=limit=0.7:level=false[a]')
subprocess.run(['ffmpeg','-v','error','-y']+inp+['-filter_complex',';'.join(flt),'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','192k','-t',str(T),'-movflags','+faststart','final.mp4'],check=True)
print('ok')

# 12/7 차선 변경 reel (1인칭 운전석) mix — Higgsfield sandbox ~/rl/lane
import subprocess
T=34.0; NO=0.5; SFX='/home/user/rl/mon/sfx/'
cuts=[11.0,12.6,14.37,18.97,24.4,26.2,27.71]
E=[(8.86,'chime.mp3',0.6),(14.37,'chime.mp3',0.5),(12.0,'pass.mp3',1.0),(18.5,'pass.mp3',0.7),(31.0,SFX+'ding.wav',0.3)]
E+=[(c-0.05,SFX+'whoosh_soft.wav',0.3) for c in cuts]
inp=['-i','silent.mp4','-i','narr.mp3','-i','road.mp3','-stream_loop','3','-i','tick.mp3','-stream_loop','1','-i','tick.mp3']
flt=[f'[1:a]aresample=44100,aformat=channel_layouts=stereo,adelay={int(NO*1000)}:all=1[n]',
     f'[2:a]atrim=20:{20+T},asetpts=PTS-STARTPTS,volume=0.8,afade=t=in:d=0.3,afade=t=out:st={T-1.2}:d=1.2,aresample=44100,aformat=channel_layouts=stereo[b]',
     '[3:a]atrim=0:21.8,asetpts=PTS-STARTPTS,volume=0.55,afade=t=out:st=21.5:d=0.3,aresample=44100,aformat=channel_layouts=stereo[k1]',
     '[4:a]atrim=0:2.2,asetpts=PTS-STARTPTS,volume=0.55,afade=t=out:st=1.9:d=0.3,adelay=25600:all=1,aresample=44100,aformat=channel_layouts=stereo[k2]']
lab=['[n]','[b]','[k1]','[k2]']
for i,(tt,f,v) in enumerate(E):
    inp+=['-i',f]; ms=int(tt*1000)
    extra=',atrim=0:10,afade=t=out:st=8.5:d=1.5' if 'pass' in f else ''
    flt.append(f'[{i+5}:a]aresample=44100,aformat=channel_layouts=stereo{extra},volume={v},adelay={ms}:all=1[s{i}]'); lab.append(f'[s{i}]')
flt.append(''.join(lab)+f'amix=inputs={len(lab)}:normalize=0:duration=longest,atrim=0:{T},loudnorm=I=-14:TP=-1.5,alimiter=limit=0.7:level=false[a]')
subprocess.run(['ffmpeg','-v','error','-y']+inp+['-filter_complex',';'.join(flt),'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','192k','-t',str(T),'-movflags','+faststart','final.mp4'],check=True)
print('ok')

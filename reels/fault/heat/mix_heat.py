# 12/6 히터 reel mix (Higgsfield sandbox ~/rl/heat): narr(vidIQ Chris x1.1) + Epidemic(idle, fan, dash button, electric) + repo sfx
import subprocess
T=37.0; NO=0.5; SFX='/home/user/rl/mon/sfx/'
E=[(0.3,'btn.mp3',0.9),(0.9,'btn.mp3',0.9),(3.3,SFX+'success.wav',0.35),(4.66,SFX+'whoosh_snap.wav',0.3),(5.2,SFX+'pop.wav',0.3),(7.7,SFX+'pop.wav',0.3),
   (9.95,SFX+'whoosh_snap.wav',0.3),(10.4,'btn.mp3',1.0),(11.0,SFX+'pop.wav',0.3),(12.95,SFX+'alert.wav',0.25),(18.0,'btn.mp3',1.0),(18.3,SFX+'pop.wav',0.3),
   (20.16,SFX+'whoosh_snap.wav',0.3),(20.2,'elec.mp3',0.8),(21.1,SFX+'pop.wav',0.3),(26.2,SFX+'pop.wav',0.35),
   (31.3,SFX+'pop.wav',0.4),(31.6,SFX+'pop.wav',0.4),(31.9,SFX+'pop.wav',0.4),(34.6,SFX+'ding.wav',0.3)]
inp=['-i','silent.mp4','-i','narr.mp3','-i','idle.mp3','-i','fan.mp3']
flt=[f'[1:a]aresample=44100,aformat=channel_layouts=stereo,adelay={int(NO*1000)}:all=1[n]',
     '[2:a]atrim=20:40.5,asetpts=PTS-STARTPTS,volume=1.6,afade=t=in:d=0.3,afade=t=out:st=19.9:d=0.6,aresample=44100,aformat=channel_layouts=stereo[b]',
     '[3:a]atrim=0.6:37.0,asetpts=PTS-STARTPTS,volume=0.7,afade=t=in:d=0.5,afade=t=out:st=35.4:d=1.2,adelay=200:all=1,aresample=44100,aformat=channel_layouts=stereo[f]']
lab=['[n]','[b]','[f]']
for i,(tt,f,v) in enumerate(E):
    inp+=['-i',f]; ms=int(tt*1000)
    extra=',atrim=0:2.4,afade=t=out:st=1.6:d=0.8' if 'elec' in f else ''
    flt.append(f'[{i+4}:a]aresample=44100,aformat=channel_layouts=stereo{extra},volume={v},adelay={ms}:all=1[s{i}]'); lab.append(f'[s{i}]')
flt.append(''.join(lab)+f'amix=inputs={len(lab)}:normalize=0:duration=longest,atrim=0:{T},loudnorm=I=-14:TP=-1.5,alimiter=limit=0.83:level=false[a]')
subprocess.run(['ffmpeg','-v','error','-y']+inp+['-filter_complex',';'.join(flt),'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','192k','-t',str(T),'-movflags','+faststart','final.mp4'],check=True)
print('ok')

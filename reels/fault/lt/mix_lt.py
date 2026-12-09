# 12/10 19:30 좌회전 3단계 mix (Higgsfield sandbox ~/rl/lt): narr(타입캐스트 필재 1.1x, narr.mp3) + Epidemic(amb·sig·thud·skid·rew·win) + repo sfx(~/rl/mon/sfx)
import subprocess
T=31.6; NO=0.7; SFX='/home/user/rl/mon/sfx/'
E=[ # (time, file, vol, trim)
 (0.0,'sig.mp3',0.55,(0,4.0)),(3.9,'thud.mp3',1.1,(3.8,4.7)),(4.0,SFX+'whoosh_snap.wav',0.3,None),(4.7,'skid.mp3',0.75,None),(5.9,SFX+'alert.wav',0.25,None),
 (7.75,'rew.mp3',0.6,(0,1.8)),(9.7,SFX+'whoosh_snap.wav',0.3,None),(9.7,SFX+'pop.wav',0.3,None),(10.75,'sig.mp3',0.5,(0,7.6)),
 (13.6,SFX+'pop.wav',0.3,None),(15.3,SFX+'ding.wav',0.25,None),(16.2,SFX+'click.wav',0.4,None),(16.4,SFX+'pop.wav',0.3,None),
 (18.1,SFX+'pop.wav',0.3,None),(18.5,SFX+'alert.wav',0.18,None),(19.0,SFX+'ding.wav',0.25,None),(21.95,SFX+'whoosh_snap.wav',0.3,None),(21.95,SFX+'pop.wav',0.3,None),
 (22.9,SFX+'pop.wav',0.3,None),(24.5,SFX+'pop.wav',0.3,None),(25.0,'win.mp3',0.9,None),(25.66,SFX+'pop.wav',0.4,None),(26.86,SFX+'pop.wav',0.4,None),(28.08,SFX+'pop.wav',0.4,None),(29.0,SFX+'success.wav',0.35,None)]
inp=['-i','silent.mp4','-i','narr.mp3','-i','amb.mp3','-i',SFX+'car_bed.wav']
flt=[f'[1:a]aresample=44100,aformat=channel_layouts=stereo,adelay={int(NO*1000)}:all=1[n]',
     f'[2:a]atrim=0:{T},asetpts=PTS-STARTPTS,volume=0.55,afade=t=in:d=0.2,afade=t=out:st={T-1.2}:d=1.2,aresample=44100,aformat=channel_layouts=stereo[b]',
     '[3:a]aloop=loop=-1:size=2e6,atrim=0:15.7,asetpts=PTS-STARTPTS,volume=0.12,afade=t=in:d=0.5,afade=t=out:st=15.0:d=0.7,adelay=9700:all=1,aresample=44100,aformat=channel_layouts=stereo[c]']
lab=['[n]','[b]','[c]']
for i,(tt,f,v,tr) in enumerate(E):
    inp+=['-i',f]; ms=int(tt*1000)
    extra=f',atrim={tr[0]}:{tr[1]},asetpts=PTS-STARTPTS,afade=t=out:st={tr[1]-tr[0]-0.3}:d=0.3' if tr else ''
    flt.append(f'[{i+4}:a]aresample=44100,aformat=channel_layouts=stereo{extra},volume={v},adelay={ms}:all=1[s{i}]'); lab.append(f'[s{i}]')
flt.append(''.join(lab)+f'amix=inputs={len(lab)}:normalize=0:duration=longest,atrim=0:{T},loudnorm=I=-14:TP=-1.5,alimiter=limit=0.7:level=false[a]')
subprocess.run(['ffmpeg','-v','error','-y']+inp+['-filter_complex',';'.join(flt),'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','192k','-t',str(T),'-movflags','+faststart','final.mp4'],check=True)
print('ok')

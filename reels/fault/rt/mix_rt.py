# 12/15 우회전 핸들 타이밍 mix (Higgsfield sandbox ~/rl/rt): narr(타입캐스트 필재 1.1x) + Epidemic(amb·sig·thud·rattle·rew·win·star·steps) + repo sfx(pk/)
import subprocess
T=31.0; NO=0.6; P='pk/'
E=[ # (time, file, vol, trim)
 (0.0,'sig.mp3',0.4,(0,3.3)),(2.6,'thud.mp3',1.2,(4.45,5.6)),(2.62,'rattle.mp3',0.9,(5.85,6.9)),
 (5.3,P+'whoosh_snap.wav',0.3,None),(6.4,P+'alert.wav',0.2,None),(8.25,'rew.mp3',0.6,(0,1.9)),
 (10.3,P+'pop.wav',0.3,None),(11.3,'sig.mp3',0.38,(0,8.8)),(13.75,P+'pop.wav',0.3,None),(14.35,'steps.mp3',0.55,(1.0,3.8)),(14.9,P+'ding.wav',0.22,None),
 (17.3,P+'pop.wav',0.3,None),(19.9,P+'click.wav',0.45,None),(19.9,P+'pop.wav',0.3,None),(20.1,'sig.mp3',0.35,(0,3.2)),(21.9,P+'ding.wav',0.28,None),
 (24.4,'win.mp3',0.85,None),(24.9,'star.mp3',0.45,(0.3,1.0)),(25.5,'star.mp3',0.45,(0.3,1.0)),(26.1,'star.mp3',0.5,(0.3,1.0)),(27.0,P+'success.wav',0.3,None)]
inp=['-i','silent.mp4','-i',P+'narr.mp3','-i','amb.mp3','-i',P+'car_bed.mp3']
flt=[f'[1:a]aresample=44100,aformat=channel_layouts=stereo,adelay={int(NO*1000)}:all=1[n]',
     f'[2:a]atrim=5:{T+5},asetpts=PTS-STARTPTS,volume=0.4,afade=t=in:d=0.2,afade=t=out:st={T-1.2}:d=1.2,aresample=44100,aformat=channel_layouts=stereo[b]',
     f'[3:a]atrim=0:24.4,asetpts=PTS-STARTPTS,volume=0.08,afade=t=in:d=0.4,afade=t=out:st=23.4:d=1.0,aresample=44100,aformat=channel_layouts=stereo[c]']
lab=['[n]','[b]','[c]']
for i,(tt,f,v,tr) in enumerate(E):
    inp+=['-i',f]; ms=int(tt*1000)
    extra=f',atrim={tr[0]}:{tr[1]},asetpts=PTS-STARTPTS,afade=t=out:st={tr[1]-tr[0]-0.3}:d=0.3' if tr else ''
    flt.append(f'[{i+4}:a]aresample=44100,aformat=channel_layouts=stereo{extra},volume={v},adelay={ms}:all=1[s{i}]'); lab.append(f'[s{i}]')
flt.append(''.join(lab)+f'amix=inputs={len(lab)}:normalize=0:duration=longest,atrim=0:{T},loudnorm=I=-14:TP=-1.5,alimiter=limit=0.7:level=false[a]')
subprocess.run(['ffmpeg','-v','error','-y']+inp+['-filter_complex',';'.join(flt),'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','192k','-t',str(T),'-movflags','+faststart','final.mp4'],check=True)
print('ok')

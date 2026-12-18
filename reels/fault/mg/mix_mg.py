# 12/19 19:30 고속도로 합류 mix (Higgsfield sandbox ~/rl/mg): narr = silent.mp4에 실은 필재 1.1x + Epidemic 실제 소리(amb·acc·sig·skid·win) + repo sfx(../rt/pk)
import subprocess
T=33.5; NO=0.6; P='../rt/pk/'
E=[ # (time, file, vol, trim)
 (0.0,'amb.mp3',1.8,(1.2,4.4)),(1.72,'skid.mp3',0.85,(0.05,1.0)),(3.75,P+'whoosh_snap.wav',.28,None),(4.2,'sig.mp3',.35,(0.1,1.7)),(5.3,P+'ding.wav',.22,None),
 (6.15,P+'whoosh_snap.wav',.25,None),(6.6,P+'pop.wav',.25,None),(7.2,'amb.mp3',1.4,(0.6,4.2)),(8.85,P+'alert.wav',.2,None),(10.0,'skid.mp3',.4,(0.05,0.8)),
 (11.1,P+'whoosh_snap.wav',.25,None),(12.45,P+'pop.wav',.3,None),(12.55,'sig.mp3',.38,(0.1,3.2)),(12.6,'acc.mp3',.42,(2.0,5.6)),(15.5,P+'ding.wav',.22,None),
 (15.65,P+'pop.wav',.3,None),(16.2,P+'click.wav',.35,None),(17.05,P+'click.wav',.35,None),(18.0,P+'whoosh_snap.wav',.22,None),(18.2,P+'pop.wav',.25,None),
 (19.35,P+'pop.wav',.3,None),(20.0,'sig.mp3',.35,(0.1,3.1)),(21.2,P+'whoosh_snap.wav',.2,None),(23.0,P+'ding.wav',.28,None),
 (23.85,P+'alert.wav',.18,None),(25.15,P+'pop.wav',.25,None),(25.6,'sig.mp3',.33,(0.1,1.7)),(27.1,P+'ding.wav',.2,None),
 (27.4,P+'whoosh_snap.wav',.22,None),(27.4,'amb.mp3',1.6,(1.0,4.4)),(28.3,'skid.mp3',.7,(0.05,0.9)),
 (30.25,P+'whoosh_snap.wav',.3,None),(30.45,P+'pop.wav',.3,None),(30.85,P+'pop.wav',.3,None),(31.25,P+'pop.wav',.3,None),(31.6,'win.mp3',1.3,None)]
inp=['-i','silent.mp4','-i','amb.mp3','-i','acc.mp3']
flt=[f'[0:a]aresample=44100,aformat=channel_layouts=stereo,adelay={int(NO*1000)}:all=1[n]',
     f'[1:a]atrim=30:{T+30},asetpts=PTS-STARTPTS,volume=0.8,afade=t=in:d=0.1,afade=t=out:st={T-1.2}:d=1.2,aresample=44100,aformat=channel_layouts=stereo[b]',
     f'[2:a]atrim=6:{T+2},asetpts=PTS-STARTPTS,volume=0.07,afade=t=in:d=0.3,afade=t=out:st=28:d=1.0,aresample=44100,aformat=channel_layouts=stereo[c]']
lab=['[n]','[b]','[c]']
for i,(tt,f,v,tr) in enumerate(E):
    inp+=['-i',f]; ms=int(tt*1000)
    extra=f',atrim={tr[0]}:{tr[1]},asetpts=PTS-STARTPTS,afade=t=out:st={tr[1]-tr[0]-0.3}:d=0.3' if tr else ''
    flt.append(f'[{i+3}:a]aresample=44100,aformat=channel_layouts=stereo{extra},volume={v},adelay={ms}:all=1[s{i}]'); lab.append(f'[s{i}]')
flt.append(''.join(lab)+f'amix=inputs={len(lab)}:normalize=0:duration=longest,atrim=0:{T},loudnorm=I=-14:TP=-1.5,aresample=48000,alimiter=limit=0.7:level=false[a]')
subprocess.run(['ffmpeg','-v','error','-y']+inp+['-filter_complex',';'.join(flt),'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','192k','-t',str(T),'-movflags','+faststart','final.mp4'],check=True)

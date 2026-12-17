# 12/18 앞차 뒷바퀴 mix (Higgsfield sandbox ~/rl/sg): narr(타입캐스트 필재 1.1x, 0.5초 시작) + Epidemic 실제 소리(amb drive thud scr tape pass bell tick cam) + repo sfx(../rt/pk)
import subprocess
T=31.0; NO=0.5; P='../rt/pk/'
E=[(0.0,'drive.mp3',4.0,(17.0,20.4)),(4.35,'cam.mp3',.5,None),(4.4,'drive.mp3',4.0,(17.8,20.0)),
 (2.6,'scr.mp3',.5,(0.0,.5)),(2.8,'bell.mp3',.35,None),(5.1,'scr.mp3',.5,(.6,1.1)),(5.45,P+'alert.wav',.18,None),
 (7.0,P+'whoosh_snap.wav',.25,None),(7.75,'tape.mp3',.8,None),(9.5,P+'whoosh_snap.wav',.22,None),(9.65,'scr.mp3',.45,(1.2,1.9)),
 (10.2,P+'pop.wav',.3,None),(10.6,P+'pop.wav',.3,None),(11.0,P+'pop.wav',.3,None),
 (11.8,'tick.mp3',.5,(1.0,4.3)),(12.4,'scr.mp3',.4,(2.0,3.0)),(12.6,'pass.mp3',.16,(12.6,15.4)),
 (15.2,P+'whoosh_snap.wav',.22,None),(15.2,'drive.mp3',3.5,(18.8,20.2)),(16.58,'thud.mp3',1.6,(0.0,.9)),(17.7,'tape.mp3',.55,(0.0,.9)),
 (19.3,P+'whoosh_snap.wav',.22,None),(20.3,'drive.mp3',3.5,(10.0,11.2)),(20.3,'scr.mp3',.4,(3.2,3.7)),(21.35,'bell.mp3',.3,None),
 (22.0,'drive.mp3',3.5,(18.4,20.0)),(23.1,'tape.mp3',.6,None),(24.2,'cam.mp3',.5,None),(26.0,'scr.mp3',.45,(4.0,4.6)),(26.1,'bell.mp3',.3,None),
 (27.05,P+'whoosh_snap.wav',.22,None),(27.05,'drive.mp3',3.5,(18.2,20.2)),(28.2,'scr.mp3',.45,(5.0,5.6)),(28.75,'bell.mp3',.45,None),(29.25,P+'ding.wav',.2,None)]
inp=['-i','silent.mp4','-i','narr.mp3','-i','amb.mp3','-i',P+'car_bed.mp3']
F='aresample=44100,aformat=channel_layouts=stereo'
flt=[f'[1:a]{F},adelay={int(NO*1000)}:all=1[n]',
 f'[2:a]atrim=5:{T+5},asetpts=PTS-STARTPTS,volume=0.27,afade=t=in:d=0.2,afade=t=out:st={T-1}:d=1,{F}[b]',
 f'[3:a]atrim=0:{T},asetpts=PTS-STARTPTS,volume=0.06,afade=t=in:d=0.3,afade=t=out:st={T-1}:d=1,{F}[c]']
lab=['[n]','[b]','[c]']
for i,(tt,f,v,tr) in enumerate(E):
    inp+=['-i',f]; d=(tr[1]-tr[0]) if tr else 0
    x=f',atrim={tr[0]}:{tr[1]},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st={max(0,d-.25)}:d=0.25' if tr else ''
    flt.append(f'[{i+4}:a]{F}{x},volume={v},adelay={int(tt*1000)}:all=1[s{i}]'); lab.append(f'[s{i}]')
flt.append(''.join(lab)+f'amix=inputs={len(lab)}:normalize=0:duration=longest,atrim=0:{T},loudnorm=I=-14:TP=-1.5,alimiter=limit=0.7:level=false[a]')
subprocess.run(['ffmpeg','-v','error','-y']+inp+['-filter_complex',';'.join(flt),'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','192k','-ar','44100','-t',str(T),'-map_chapters','-1','-map_metadata','-1','-movflags','+faststart','final.mp4'],check=True)
print('ok')

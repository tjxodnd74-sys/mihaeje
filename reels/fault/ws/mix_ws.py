# 12/17 바퀴 똑바로 mix (Higgsfield sandbox ~/rl/ws): narr(타입캐스트 필재 1.1x) + Epidemic 실제 소리(amb·drive·steer·cone·start·wrong·win·dial) + repo sfx(../rt/pk)
import subprocess
T=32.8; NO=0.6; P='../rt/pk/'
E=[ # (time, file, vol, trim)
 (0.0,'drive.mp3',1.3,(8.0,11.2)),(0.82,'cone1.mp3',.75,None),(0.94,'cone2.mp3',.8,None),(1.47,'cone1.mp3',.7,None),
 (3.65,P+'whoosh_snap.wav',.28,None),(3.8,'steer.mp3',4.0,(29.0,31.2)),(5.05,P+'pop.wav',.3,None),(6.05,'win.mp3',2.6,None),
 (7.1,P+'whoosh_snap.wav',.25,None),(9.2,'drive.mp3',1.2,(8.0,10.6)),(10.1,P+'alert.wav',.16,None),
 (11.6,P+'pop.wav',.3,None),(11.6,'start.mp3',.55,(0,2.6)),(12.6,'steer.mp3',4.0,(25.5,27.4)),(14.2,'dial.mp3',1.4,(1.5,2.0)),
 (14.75,P+'pop.wav',.3,None),(15.5,'steer.mp3',4.0,(27.6,29.3)),(17.1,P+'click.wav',.4,None),(18.55,'wrong.mp3',.22,(0,.7)),
 (19.75,P+'pop.wav',.3,None),(20.5,'steer.mp3',4.0,(28.5,30.2)),(22.0,'win.mp3',3.0,None),
 (24.35,P+'whoosh_snap.wav',.25,None),(24.7,'steer.mp3',3.4,(25.5,28.0)),(26.7,P+'click.wav',.4,None),
 (28.2,P+'pop.wav',.25,None),(28.9,P+'pop.wav',.25,None),(29.6,P+'ding.wav',.25,None),(30.75,'drive.mp3',1.1,(8.5,10.5))]
inp=['-i','silent.mp4','-i','narr.mp3','-i','amb.mp3','-i',P+'car_bed.mp3']
flt=[f'[1:a]aresample=44100,aformat=channel_layouts=stereo,adelay={int(NO*1000)}:all=1[n]',
 f'[2:a]atrim=5:{T+5},asetpts=PTS-STARTPTS,volume=0.35,afade=t=in:d=0.2,afade=t=out:st={T-1}:d=1,aresample=44100,aformat=channel_layouts=stereo[b]',
 f'[3:a]atrim=0:{T},asetpts=PTS-STARTPTS,volume=0.06,afade=t=in:d=0.3,afade=t=out:st={T-1}:d=1,aresample=44100,aformat=channel_layouts=stereo[c]']
lab=['[n]','[b]','[c]']
for i,(tt,f,v,tr) in enumerate(E):
    inp+=['-i',f]
    x=f',atrim={tr[0]}:{tr[1]},asetpts=PTS-STARTPTS,afade=t=in:d=0.04,afade=t=out:st={tr[1]-tr[0]-.25}:d=0.25' if tr else ''
    flt.append(f'[{i+4}:a]aresample=44100,aformat=channel_layouts=stereo{x},volume={v},adelay={int(tt*1000)}:all=1[s{i}]'); lab.append(f'[s{i}]')
flt.append(''.join(lab)+f'amix=inputs={len(lab)}:normalize=0:duration=longest,atrim=0:{T},loudnorm=I=-14:TP=-1.5,alimiter=limit=0.7:level=false[a]')
subprocess.run(['ffmpeg','-v','error','-y']+inp+['-filter_complex',';'.join(flt),'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','192k','-ar','44100','-t',str(T),'-movflags','+faststart','final.mp4'],check=True)
print('ok')

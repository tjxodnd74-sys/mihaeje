# 12/14 오른쪽 차폭 감(물병) mix — Higgsfield sandbox ~/rl/rj
# narr(타입캐스트 필재 1.1x) + Epidemic 실제 소리(amb 주택가·drive 실내 주행·bottle 물병 놓기·sticker 스티커·win 클리어) + 저장소 sfx(whoosh·pop·ding·click)
import subprocess
T=31.0; NO=0.7; X='sfx/'
E=[ # (time, file, vol, trim)
 (3.3,X+'whoosh_snap.wav',0.3,None),(3.95,'bottle.mp3',1.0,None),(5.6,X+'whoosh_snap.wav',0.3,None),
 (8.9,X+'ding.wav',0.35,None),(8.95,X+'pop.wav',0.3,None),(10.2,X+'whoosh_snap.wav',0.3,None),
 (12.1,'sticker.mp3',1.0,(0,1.8)),(12.35,X+'pop.wav',0.35,None),(13.4,X+'whoosh_snap.wav',0.3,None),(13.6,X+'click.wav',0.4,None),
 (16.9,X+'pop.wav',0.3,None),(17.5,X+'ding.wav',0.3,None),(19.3,X+'pop.wav',0.35,None),(22.3,X+'whoosh_snap.wav',0.3,None),
 (25.5,X+'whoosh_snap.wav',0.3,None),(25.8,X+'pop.wav',0.4,None),(26.6,X+'pop.wav',0.4,None),(27.4,X+'pop.wav',0.4,None),(28.4,'win.mp3',0.8,None)]
D=[(0,3.3,20,0.55),(6.0,8.9,40,0.35),(15.9,22.3,60,0.5)]  # drive bed windows (start,end,src offset,vol)
inp=['-i','silent.mp4','-i','narr.mp3','-i','amb.mp3']
flt=[f'[1:a]aresample=44100,aformat=channel_layouts=stereo,adelay={int(NO*1000)}:all=1[n]',
     f'[2:a]atrim=0:{T},asetpts=PTS-STARTPTS,volume=0.4,afade=t=in:d=0.2,afade=t=out:st={T-1.2}:d=1.2,aresample=44100,aformat=channel_layouts=stereo[b]']
lab=['[n]','[b]']; k=3
for i,(a,b,o,v) in enumerate(D):
    inp+=['-i','drive.mp3']; d=b-a
    flt.append(f'[{k}:a]atrim={o}:{o+d},asetpts=PTS-STARTPTS,volume={v},afade=t=in:d=0.25,afade=t=out:st={d-0.35}:d=0.35,aresample=44100,aformat=channel_layouts=stereo,adelay={int(a*1000)}:all=1[d{i}]'); lab.append(f'[d{i}]'); k+=1
for i,(tt,f,v,tr) in enumerate(E):
    inp+=['-i',f]; ms=int(tt*1000)
    extra=f',atrim={tr[0]}:{tr[1]},asetpts=PTS-STARTPTS,afade=t=out:st={tr[1]-tr[0]-0.3}:d=0.3' if tr else ''
    flt.append(f'[{k}:a]aresample=44100,aformat=channel_layouts=stereo{extra},volume={v},adelay={ms}:all=1[s{i}]'); lab.append(f'[s{i}]'); k+=1
flt.append(''.join(lab)+f'amix=inputs={len(lab)}:normalize=0:duration=longest,atrim=0:{T},loudnorm=I=-14:TP=-1.5,alimiter=limit=0.7:level=false[a]')
subprocess.run(['ffmpeg','-v','error','-y']+inp+['-filter_complex',';'.join(flt),'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','192k','-t',str(T),'-movflags','+faststart','final.mp4'],check=True)
print('ok')

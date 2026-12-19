# 12/20 유턴 mix (Higgsfield sandbox ~/rl/ut): silent.mp4(나레이션 필재 1.1x 실림, 0.5초 시작) + Epidemic 실제 소리(amb skid drive steer scr page horn bell blink) + 저장소 sfx(../rt/pk)
import subprocess
T=34.6; P='../rt/pk/'
scr=[(1.95,0),(4.9,1),(8.75,2),(10.75,3),(11.25,4),(11.5,5),(11.75,6),(15.1,7),(17.5,8),(19.75,9),(23.4,10),(28.6,11),(29.3,12),(30.95,13),(31.9,1.5),(32.75,3.5)]
E=[(t,'scr.mp3',2.2,(o,o+.45)) for t,o in scr]
E+=[(t-.2,'page.mp3',.5,None) for t in (13.05,19.1,24.95,30.75)]
E+=[(0.0,'drive.mp3',0.6*2.2,(20,22.2)),(1.15,'skid.mp3',1.6,(0.1,1.0)),(1.75,'horn.mp3',4.5,None),
 (3.36,'drive.mp3',0.6*1.6,(26,29.4)),(3.6,'steer.mp3',1.8,(3.0,6.2)),(6.8,'drive.mp3',0.6*1.6,(30,32.4)),(12.2,'bell.mp3',.35,None),
 (13.6,'blink.mp3',.5,(0,5)),(17.55,'bell.mp3',.3,None),(19.4,'drive.mp3',0.6*1.8,(34,40.5)),(21.1,'steer.mp3',1.6,(8,10.4)),
 (25.0,'drive.mp3',0.6*1.6,(40,42.7)),(26.6,'steer.mp3',1.6,(12,13.6)),(28.65,P+'alert.wav',.14,None),(29.2,'drive.mp3',0.6*2.0,(44,45.6)),(31.4,'drive.mp3',0.6*1.6,(46,48.8)),(32.9,'bell.mp3',.4,None)]
for c in (3.36,6.8,23.1,27.7): E.append((c-.1,P+'whoosh_snap.wav',.2,None))
F='aresample=44100,aformat=channel_layouts=stereo'
inp=['-i','silent.mp4','-i','amb.mp3']
flt=[f'[0:a]{F},volume=1[n]',f'[1:a]atrim=6:{T+6},asetpts=PTS-STARTPTS,volume=0.75,afade=t=in:d=0.2,afade=t=out:st={T-1}:d=1,{F}[b]']
lab=['[n]','[b]']
for i,(tt,f,v,tr) in enumerate(E):
    inp+=['-i',f]; d=(tr[1]-tr[0]) if tr else 0
    x=f',atrim={tr[0]}:{tr[1]},asetpts=PTS-STARTPTS,afade=t=in:d=0.03,afade=t=out:st={max(0,d-.25)}:d=0.25' if tr else ''
    flt.append(f'[{i+2}:a]{F}{x},volume={v},adelay={int(max(0,tt)*1000)}:all=1[s{i}]'); lab.append(f'[s{i}]')
flt.append(''.join(lab)+f'amix=inputs={len(lab)}:normalize=0:duration=longest,atrim=0:{T},loudnorm=I=-14:TP=-1.5,alimiter=limit=0.7:level=false[a]')
subprocess.run(['ffmpeg','-nostdin','-v','error','-y']+inp+['-filter_complex',';'.join(flt),'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','192k','-ar','44100','-t',str(T),'-map_metadata','-1','-movflags','+faststart','final.mp4'],check=True)

import subprocess
T=35.3; NO=0.8
E=[(0,'whoosh_soft',.3),(0.35,'pop',.35),(3.4,'whoosh_snap',.25),(5.3,'pop',.35),(7.7,'pop',.35),(9.3,'click',.5),(9.9,'whoosh_snap',.25),
   (14.7,'ding',.35),(15.6,'click',.45),(16.4,'click',.4),(18.0,'whoosh_soft',.3),(21.44,'success',.35),(22.3,'whoosh_snap',.25),
   (25.5,'ding',.35),(28.3,'click',.45),(29.2,'pop',.35),(31.9,'whoosh_soft',.3),(32.0,'pop',.4),(32.3,'pop',.4),(32.6,'pop',.4),(33.0,'ding',.3)]
inp=['-i','silent.mp4','-i','narr.mp3','-stream_loop','-1','-i','sfx/car_bed.wav']
flt=[f'[1:a]aresample=44100,aformat=channel_layouts=stereo,adelay={int(NO*1000)}|{int(NO*1000)}[n]',f'[2:a]atrim=0:{T},asetpts=PTS-STARTPTS,volume=0.05,aresample=44100,aformat=channel_layouts=stereo[b]']; lab=['[n]','[b]']
for i,(tt,f,v) in enumerate(E):
    inp+=['-i',f'sfx/{f}.wav']; ms=int(tt*1000); flt.append(f'[{i+3}:a]aresample=44100,aformat=channel_layouts=stereo,volume={v},adelay={ms}|{ms}[s{i}]'); lab.append(f'[s{i}]')
flt.append(''.join(lab)+f'amix=inputs={len(lab)}:normalize=0:duration=longest,atrim=0:{T},loudnorm=I=-14:TP=-1.5[a]')
subprocess.run(['ffmpeg','-v','error','-y']+inp+['-filter_complex',';'.join(flt),'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','192k','-t',str(T),'-movflags','+faststart','final.mp4'],check=True)
print('ok')

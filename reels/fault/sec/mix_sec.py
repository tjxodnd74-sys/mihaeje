# 12/5 구간단속 reel mix (Higgsfield sandbox ~/rl/sec): narr(vidIQ Chris x1.08) + Epidemic(hwy bed, pass, shutter, stamp, rewind) + repo sfx
import subprocess
T=39.6; NO=0.5; SFX='/home/user/rl/mon/sfx/'
E=[(0.69,'shutter.mp3',1.0),(1.19,'stamp.mp3',1.6),(3.5,'rew.mp3',0.9),(6.35,'shutter.mp3',1.0),(6.14,SFX+'click.wav',0.4),
   (8.99,SFX+'whoosh_snap.wav',0.3),(8.99,SFX+'click.wav',0.4),(11.6,SFX+'pop.wav',0.35),(18.35,SFX+'whoosh_snap.wav',0.3),(18.4,'pass.mp3',0.9),
   (21.65,'shutter.mp3',1.0),(22.2,'stamp.mp3',1.6),(22.9,SFX+'whoosh_soft.wav',0.3),(25.5,SFX+'pop.wav',0.35),(28.0,SFX+'whoosh_snap.wav',0.3),(28.0,SFX+'click.wav',0.4),
   (31.9,SFX+'pop.wav',0.35),(32.15,SFX+'pop.wav',0.35),(32.4,SFX+'pop.wav',0.35),(33.0,SFX+'ding.wav',0.35),(35.5,SFX+'pop.wav',0.4),(35.8,SFX+'pop.wav',0.4),(36.1,SFX+'pop.wav',0.4),(37.0,SFX+'ding.wav',0.3)]
inp=['-i','silent.mp4','-i','narr.mp3','-i','hwy.mp3']
flt=[f'[1:a]aresample=44100,aformat=channel_layouts=stereo,adelay={int(NO*1000)}:all=1[n]',
     f'[2:a]atrim=2:{2+T},asetpts=PTS-STARTPTS,volume=0.45,afade=t=in:d=0.4,afade=t=out:st={T-1.2}:d=1.2,aresample=44100,aformat=channel_layouts=stereo[b]']
lab=['[n]','[b]']
for i,(tt,f,v) in enumerate(E):
    inp+=['-i',f]; ms=int(tt*1000)
    extra=',atrim=0:0.9,afade=t=out:st=0.6:d=0.3' if 'rew' in f else (',atrim=0:5.5,afade=t=out:st=4.5:d=1' if 'pass' in f else '')
    flt.append(f'[{i+3}:a]aresample=44100,aformat=channel_layouts=stereo{extra},volume={v},adelay={ms}:all=1[s{i}]'); lab.append(f'[s{i}]')
flt.append(''.join(lab)+f'amix=inputs={len(lab)}:normalize=0:duration=longest,atrim=0:{T},loudnorm=I=-14:TP=-1.5[a]')
subprocess.run(['ffmpeg','-v','error','-y']+inp+['-filter_complex',';'.join(flt),'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','192k','-t',str(T),'-movflags','+faststart','final.mp4'],check=True)
print('ok')

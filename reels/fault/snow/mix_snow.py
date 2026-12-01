import json,subprocess
# sandbox: expects silent.mp4, narr.mp3, spec.json, sfx/  -> final.mp4
S=json.load(open('spec.json')); T=S['total']; NO=S['narrOffset']; t=S['t']
E=[(0,'whoosh_soft',.3),(0.05,'pop',.4),(3.7,'click',.45),(4.44,'ding',.35),(t[1],'whoosh_soft',.3),(t[2],'whoosh_snap',.3),(S['lightAt'],'pop',.3),(14.66,'click',.45),(t[3],'whoosh_soft',.25),(19.16,'ding',.35),(t[4],'whoosh_snap',.3),(S['iceAt'],'alert',.3),(24.14,'click',.45),(t[5],'whoosh_soft',.25),(26.98,'ding',.35),(t[6],'whoosh_fast',.3),(31.16,'click',.45),(t[7],'whoosh_soft',.3),(t[8],'whoosh_snap',.3)]
E+=[(x,'pop',.4) for x in S['summ']]
inp=['-i','silent.mp4','-i','narr.mp3','-stream_loop','-1','-i','sfx/car_bed.wav']
flt=[f'[1:a]aresample=44100,aformat=channel_layouts=stereo,adelay={int(NO*1000)}|{int(NO*1000)}[n]',
     f'[2:a]atrim=0:{T},asetpts=PTS-STARTPTS,volume=0.08,aresample=44100,aformat=channel_layouts=stereo[b]']; lab=['[n]','[b]']
for i,(tt,f,v) in enumerate(E):
    inp+=['-i',f'sfx/{f}.wav']; ms=max(0,int(tt*1000)); flt.append(f'[{i+3}:a]aresample=44100,aformat=channel_layouts=stereo,volume={v},adelay={ms}|{ms}[s{i}]'); lab.append(f'[s{i}]')
flt.append(''.join(lab)+f'amix=inputs={len(lab)}:normalize=0:duration=longest,atrim=0:{T},loudnorm=I=-14:TP=-1.5[a]')
subprocess.run(['ffmpeg','-v','error','-y']+inp+['-filter_complex',';'.join(flt),'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','192k','-t',str(T),'-movflags','+faststart','final.mp4'],check=True)
print('ok',len(E))

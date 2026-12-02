import json,subprocess
S=json.load(open('spec_mon.json')); T=S['total']; NO=S['narrOffset']; t=S['t']; M=S['mon']
E=[(0,'whoosh_soft',.3)]+[(x,'pop',.35) for x in S['hookTags']]
for i,m in enumerate(M):
    E+=[(t[i+1],'whoosh_snap',.3),(m['taunt'][0],'boing',.3),(m['fix'],'success',.3),(m['die']-0.25,'pop',.5)]
E+=[(S['forceAt'],'alert',.3),(S['spray1'],'whoosh_fast',.3),(S['tpmsAt'],'alert',.3),(S['hoseAt'],'click',.45),(S['chk'][0],'ding',.35),(S['chk'][1],'ding',.35),(t[5],'whoosh_soft',.3)]
E+=[(x,'pop',.4) for x in S['summ']]
inp=['-i','mon_silent.mp4','-i','mon.mp3','-stream_loop','-1','-i','sfx/car_bed.wav']
flt=[f'[1:a]aresample=44100,aformat=channel_layouts=stereo,adelay={int(NO*1000)}|{int(NO*1000)}[n]',f'[2:a]atrim=0:{T},asetpts=PTS-STARTPTS,volume=0.05,aresample=44100,aformat=channel_layouts=stereo[b]']; lab=['[n]','[b]']
for i,(tt,f,v) in enumerate(E):
    inp+=['-i',f'sfx/{f}.wav']; ms=max(0,int(tt*1000)); flt.append(f'[{i+3}:a]aresample=44100,aformat=channel_layouts=stereo,volume={v},adelay={ms}|{ms}[s{i}]'); lab.append(f'[s{i}]')
flt.append(''.join(lab)+f'amix=inputs={len(lab)}:normalize=0:duration=longest,atrim=0:{T},loudnorm=I=-14:TP=-1.5[a]')
subprocess.run(['ffmpeg','-v','error','-y']+inp+['-filter_complex',';'.join(flt),'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','192k','-t',str(T),'-movflags','+faststart','mon_final.mp4'],check=True)
print('ok',len(E))

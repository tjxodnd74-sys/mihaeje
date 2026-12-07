# 12/8 브레이크 잘못 vs 이렇게 (손글씨 낙서) mix — run in Higgsfield sandbox ~/rl/brk
# inputs: silent.mp4, narr.mp3 (vidIQ Chris x1.12), Epidemic: amb skid4 skid5 puddle downshift scr sizzle (.mp3), ~/rl/mon/sfx
import subprocess
T = 36.0; NO = 0.5; SFX = '/home/user/rl/mon/sfx/'
cuts = [3.0, 8.85, 11.75, 15.0, 17.35, 20.7, 22.9, 24.7, 28.85]
pens = [1.6, 3.7, 7.2, 9.4, 10.1, 13.6, 15.1, 18.2, 19.0, 21.6, 23.0, 25.4, 26.9, 29.0, 30.46, 31.42]
inp = ['-i', 'narr.mp3', '-i', 'amb.mp3', '-i', 'skid4.mp3', '-i', 'skid5.mp3', '-i', 'puddle.mp3', '-i', 'downshift.mp3', '-i', 'sizzle.mp3', '-i', 'scr.mp3', '-i', SFX + 'whoosh_soft.wav', '-i', SFX + 'ding.wav', '-i', SFX + 'click.wav']
fmt = 'aresample=44100,aformat=channel_layouts=stereo'
f = [f'[0:a]{fmt},adelay={int(NO*1000)}:all=1[n]',
     f'[1:a]atrim=5:{5+T},asetpts=N/SR/TB,volume=0.32,afade=t=in:d=0.3,afade=t=out:st={T-1.2}:d=1.2,{fmt}[amb]',
     # wrong: pumping skid (on 0.25 / off 0.25 from 0.3s)
     f"[2:a]atrim=0.2:2.9,asetpts=N/SR/TB,volume='if(lt(mod(t,0.5),0.25),1.0,0.12)':eval=frame,afade=t=out:st=2.4:d=0.3,{fmt},adelay=300:all=1[w]",
     # right: one long firm skid until stop
     f'[3:a]atrim=0.3:3.0,asetpts=N/SR/TB,volume=0.9,afade=t=out:st=2.2:d=0.5,{fmt},adelay=3350:all=1[r]',
     f'[4:a]atrim=2.6:7.2,asetpts=N/SR/TB,volume=1.0,afade=t=in:d=0.3,afade=t=out:st=3.9:d=0.7,{fmt},adelay=20300:all=1[p]',
     f'[5:a]atrim=4.4:7.4,asetpts=N/SR/TB,volume=0.6,afade=t=in:d=0.2,afade=t=out:st=2.4:d=0.6,{fmt},adelay=18150:all=1[ds]',
     f'[6:a]atrim=0:2.4,asetpts=N/SR/TB,volume=0.9,afade=t=out:st=1.8:d=0.6,{fmt},adelay=15050:all=1[sz]',
     f'[7:a]asplit={len(pens)}' + ''.join(f'[c{i}]' for i in range(len(pens))),
     f'[8:a]asplit={len(cuts)}' + ''.join(f'[v{i}]' for i in range(len(cuts))),
     f'[9:a]volume=0.3,{fmt},adelay=34000:all=1[dg]',
     f'[10:a]asplit=3[k0][k1][k2]']
lab = ['[n]', '[amb]', '[w]', '[r]', '[p]', '[ds]', '[sz]', '[dg]']
for i, tt in enumerate(pens):
    off = 0.6 + (i * 0.9) % 12
    f.append(f'[c{i}]atrim={off}:{off+0.5},asetpts=N/SR/TB,volume=0.45,afade=t=out:st=0.35:d=0.15,{fmt},adelay={int(tt*1000)}:all=1[cc{i}]'); lab.append(f'[cc{i}]')
for i, tt in enumerate(cuts):
    f.append(f'[v{i}]volume=0.28,{fmt},adelay={int((tt-0.05)*1000)}:all=1[vv{i}]'); lab.append(f'[vv{i}]')
for i, tt in enumerate([26.9, 27.5, 28.05]):
    f.append(f'[k{i}]volume=0.35,{fmt},adelay={int(tt*1000)}:all=1[kk{i}]'); lab.append(f'[kk{i}]')
f.append(''.join(lab) + f'amix=inputs={len(lab)}:normalize=0:duration=longest,atrim=0:{T},loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.7:level=false[a]')
subprocess.run(['ffmpeg', '-v', 'error', '-y'] + inp + ['-i', 'silent.mp4', '-filter_complex', ';'.join(f), '-map', '11:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', str(T), '-movflags', '+faststart', 'final.mp4'], check=True)
print('ok')

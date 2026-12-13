# 12/13 공감형 POV "좁은 골목에서 마주 오는 차랑 딱 마주침" real-SFX mix (Higgsfield sandbox, ~/rl/al)
# inputs (Epidemic Sound .mp3): amb beep pass hornL two dbl hornF heart scr sigh whoosh gulp + silent.mp4
import subprocess
ins = ['amb', 'beep', 'pass', 'hornL', 'two', 'dbl', 'hornF', 'heart', 'scr', 'sigh', 'whoosh', 'gulp']
I = {k: i for i, k in enumerate(ins)}
plan = []
def P(src, chain, delay): plan.append((src, chain, delay))
P('amb', "atrim=10:25.5,asetpts=N/SR/TB,volume=2.0,afade=t=in:d=0.3,afade=t=out:st=14.4:d=0.6", 0)
for d, off in [(1.0, 0.2), (3.6, 2.1), (3.9, 4.0), (9.9, 5.6)]:
    P('scr', f"atrim={off}:{off+0.5},asetpts=N/SR/TB,volume=0.5,afade=t=out:st=0.38:d=0.12", d)
P('heart', "atrim=0:2.6,asetpts=N/SR/TB,volume='0.4+0.1*t':eval=frame,afade=t=in:d=0.4", 4.6)
P('heart', "atrim=2.6:7.0,asetpts=N/SR/TB,atempo=1.3,volume=1.0,afade=t=out:st=2.9:d=0.5", 7.2)
P('dbl', "atrim=0:0.78,asetpts=N/SR/TB,volume=1.3", 4.9)
P('two', "atrim=0:0.38,asetpts=N/SR/TB,volume=1.6", 5.3)
P('hornL', "atrim=0:1.2,asetpts=N/SR/TB,volume=1.0,afade=t=out:st=1.0:d=0.2", 6.0)
P('gulp', "volume=1.4", 7.25)
P('two', "atrim=0:0.38,asetpts=N/SR/TB,volume=1.6", 7.5)
P('two', "atrim=0:0.38,asetpts=N/SR/TB,volume=1.6", 7.85)
P('hornF', "atrim=0:0.5,asetpts=N/SR/TB,volume=0.9,afade=t=out:st=0.38:d=0.12", 8.6)
P('beep', "atrim=10:12.5,asetpts=N/SR/TB,volume=3.0,afade=t=out:st=2.2:d=0.3", 9.7)
P('pass', "atrim=3:7.5,asetpts=N/SR/TB,volume=0.7,afade=t=in:d=0.4,afade=t=out:st=3.8:d=0.7", 11.4)
P('sigh', "atrim=0:2.2,asetpts=N/SR/TB,volume=1.7,afade=t=out:st=1.8:d=0.4", 13.6)
for c in [2.2, 3.4, 4.8, 5.8, 7.2, 8.4, 9.6, 12.2, 13.4]:
    P('whoosh', "atrim=0.2:0.85,asetpts=N/SR/TB,volume=0.35", c - 0.2)
cnt = {}
for s, _, _ in plan: cnt[s] = cnt.get(s, 0) + 1
fc = [f"[{I[s]}]asplit={n}" + ''.join(f"[{s}_{k}]" for k in range(n)) if n > 1 else f"[{I[s]}]anull[{s}_0]" for s, n in cnt.items()]
idx = {}
for j, (s, chain, d) in enumerate(plan):
    k = idx.get(s, 0); idx[s] = k + 1
    fc.append(f"[{s}_{k}]{chain},aresample=48000,adelay={int(d*1000)}:all=1[o{j}]")
fc.append(''.join(f"[o{j}]" for j in range(len(plan))) + f"amix=inputs={len(plan)}:normalize=0,atrim=0:15,aformat=sample_rates=48000:channel_layouts=stereo,loudnorm=I=-14:TP=-2:LRA=11,alimiter=limit=0.7:level=false[a]")
cmd = ['ffmpeg', '-y', '-v', 'error']
for k in ins: cmd += ['-i', k + '.mp3']
cmd += ['-filter_complex', ';'.join(fc), '-map', '[a]', 'mix.wav']
subprocess.run(cmd, check=True)
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'silent.mp4', '-i', 'mix.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', 'final.mp4'], check=True)

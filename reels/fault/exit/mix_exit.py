# 12/10 공감형 "출구 놓쳐서 후진하는데 뒤차가 빵빵" real-SFX mix (run inside Higgsfield sandbox, ~/rl/exit)
# inputs (Epidemic Sound .mp3): amb hornL hornF dbl two haz heart scr brake sigh away whoosh gulp + silent.mp4
# timeline: amb whole | scribble at doodles | brake 0.9 | hazard ticks 1.8~10.4 | heart 4.4~12.6 (faster from 7.4)
#   honk1 5.1 double tap + 5.5 | honk2 6.3 long | honk3 7.7/8.05 two-beeps | honk4 9.3 | gulp 7.55 | drive away 9.0 | sigh 12.9 | whoosh at cuts
import subprocess
ins = ['amb', 'hornL', 'hornF', 'dbl', 'two', 'haz', 'heart', 'scr', 'brake', 'sigh', 'away', 'whoosh', 'gulp']
I = {k: i for i, k in enumerate(ins)}
parts, labels = [], []
def add(src, chain, delay, name):
    parts.append(f"[{I[src]}]{chain},adelay={int(delay*1000)}:all=1[{name}]"); labels.append(f"[{name}]")
# split helper: each use gets its own asplit output
uses = {}
def use(src):
    uses[src] = uses.get(src, 0) + 1; return f"{src}{uses[src]}"
plan = []
def P(src, chain, delay): plan.append((src, chain, delay))
P('amb', "atrim=5:20.5,asetpts=N/SR/TB,volume=0.55,afade=t=in:d=0.3,afade=t=out:st=14.4:d=0.6", 0)
for i, (d, off) in enumerate([(0.15, 0.2), (0.55, 2.1), (1.2, 4.0), (3.7, 5.6), (4.2, 8.8), (9.0, 10.2), (11.5, 13.0)]):
    P('scr', f"atrim={off}:{off+0.5},asetpts=N/SR/TB,volume=0.5,afade=t=out:st=0.38:d=0.12", d)
P('brake', "atrim=0:1.6,asetpts=N/SR/TB,volume=0.45,afade=t=out:st=1.2:d=0.4", 0.85)
P('haz', "atrim=0:8.6,asetpts=N/SR/TB,volume=0.6,afade=t=out:st=8.2:d=0.4", 1.8)
P('heart', "atrim=0:3.0,asetpts=N/SR/TB,volume='0.4+0.08*t':eval=frame,afade=t=in:d=0.4", 4.4)
P('heart', "atrim=3.0:9.0,asetpts=N/SR/TB,atempo=1.3,volume=1.0,afade=t=out:st=4.2:d=0.4", 7.4)
P('dbl', "atrim=0:0.78,asetpts=N/SR/TB,volume=1.0", 5.1)
P('two', "atrim=0:0.38,asetpts=N/SR/TB,volume=1.0", 5.55)
P('hornL', "atrim=0:1.35,asetpts=N/SR/TB,volume=1.0,afade=t=out:st=1.15:d=0.2", 6.3)
P('two', "atrim=0:0.38,asetpts=N/SR/TB,volume=1.0", 7.7)
P('two', "atrim=0:0.38,asetpts=N/SR/TB,volume=1.0", 8.05)
P('gulp', "volume=1.4", 7.5)
P('away', "atrim=0:4.6,asetpts=N/SR/TB,volume=0.5,afade=t=in:d=0.3,afade=t=out:st=3.8:d=0.8", 9.0)
P('hornF', "atrim=0:0.6,asetpts=N/SR/TB,volume=0.9,afade=t=out:st=0.45:d=0.15", 9.3)
P('sigh', "atrim=0:2.2,asetpts=N/SR/TB,volume=1.7,afade=t=out:st=1.8:d=0.4", 12.9)
for c in [2.2, 3.4, 5.0, 6.0, 7.4, 8.6, 10.2, 11.2, 12.6]:
    P('whoosh', "atrim=0.2:0.85,asetpts=N/SR/TB,volume=0.35", c - 0.2)
cnt = {}
for src, _, _ in plan: cnt[src] = cnt.get(src, 0) + 1
fc = [f"[{I[s]}]asplit={n}" + ''.join(f"[{s}_{k}]" for k in range(n)) if n > 1 else f"[{I[s]}]anull[{s}_0]" for s, n in cnt.items()]
idx = {}
for j, (src, chain, d) in enumerate(plan):
    k = idx.get(src, 0); idx[src] = k + 1
    fc.append(f"[{src}_{k}]{chain},adelay={int(d*1000)}:all=1[o{j}]")
fc.append(''.join(f"[o{j}]" for j in range(len(plan))) + f"amix=inputs={len(plan)}:normalize=0,atrim=0:15,aformat=sample_rates=48000:channel_layouts=stereo,loudnorm=I=-14:TP=-2:LRA=11,alimiter=limit=0.7:level=false[a]")
cmd = ['ffmpeg', '-y', '-v', 'error']
for k in ins: cmd += ['-i', k + '.mp3']
cmd += ['-filter_complex', ';'.join(fc), '-map', '[a]', 'mix.wav']
subprocess.run(cmd, check=True)
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'silent.mp4', '-i', 'mix.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', 'final.mp4'], check=True)

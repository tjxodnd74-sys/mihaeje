# 12/16 공감형 POV "1차로 제한속도인데 뒤차가 번쩍번쩍" real-SFX mix (Higgsfield sandbox, ~/rl/bm)
# inputs (Epidemic Sound .mp3): amb hornL two sev pass heart sigh scr sig whoosh click + silent.mp4
import subprocess
ins = ['amb', 'hornL', 'two', 'sev', 'pass', 'heart', 'sigh', 'scr', 'sig', 'whoosh', 'click']
I = {k: i for i, k in enumerate(ins)}
plan = []
def P(src, chain, delay): plan.append((src, chain, delay))
def A(a, b, rest): return f"atrim={a}:{b},asetpts=N/SR/TB,{rest}"
P('amb', A(20, 35.5, "volume=0.28,afade=t=in:d=0.2,afade=t=out:st=14.3:d=0.7"), 0)
for d in [0.0, 0.5, 3.7, 4.2, 7.7, 8.15]: P('click', A(0, 0.16, "volume=1.5"), d)      # high-beam stalk
for d, o in [(0.8, 0.2), (4.2, 2.1), (6.7, 4.0), (9.1, 5.6), (12.45, 7.2)]: P('scr', A(o, o + 0.45, "volume=0.6,afade=t=out:st=0.33:d=0.12"), d)
P('heart', A(0, 5.2, "volume='0.5+0.14*t':eval=frame,afade=t=in:d=0.3"), 2.3)
P('heart', A(5.2, 10.4, "atempo=1.35,volume=1.5,afade=t=out:st=2.4:d=0.6"), 6.3)
P('two', "volume=1.0", 5.1); P('two', "volume=1.0", 5.55)
P('hornL', A(0, 1.25, "volume=2.6,afade=t=out:st=1.1:d=0.15"), 6.3)
P('sev', A(0, 0.5, "volume=0.7"), 7.75)
P('sig', A(0.02, 2.2, "volume=3.0"), 8.45)
P('pass', A(3.1, 6.6, "volume=1.1,afade=t=in:d=0.4,afade=t=out:st=2.6:d=0.9"), 9.9)
P('sigh', A(0, 0.95, "volume=1.5,afade=t=out:st=0.7:d=0.25"), 13.75)
for c in [2.2, 3.4, 5.0, 6.2, 7.6, 8.8, 11.0, 12.2, 13.6]: P('whoosh', A(0.45, 1.2, "volume=1.0"), c - 0.35)
cnt = {}
for s, _, _ in plan: cnt[s] = cnt.get(s, 0) + 1
fc = [f"[{I[s]}]asplit={n}" + ''.join(f"[{s}_{k}]" for k in range(n)) if n > 1 else f"[{I[s]}]anull[{s}_0]" for s, n in cnt.items()]
idx = {}
for j, (s, chain, d) in enumerate(plan):
    k = idx.get(s, 0); idx[s] = k + 1
    fc.append(f"[{s}_{k}]{chain},aresample=48000,adelay={int(d*1000)}:all=1[o{j}]")
fc.append(''.join(f"[o{j}]" for j in range(len(plan))) + f"amix=inputs={len(plan)}:normalize=0,atrim=0:15,aformat=sample_rates=48000:channel_layouts=stereo,loudnorm=I=-14:TP=-2:LRA=14,alimiter=limit=0.63:level=false[a]")
cmd = ['ffmpeg', '-y', '-v', 'error']
for k in ins: cmd += ['-i', k + '.mp3']
subprocess.run(cmd + ['-filter_complex', ';'.join(fc), '-map', '[a]', 'mix.wav'], check=True)
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'silent.mp4', '-i', 'mix.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', 'final.mp4'], check=True)

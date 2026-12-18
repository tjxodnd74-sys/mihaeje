# 12/19 공감형 POV "한 대 끼워 줬더니 뒤차가 빵빵" real-SFX mix (Higgsfield sandbox, ~/rl/cut)
# inputs (Epidemic Sound .mp3): amb x3 short long irr sig heart sigh scr whoosh pull + silent.mp4
import subprocess
ins = ['amb', 'x3', 'short', 'long', 'irr', 'sig', 'heart', 'sigh', 'scr', 'whoosh', 'pull']
I = {k: i for i, k in enumerate(ins)}
plan = []
def P(src, chain, delay): plan.append((src, chain, delay))
def A(a, b, rest): return f"atrim={a}:{b},asetpts=N/SR/TB,{rest}"
P('amb', A(8, 23.5, "volume=1.3,afade=t=in:d=0.1,afade=t=out:st=14.3:d=0.7"), 0)
P('pull', A(0.5, 3.2, "volume=0.75,afade=t=out:st=2.1:d=0.6"), 0)
P('sig', A(0.3, 2.5, "volume=9"), 0.1); P('sig', A(0.3, 1.6, "volume=10"), 3.5); P('sig', A(0.3, 3.6, "volume=10"), 4.85); P('sig', A(0.3, 1.7, "volume=10"), 12.15)
for d, o in [(0.35, 0.2), (3.6, 2.1), (5.2, 4.0), (6.5, 5.6), (8.6, 7.2)]: P('scr', A(o, o + 0.45, "volume=0.6,afade=t=out:st=0.33:d=0.12"), d)
P('pull', A(5, 7.6, "volume=0.7,afade=t=in:d=0.3,afade=t=out:st=1.9:d=0.7"), 6.6)
P('heart', A(0, 3.8, "volume='0.5+0.2*t':eval=frame,afade=t=in:d=0.3"), 4.9)
P('heart', A(3.8, 8.9, "atempo=1.35,volume=1.2,afade=t=out:st=3.3:d=0.4"), 8.5)
P('short', "volume=5.5", 8.6); P('long', A(0, 0.42, "volume=1.0,afade=t=out:st=0.34:d=0.08"), 9.0)
P('long', A(0, 1.25, "volume=1.25,afade=t=out:st=1.12:d=0.13"), 9.8)
P('x3', "volume=2.2", 11.05); P('irr', A(2.2, 3.1, "volume=3.5,afade=t=out:st=0.75:d=0.15"), 11.1)
P('pull', A(5, 8.0, "volume=1.0,afade=t=in:d=0.4,afade=t=out:st=2.2:d=0.8"), 12.1)
P('sigh', A(0, 1.2, "volume=0.6,afade=t=out:st=0.9:d=0.3"), 13.75)
for c in [2.3, 3.4, 4.8, 6.2, 8.5, 9.7, 11.0, 12.1, 13.6]: P('whoosh', A(0, 0.9, "volume=0.8"), c - 0.45)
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
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'silent.mp4', '-i', 'mix.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', '-shortest', 'final.mp4'], check=True)

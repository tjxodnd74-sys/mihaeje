# 12/22 공감형 POV "앞이 막혀서 섰는데 뒤차가 빵빵" real-SFX mix (Higgsfield sandbox, ~/rl/rs)
# inputs (Epidemic Sound .mp3): amb stop haz heart skid shorts short long sigh scr whoosh pull + silent.mp4
import subprocess
ins = ['amb', 'stop', 'haz', 'heart', 'skid', 'shorts', 'short', 'long', 'sigh', 'scr', 'whoosh', 'pull']
I = {k: i for i, k in enumerate(ins)}
plan = []
def P(src, chain, delay): plan.append((src, chain, delay))
def A(a, b, rest): return f"atrim={a}:{b},asetpts=N/SR/TB,{rest}"
P('amb', A(4, 19.5, "volume=1.3,afade=t=in:d=0.1,afade=t=out:st=14.3:d=0.7"), 0)
P('stop', A(4.5, 8.0, "volume=1.2,afade=t=in:d=0.2,afade=t=out:st=2.8:d=0.7"), 0)
P('haz', A(0, 10.9, "volume=1.4,afade=t=out:st=10.6:d=0.3"), 1.5)
for d, o in [(0.4, 0.2), (3.8, 1.0), (6.3, 0.6), (8.9, 1.4), (11.95, 0.3)]: P('scr', A(o, o + 0.45, "volume=0.6,afade=t=out:st=0.33:d=0.12"), d)
P('heart', A(0, 3.6, "volume='0.5+0.25*t':eval=frame,afade=t=in:d=0.3"), 3.7)
P('heart', A(3.6, 9.0, "atempo=1.35,volume=1.3,afade=t=out:st=3.6:d=0.2"), 7.3)
P('skid', A(0, 1.7, "volume=1.6,afade=t=out:st=1.35:d=0.35"), 5.95)
P('short', "volume=1.6", 8.8); P('short', "volume=1.6", 9.2); P('shorts', A(0, 0.45, "volume=1.5"), 9.85)
P('long', A(0, 0.9, "volume=1.3,afade=t=out:st=0.78:d=0.12"), 10.55)
P('pull', A(1.0, 4.2, "volume=0.9,afade=t=in:d=0.4,afade=t=out:st=2.4:d=0.8"), 12.0)
P('sigh', A(0, 1.4, "volume=0.7,afade=t=out:st=1.1:d=0.3"), 13.75)
for c in [2.6, 3.6, 5.4, 6.1, 7.6, 8.7, 10.4, 11.8, 13.6]: P('whoosh', A(0, 0.9, "volume=0.7"), c - 0.4)
cnt = {}
for s, _, _ in plan: cnt[s] = cnt.get(s, 0) + 1
fc = [f"[{I[s]}]asplit={n}" + ''.join(f"[{s}_{k}]" for k in range(n)) if n > 1 else f"[{I[s]}]anull[{s}_0]" for s, n in cnt.items()]
idx = {}
for j, (s, chain, d) in enumerate(plan):
    k = idx.get(s, 0); idx[s] = k + 1
    fc.append(f"[{s}_{k}]{chain},aresample=48000,adelay={int(d*1000)}:all=1[o{j}]")
fc.append(''.join(f"[o{j}]" for j in range(len(plan))) + f"amix=inputs={len(plan)}:normalize=0,atrim=0:15,aformat=sample_rates=48000:channel_layouts=stereo,loudnorm=I=-14:TP=-2:LRA=14,alimiter=limit=0.7:level=false[a]")
cmd = ['ffmpeg', '-y', '-v', 'error']
for k in ins: cmd += ['-i', k + '.mp3']
subprocess.run(cmd + ['-filter_complex', ';'.join(fc), '-map', '[a]', 'mix.wav'], check=True)
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'silent.mp4', '-i', 'mix.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', '-shortest', 'final.mp4'], check=True)

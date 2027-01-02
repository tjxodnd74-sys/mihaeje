# 1/3 공감형 POV "차로가 줄어드는데 아무도 안 끼워 줄 때" real-SFX mix (Higgsfield sandbox, ~/rl/zm)
# inputs (Epidemic Sound .mp3, downloaded fresh 1/2): amb short long heart tick sigh pull whoosh pen + silent.mp4
import subprocess
ins = ['amb', 'short', 'long', 'heart', 'tick', 'sigh', 'pull', 'whoosh', 'pen']
I = {k: i for i, k in enumerate(ins)}
plan = []
def P(src, chain, delay): plan.append((src, chain, delay))
def A(a, b, rest): return f"atrim={a}:{b},asetpts=N/SR/TB,{rest}"
P('amb', A(0, 15.5, "volume=1.4,afade=t=in:d=0.1,afade=t=out:st=14.3:d=0.7"), 0)
P('pull', A(3.0, 6.0, "volume=0.45,afade=t=in:d=0.2,afade=t=out:st=2.4:d=0.6"), 0.0)        # me rolling up to the cones
# turn signal ticks (every blink toggle 1/2.6 s) until merge done, then hazards
k = 0
while True:
    tt = 0.2 + k / 2.6; k += 1
    if tt > 14.9: break
    P('tick', A(0, 0.2, "volume=%.2f" % (1.1 if 2.5 <= tt < 9.0 or tt >= 12.1 else 0.55)), tt)
P('heart', A(0, 4.2, "volume='0.35+0.12*t':eval=frame,afade=t=in:d=0.3"), 3.3)
P('heart', A(4.2, 10.0, "atempo=1.3,volume=1.0,afade=t=out:st=3.9:d=0.5"), 7.5)
for d, v in [(4.55, 1.6), (5.15, 1.5), (5.3, 1.4), (9.7, 1.0), (11.3, 1.5)]: P('short', f"volume={v}", d)
P('long', A(0, 1.1, "volume=1.4,afade=t=out:st=0.95:d=0.15"), 7.5)
P('pull', A(7.5, 10.5, "volume=1.0,afade=t=in:d=0.3,afade=t=out:st=1.6:d=0.6"), 12.9)   # merge
P('sigh', A(0, 0.9, "volume=1.0,afade=t=out:st=0.7:d=0.2"), 13.95)
for c in [2.5, 4.9, 6.6, 9.0, 10.9, 12.1]: P('whoosh', A(0.15, 0.7, "volume=0.5"), c - 0.2)
for d in [0.15, 0.6, 1.2, 2.65, 6.7, 9.5, 12.55]: P('pen', A(0, 0.7, "volume=0.45"), d)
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

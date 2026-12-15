# 12/16 19:30 상식형 "커브 3가지" mix (Higgsfield sandbox ~/rl/cv): narr(타입캐스트 필재 1.1x, 0.5초 시작) + Epidemic(amb rain skid scr whoosh ding) + silent.mp4
import subprocess
T = 33.3; ins = ['narr', 'amb', 'rain', 'skid', 'scr', 'whoosh', 'ding']
I = {k: i for i, k in enumerate(ins)}; plan = []
def P(src, chain, delay): plan.append((src, chain, delay))
def A(a, b, rest): return f"atrim={a}:{b},asetpts=N/SR/TB,{rest}"
P('narr', "volume=1.0", 0.5)
P('amb', A(20, 46.2, "volume=0.45,afade=t=in:d=0.2,afade=t=out:st=25.8:d=0.4"), 0)
P('rain', A(10, 12.5, "volume=0.3,afade=t=in:d=0.12,afade=t=out:st=2.2:d=0.3"), 26.1)
P('amb', A(60, 64.9, "volume=0.45,afade=t=in:d=0.3,afade=t=out:st=4.0:d=0.9"), 28.4)
P('skid', A(0.3, 2.9, "volume=0.75,afade=t=out:st=2.0:d=0.6"), 1.25)
for i, d in enumerate([1.5, 2.9, 4.9, 6.05, 7.75, 8.15, 8.55, 10.0, 11.2, 12.8, 13.6, 14.5, 15.3, 17.2, 18.1, 19.2, 23.1, 24.95, 27.2, 28.65, 29.15, 29.75]):
    o = [0.0, 0.4, 1.1, 1.7][i % 4]; P('scr', A(o, o + 0.38, "volume=0.35,afade=t=out:st=0.28:d=0.1"), d)
for c in [4.3, 7.5, 9.35, 12.25, 14.0, 16.5, 21.3, 23.75, 26.15, 28.5]: P('whoosh', A(0.95, 1.9, "volume=0.45,afade=t=out:st=0.75:d=0.2"), c - 0.5)
for d in [6.55, 15.35, 25.0, 30.2]: P('ding', "volume=3.0", d)
cnt = {}
for s, _, _ in plan: cnt[s] = cnt.get(s, 0) + 1
fc = [f"[{I[s]}]asplit={n}" + ''.join(f"[{s}_{k}]" for k in range(n)) if n > 1 else f"[{I[s]}]anull[{s}_0]" for s, n in cnt.items()]
idx = {}
for j, (s, chain, d) in enumerate(plan):
    k = idx.get(s, 0); idx[s] = k + 1
    fc.append(f"[{s}_{k}]aresample=48000,{chain},adelay={int(d*1000)}:all=1[o{j}]")
fc.append(''.join(f"[o{j}]" for j in range(len(plan))) + f"amix=inputs={len(plan)}:normalize=0,atrim=0:{T},aformat=sample_rates=48000:channel_layouts=stereo,loudnorm=I=-14:TP=-2:LRA=11,alimiter=limit=0.63:level=false[a]")
cmd = ['ffmpeg', '-y', '-v', 'error']
for k in ins: cmd += ['-i', k + '.mp3']
subprocess.run(cmd + ['-filter_complex', ';'.join(fc), '-map', '[a]', 'mix.wav'], check=True)
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'silent.mp4', '-i', 'mix.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', 'final.mp4'], check=True)

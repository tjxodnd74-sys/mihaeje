# 12/31 공감형 POV "노란불에 섰는데 뒤차가 빵빵" real-SFX mix (Higgsfield sandbox, ~/rl/yl)
# inputs (Epidemic Sound .mp3, downloaded fresh 12/30): amb brk scr short long heart pass sigh pull whoosh pen + silent.mp4
import subprocess
ins = ['amb', 'brk', 'scr', 'short', 'long', 'heart', 'pass', 'sigh', 'pull', 'whoosh', 'pen']
I = {k: i for i, k in enumerate(ins)}
plan = []
def P(src, chain, delay): plan.append((src, chain, delay))
def A(a, b, rest): return f"atrim={a}:{b},asetpts=N/SR/TB,{rest}"
P('amb', A(10, 25.5, "volume=1.3,afade=t=in:d=0.1,afade=t=out:st=14.3:d=0.7"), 0)
P('pass', A(2.3, 4.6, "volume=0.9,afade=t=out:st=1.9:d=0.4"), 0.0)                      # S1 goes through on yellow
P('brk', A(0, 1.5, "volume=0.6,afade=t=out:st=1.2:d=0.3"), 1.2)                           # me: 끼익
P('scr', A(0, 1.6, "volume=0.95,afade=t=out:st=1.3:d=0.3"), 1.7)                          # rear car: 끼이익
P('heart', A(0, 4.8, "volume='0.4+0.1*t':eval=frame,afade=t=in:d=0.3"), 2.9)
P('heart', A(4.8, 11.0, "atempo=1.3,volume=1.0,afade=t=out:st=4.3:d=0.4"), 7.7)
for d, v in [(2.9, 1.6), (4.9, 1.6), (5.4, 1.5), (5.6, 1.4), (11.3, 1.5)]: P('short', f"volume={v}", d)
P('long', A(0, 1.15, "volume=1.4,afade=t=out:st=1.0:d=0.15"), 7.7)
for tp in [9.0, 9.4, 9.8, 10.2, 10.6]: P('pass', A(2.3, 4.6, "volume=0.75,afade=t=out:st=1.9:d=0.4"), tp - 0.9)   # cross traffic 쌩—
for tp in [5.0, 5.6, 6.2, 6.8, 7.2, 7.8, 8.2]: P('pass', A(2.3, 4.6, "volume=0.22,afade=t=out:st=1.9:d=0.4"), tp - 0.9)
P('pull', A(7.5, 10.5, "volume=1.0,afade=t=in:d=0.3,afade=t=out:st=1.8:d=0.6"), 13.05)
P('sigh', A(0, 1.6, "volume=0.9,afade=t=out:st=1.3:d=0.3"), 13.4)
for c in [2.4, 4.8, 6.4, 8.9, 10.9, 12.3]: P('whoosh', A(0, 0.9, "volume=0.5"), c - 0.35)
for d in [0.15, 0.4, 2.5, 3.4, 6.5, 12.55]: P('pen', "volume=0.45", d)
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

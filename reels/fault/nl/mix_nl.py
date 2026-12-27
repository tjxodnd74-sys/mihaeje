# 12/28 공감형 POV "비보호 좌회전 기다리는데 뒤차가 빵빵" real-SFX mix (Higgsfield sandbox, ~/rl/nl)
# inputs (Epidemic Sound .mp3, downloaded fresh): amb pass pass2 sig heart short long sigh scr whoosh pull + silent.mp4
import subprocess
ins = ['amb', 'pass', 'pass2', 'sig', 'heart', 'short', 'long', 'sigh', 'scr', 'whoosh', 'pull']
I = {k: i for i, k in enumerate(ins)}
plan = []
def P(src, chain, delay): plan.append((src, chain, delay))
def A(a, b, rest): return f"atrim={a}:{b},asetpts=N/SR/TB,{rest}"
P('amb', A(5, 20.5, "volume=1.2,afade=t=in:d=0.1,afade=t=out:st=14.3:d=0.7"), 0)
P('sig', A(0, 9.0, "volume=0.8"), 0); P('sig', A(0, 4.6, "volume=0.8,afade=t=out:st=4.2:d=0.4"), 9.0)
for d in [0.3, 1.5, 2.6, 3.7, 6.3, 7.4, 8.6]: P('pass', A(0, 2.6, "volume=0.55,afade=t=out:st=2.2:d=0.4"), max(0, d - 1.1))
P('pass2', A(16.5, 20.0, "volume=1.5,afade=t=in:d=0.3,afade=t=out:st=3.0:d=0.5"), 2.8)
P('pass', A(0, 2.6, "asetrate=44100*0.8,aresample=44100,volume=0.9,afade=t=out:st=2.6:d=0.5"), 8.16)
for d, o in [(0.15, 0.0), (0.5, 0.3), (3.9, 0.1), (4.85, 0.4), (10.8, 0.2)]: P('scr', A(o, o + 0.45, "volume=0.6,afade=t=out:st=0.33:d=0.12"), d)
P('heart', A(0, 5.6, "volume='0.45+0.12*t':eval=frame,afade=t=in:d=0.4"), 2.4)
P('heart', A(5.6, 9.0, "atempo=1.3,volume=1.2,afade=t=out:st=2.4:d=0.2"), 8.0)
P('short', "volume=1.6", 6.5); P('short', "volume=1.6", 6.9); P('short', "volume=1.5", 7.25)
P('long', A(0, 1.15, "volume=1.3,afade=t=out:st=1.0:d=0.15"), 9.3)
P('pull', A(1.0, 4.4, "volume=0.9,afade=t=in:d=0.3,afade=t=out:st=2.6:d=0.8"), 10.7)
P('sigh', A(0, 1.6, "volume=0.8,afade=t=out:st=1.3:d=0.3"), 13.55)
for c in [2.4, 3.5, 5.5, 6.4, 8.0, 9.2, 10.6, 13.4]: P('whoosh', A(0, 0.9, "volume=0.6"), c - 0.35)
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

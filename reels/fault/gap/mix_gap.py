# 12/11 상식형 "앞차 거리 2초 법칙" mix (run inside Higgsfield sandbox, ~/rl/gap)
# inputs: narr.wav (vidIQ Chris x1.1, starts 0.5s) + Epidemic Sound .mp3: amb rain ding buzz scr tick paper whoosh pass + silent.mp4
import subprocess
ins = ['narr.wav', 'amb.mp3', 'rain.mp3', 'ding.mp3', 'buzz.mp3', 'scr.mp3', 'tick.mp3', 'paper.mp3', 'whoosh.mp3', 'pass.mp3']
key = [i.split('.')[0] for i in ins]
I = {k: n for n, k in enumerate(key)}
plan = []
def P(src, chain, delay): plan.append((src, chain, delay))
P('narr', "volume=1.0", 0.5)
P('amb', "atrim=10:30.4,asetpts=N/SR/TB,volume=0.28,afade=t=in:d=0.3,afade=t=out:st=20.0:d=0.4", 0)
P('amb', "atrim=40:49.6,asetpts=N/SR/TB,volume=0.28,afade=t=in:d=0.4,afade=t=out:st=9.0:d=0.6", 24.4)
P('rain', "atrim=5:9.2,asetpts=N/SR/TB,volume=0.55,afade=t=in:d=0.15,afade=t=out:st=3.8:d=0.3", 20.3)
P('pass', "atrim=1.2:6.8,asetpts=N/SR/TB,volume=0.45,afade=t=out:st=5.0:d=0.6", 4.0)
for d in [9.86, 10.86, 12.8]:
    P('tick', "atrim=0:0.3,asetpts=N/SR/TB,volume=1.1", d)
P('ding', "atrim=0:1.1,asetpts=N/SR/TB,volume=0.5", 11.7)
P('buzz', "volume=0.35,afade=t=out:st=0.9:d=0.4", 13.4)
for i, d in enumerate([0.9, 2.4, 4.9, 6.9, 16.8, 17.9, 21.6, 22.6, 24.9, 26.9]):
    off = [0.0, 0.6, 1.2, 1.8][i % 4]
    P('scr', f"atrim={off}:{off+0.4},asetpts=N/SR/TB,volume=0.35,afade=t=out:st=0.3:d=0.1", d)
for c in [3.9, 8.2, 12.0, 16.4, 20.4, 24.4, 28.0]:
    P('whoosh', "atrim=0.19:0.89,asetpts=N/SR/TB,volume=0.3", c - 0.35)
P('paper', "atrim=0:0.75,asetpts=N/SR/TB,volume=0.6", 28.0)
cnt = {}
for s, _, _ in plan: cnt[s] = cnt.get(s, 0) + 1
fc = [f"[{I[s]}]asplit={n}" + ''.join(f"[{s}_{k}]" for k in range(n)) if n > 1 else f"[{I[s]}]anull[{s}_0]" for s, n in cnt.items()]
idx = {}
for j, (s, chain, d) in enumerate(plan):
    k = idx.get(s, 0); idx[s] = k + 1
    fc.append(f"[{s}_{k}]{chain},aresample=48000,adelay={int(d*1000)}:all=1[o{j}]")
fc.append(''.join(f"[o{j}]" for j in range(len(plan))) + f"amix=inputs={len(plan)}:normalize=0,atrim=0:34,aformat=sample_rates=48000:channel_layouts=stereo,loudnorm=I=-14:TP=-2:LRA=11,alimiter=limit=0.7:level=false[a]")
cmd = ['ffmpeg', '-y', '-v', 'error']
for f in ins: cmd += ['-i', f]
cmd += ['-filter_complex', ';'.join(fc), '-map', '[a]', 'mix.wav']
subprocess.run(cmd, check=True)
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'silent.mp4', '-i', 'mix.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', 'final.mp4'], check=True)

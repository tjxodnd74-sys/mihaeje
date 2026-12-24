# 12/25 POV 자리 맡기 믹스 (나레이션 없음). Higgsfield sandbox ~/rl/pk
# amb horn steps blink pull = Epidemic 실제 소리 / pack.mp3 = 태웅 효과음 팩(0s 수상한 바이올린, 12s 슬픈 트롬본, 18s 부드러운 휙)
import subprocess
ins = ['amb', 'horn', 'steps', 'blink', 'pull', 'pack']
I = {k: i for i, k in enumerate(ins)}; plan = []
P = lambda s, c, d: plan.append((s, c, d)); A = lambda a, b, r: f"atrim={a}:{b},asetpts=PTS-STARTPTS,{r}"
P('amb', A(8, 23, "volume=0.55,afade=t=in:d=0.1,afade=t=out:st=14.2:d=0.8"), 0)
P('steps', A(0.38, 1.45, "volume=2.2,afade=t=out:st=0.95:d=0.12"), 0.0)
P('blink', A(0.33, 5.6, "volume=0.9"), 0.0); P('blink', A(0.33, 5.6, "volume=0.6"), 5.27)
for c in [2.1, 3.4, 5.2, 6.4, 7.8, 9.2, 10.5, 11.6, 13.5]: P('pack', A(18, 19.7, "volume=0.28"), max(0, c - 0.25))
P('pack', A(0, 3.6, "volume=0.36,afade=t=out:st=2.5:d=0.5"), 2.5)
for d, v in [(6.65, 4.2), (7.0, 4.2), (7.25, 4.6), (7.45, 4.6), (8.5, 4.6), (8.7, 4.6), (8.9, 5.0)]: P('horn', A(0, 0.3, f"volume={v*1.4:.2f}"), d)
P('pull', A(0.45, 3.0, "volume=2.0,afade=t=in:d=0.1,afade=t=out:st=1.9:d=0.6"), 11.5)
P('pack', A(12, 17, "volume=0.34,afade=t=out:st=1.5:d=0.1"), 13.45)
cnt = {}
for s, _, _ in plan: cnt[s] = cnt.get(s, 0) + 1
fc = [f"[{I[s]}]asplit={n}" + ''.join(f"[{s}_{k}]" for k in range(n)) if n > 1 else f"[{I[s]}]anull[{s}_0]" for s, n in cnt.items()]; idx = {}
for j, (s, c, d) in enumerate(plan):
    k = idx.get(s, 0); idx[s] = k + 1; fc.append(f"[{s}_{k}]{c},aresample=48000,aformat=channel_layouts=stereo,adelay={int(d*1000)}:all=1[o{j}]")
fc.append(''.join(f"[o{j}]" for j in range(len(plan))) + f"amix=inputs={len(plan)}:normalize=0,atrim=0:15,loudnorm=I=-14:TP=-1.5:LRA=14,alimiter=limit=0.8:level=false,aresample=48000[a]")
cmd = ['ffmpeg', '-nostdin', '-y', '-v', 'error']
for k in ins: cmd += ['-i', k + '.mp3']
subprocess.run(cmd + ['-filter_complex', ';'.join(fc), '-map', '[a]', 'mix.wav'], check=True)
subprocess.run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-i', 'silent.mp4', '-i', 'mix.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-t', '15', 'final.mp4'], check=True)

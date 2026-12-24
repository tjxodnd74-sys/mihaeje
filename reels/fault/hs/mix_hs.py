# 12/25 19:30 상식형 오르막 출발(화이트보드 마커) — Higgsfield sandbox ~/rl/hs, 마지막 단계 vmix(목소리 우선)
# silent.mp4 = 영상 + 필재 나레이션(0.6초부터 실림). 효과음 = 이번 편에서 새로 받은 Epidemic 실제 소리
import sys; sys.path.insert(0, '.'); import vmix
T = 32.0
pen = [0.3, 2.0, 6.36, 7.2, 8.6, 11.0, 13.0, 15.5, 16.8, 19.6, 20.5, 26.2, 27.4, 27.9, 28.4]
E = [(t, 'pen.mp3', 1.3, (0.5 + (i % 6) * 1.6, 0.5 + (i % 6) * 1.6 + 0.5)) for i, t in enumerate(pen)]
E += [(t - 0.05, 'wipe.mp3', 0.8, None) for t in [2.6, 4.8, 8.6, 10.6, 14.6, 19.0, 23.8, 27.0]]
E += [(1.5, 'horn.mp3', 1.0, None), (1.78, 'horn.mp3', 1.0, None), (1.9, 'squeak.mp3', 0.7, None),
      (26.35, 'horn.mp3', 1.0, None), (26.62, 'horn.mp3', 1.0, None), (26.7, 'squeak.mp3', 0.6, None), (25.95, 'buzz.mp3', 0.6, None)]
for a, b in [(6.4, 8.6), (15.5, 16.7), (19.6, 22.9), (23.95, 25.95)]: E.append((a, 'tick.mp3', 0.6, (0.0, min(4.3, b - a))))
E.append((19.6 + 4.3, 'tick.mp3', 0.0, None))
E += [(t, 'chime.mp3', 0.55, None) for t in [8.6, 16.7, 22.9]]
E += [(8.6, 'pull.mp3', 0.7, (1.0, 3.0)), (16.7, 'pull.mp3', 0.7, (1.0, 3.3)), (22.9, 'pull.mp3', 0.6, (1.0, 1.9)), (27.0, 'pull.mp3', 0.6, (3.0, 8.0))]
E = [x for x in E if x[2] > 0]
F = 'aresample=44100,aformat=channel_layouts=stereo'
inp = ['-i', 'silent.mp4', '-i', 'amb.mp3']
flt = [f'[0:a]{F},volume=1[n]', f'[1:a]atrim=20:{T + 20},asetpts=PTS-STARTPTS,volume=0.8,afade=t=in:d=0.2,afade=t=out:st={T - 1}:d=1,{F}[b]']
lab = ['[n]', '[b]']
for i, (tt, f, v, tr) in enumerate(E):
    inp += ['-i', f]; d = (tr[1] - tr[0]) if tr else 0
    x = f',atrim={tr[0]}:{tr[1]},asetpts=PTS-STARTPTS,afade=t=in:d=0.03,afade=t=out:st={max(0, d - .25)}:d=0.25' if tr else ''
    flt.append(f'[{i + 2}:a]{F}{x},volume={v},adelay={int(max(0, tt) * 1000)}:all=1[s{i}]'); lab.append(f'[s{i}]')
print(vmix.run(inp, flt, lab, T, 'final.mp4'))

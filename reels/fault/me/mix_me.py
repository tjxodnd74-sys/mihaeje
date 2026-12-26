# 12/26 상식형 고속도로 출구 놓쳤을 때 (게임 화면 CHOICE) — Higgsfield sandbox ~/rl/me, 마지막 단계 vmix
# silent.mp4 = 영상 + 필재 나레이션(0.6초부터 실려 있음)
import sys
sys.path.insert(0, '.'); import vmix
T = 31.6
E = [(1.55, 'squeal.mp3', 0.8, None), (1.95, 'horn.mp3', 0.6, None), (2.1, 'horn.mp3', 0.6, None),
     (1.9, 'sel.mp3', 0.6, None), (2.35, 'buzz.mp3', 0.45, None), (2.85, 'sel.mp3', 0.6, None), (3.0, 'ok.mp3', 0.5, None),
     (5.55, 'squeal.mp3', 0.7, None), (5.9, 'horn.mp3', 0.55, None), (10.7, 'rev.mp3', 0.35, (0.0, 2.4)), (11.25, 'buzz.mp3', 0.4, None),
     (12.15, 'buzz.mp3', 0.4, None), (13.0, 'stamp.mp3', 0.8, None), (18.3, 'beep.mp3', 0.6, None), (22.35, 'beep.mp3', 0.6, None),
     (24.2, 'stamp.mp3', 0.8, None), (24.3, 'kaching.mp3', 0.5, None), (25.3, 'sel.mp3', 0.4, None), (25.55, 'sel.mp3', 0.4, None),
     (25.8, 'sel.mp3', 0.4, None), (26.0, 'buzz.mp3', 0.3, None), (27.6, 'clear.mp3', 0.6, None)]
for c in [27.85, 28.2, 28.55, 28.95, 29.3]: E.append((c, 'sel.mp3', 0.25, None))
for c in [4.15, 8.15, 10.35, 14.95, 17.5, 21.5, 24.95]: E.append((c - 0.25, 'whoosh.mp3', 0.25, None))
inp = ['-i', 'silent.mp4', '-i', 'amb.mp3']
flt = ['[0:a]aresample=44100,aformat=channel_layouts=stereo[n]',
       f'[1:a]atrim=5:{T+5},asetpts=PTS-STARTPTS,volume=0.8,afade=t=in:d=0.2,afade=t=out:st={T-1.5}:d=1.5,aresample=44100,aformat=channel_layouts=stereo[b]']
lab = ['[n]', '[b]']
for i, (tt, f, v, tr) in enumerate(E):
    inp += ['-i', f]
    extra = f',atrim={tr[0]}:{tr[1]},asetpts=PTS-STARTPTS,afade=t=out:st={tr[1]-tr[0]-0.3}:d=0.3' if tr else ''
    flt.append(f'[{i+2}:a]aresample=44100,aformat=channel_layouts=stereo{extra},volume={v},adelay={int(tt*1000)}:all=1[s{i}]'); lab.append(f'[s{i}]')
vmix.run(inp, flt, lab, T, 'final.mp4', gap=7.0)

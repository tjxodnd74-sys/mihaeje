# 12/24 상식형 긴 내리막 엔진 브레이크 (게임 화면 QUEST) — Higgsfield sandbox ~/rl/dh, 마지막 단계 vmix(목소리 우선)
# silent.mp4 = 영상 + 필재 나레이션(atempo 1.04, 0.6초부터 이미 실려 있음)
import sys
sys.path.insert(0, '.'); import vmix
T = 34.3
E = [(0.3, 'squeal.mp3', 0.35, (0.4, 2.6)), (2.35, 'sizzle.mp3', 0.9, (0.0, 3.2)), (3.0, 'alarm.mp3', 0.45, (0.0, 2.0)),
     (0.2, 'pass.mp3', 0.6, None), (25.6, 'pass.mp3', 0.6, None),
     (15.05, 'gear.mp3', 0.5, None), (16.2, 'gear.mp3', 0.5, None), (17.05, 'gear.mp3', 0.5, None), (24.75, 'gear.mp3', 0.5, None),
     (16.25, 'rev.mp3', 0.28, (2.0, 4.2)), (17.1, 'rev.mp3', 0.28, (2.0, 4.0)), (25.2, 'alarm.mp3', 0.4, (0.0, 1.6)),
     (28.05, 'ach.mp3', 0.6, None)]
for c in [28.45, 28.9, 29.35, 30.0]: E.append((c, 'gear.mp3', 0.25, None))
for c in [2.4, 4.0, 5.1, 10.8, 14.0, 18.3, 21.0, 24.4]: E.append((c - 0.25, 'whoosh.mp3', 0.2, None))
inp = ['-i', 'silent.mp4', '-i', 'amb.mp3']
flt = ['[0:a]aresample=44100,aformat=channel_layouts=stereo[n]',
       f'[1:a]atrim=20:{T+20},asetpts=PTS-STARTPTS,volume=0.8,afade=t=in:d=0.2,afade=t=out:st={T-1.2}:d=1.2,aresample=44100,aformat=channel_layouts=stereo[b]']
lab = ['[n]', '[b]']
for i, (tt, f, v, tr) in enumerate(E):
    inp += ['-i', f]
    extra = f',atrim={tr[0]}:{tr[1]},asetpts=PTS-STARTPTS,afade=t=out:st={tr[1]-tr[0]-0.3}:d=0.3' if tr else ''
    flt.append(f'[{i+2}:a]aresample=44100,aformat=channel_layouts=stereo{extra},volume={v},adelay={int(tt*1000)}:all=1[s{i}]'); lab.append(f'[s{i}]')
vmix.run(inp, flt, lab, T, 'final.mp4', gap=8.0)

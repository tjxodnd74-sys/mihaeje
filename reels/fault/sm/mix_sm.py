# 12/22 19:30 상식형 사이드미러 맞추기 (게임 화면) — Higgsfield sandbox ~/rl/sm, 마지막 단계 vmix(목소리 우선)
# silent.mp4 = 영상 + 필재 나레이션(0.6초부터 이미 실려 있음)
import subprocess, sys
sys.path.insert(0, '.'); import vmix
T = 35.0
E = [(1.0, 'err.mp3', 1.0, None), (2.45, 'pass.mp3', 0.8, (0.6, 3.2)),
     (7.8, 'click.mp3', 0.5, None), (13.9, 'click.mp3', 0.5, None), (22.7, 'click.mp3', 0.5, None),
     (10.0, 'motor.mp3', 1.2, (0.2, 2.6)), (15.6, 'motor.mp3', 1.2, (0.2, 2.0)),
     (12.6, 'ok.mp3', 0.8, None), (17.5, 'ok.mp3', 0.8, None), (20.0, 'ok.mp3', 0.8, None), (24.9, 'ok.mp3', 0.8, None),
     (32.9, 'clear.mp3', 0.9, None)]
for c in [4.85, 7.75, 13.85, 18.6, 22.65, 26.25, 29.4, 32.6]: E.append((c - 0.3, 'whoosh.mp3', 0.3, None))
inp = ['-i', 'silent.mp4', '-i', 'amb.mp3']
flt = ['[0:a]aresample=44100,aformat=channel_layouts=stereo[n]',
       f'[1:a]atrim=10:{T+10},asetpts=PTS-STARTPTS,volume=1.0,afade=t=in:d=0.2,afade=t=out:st={T-1.2}:d=1.2,aresample=44100,aformat=channel_layouts=stereo[b]']
lab = ['[n]', '[b]']
for i, (tt, f, v, tr) in enumerate(E):
    inp += ['-i', f]
    extra = f',atrim={tr[0]}:{tr[1]},asetpts=PTS-STARTPTS,afade=t=out:st={tr[1]-tr[0]-0.3}:d=0.3' if tr else ''
    flt.append(f'[{i+2}:a]aresample=44100,aformat=channel_layouts=stereo{extra},volume={v},adelay={int(tt*1000)}:all=1[s{i}]'); lab.append(f'[s{i}]')
vmix.run(inp, flt, lab, T, 'final.mp4')

# 12/31 19:30 상식형 차로 바꾸기 3단계(손글씨 새 틀: 레퍼런스 @_kate_home_ 큰 두 줄 가운데 자막 + 3D 위 펜 낙서 + 끝 찢은 공책 요약)
# Higgsfield sandbox ~/rl/lc 에서 실행, 마지막 단계 vmix. silent.mp4 = 영상만, narr.mp3 = 필재 1.1(0.7초부터)
# 효과음 = 이번 편에서 새로 받은 Epidemic 실제 소리: amb=차 안 시내 주행, tick=깜빡이·비상등 틱톡, scr=급제동 끼익, horn=짧은 경적,
# whoosh=장면 전환, pen=마커 낙서, paper=종이 미끄러짐(요약 공책), check=펜 체크
import sys; sys.path.insert(0, '.'); import vmix
T = 30.6
E = [(0, 'amb.mp3', 0.5, (20, 50.6))]
for a, b, off in [(0.5, 1.9, 0), (4.0, 15.9, 0), (15.9, 20.5, 0.5), (20.9, 22.6, 1.0)]: E.append((a, 'tick.mp3', 0.5, (off, off + b - a)))
E += [(1.5, 'scr.mp3', 0.55, (0, 1.6)), (1.9, 'horn.mp3', 0.6, None), (2.45, 'horn.mp3', 0.55, None)]
E += [(c - 0.3, 'whoosh.mp3', 0.4, (0, 0.8)) for c in [4.0, 18.0, 20.6, 22.9, 27.6]]
E += [(t, 'pen.mp3', 0.5, None) for t in [0.15, 4.25, 8.6, 9.2, 12.1, 13.6, 16.3, 17.0, 18.1, 18.6, 21.2, 23.05, 24.8]]
E += [(27.6, 'paper.mp3', 0.6, None)] + [(t, 'check.mp3', 0.6, None) for t in [27.9, 28.25, 28.6, 28.95]]
F = 'aresample=44100,aformat=channel_layouts=stereo'
inp = ['-i', 'silent.mp4', '-i', 'narr.mp3']
flt = [f'[1:a]{F},adelay=700:all=1[n]']
lab = ['[n]']
for i, (tt, f, v, tr) in enumerate(E):
    inp += ['-i', f]; d = (tr[1] - tr[0]) if tr else 0
    x = f',atrim={tr[0]}:{tr[1]},asetpts=PTS-STARTPTS,afade=t=in:d=0.08,afade=t=out:st={max(0, d - .25)}:d=0.25' if tr else ''
    flt.append(f'[{i + 2}:a]{F}{x},volume={v},adelay={int(max(0, tt) * 1000)}:all=1[s{i}]'); lab.append(f'[s{i}]')
print(vmix.run(inp, flt, lab, T, 'final.mp4', gap=8.0))

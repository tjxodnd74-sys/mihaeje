# 2027-01-01 상식형 '고속도로 1차로는 추월할 때만'(게임 화면 새 틀: 아케이드 판정 + 세로 미니맵 + RESULT 보드)
# Higgsfield sandbox ~/rl/fl 에서 실행, 마지막 단계 vmix. silent.mp4 = 영상만, narr.mp3 = 필재 1.1(22.8초, 문장 덩어리 7개로 잘라 사이에 틈)
# 효과음 = 이번 편에서 새로 받은 Epidemic 실제 소리: amb=고속도로 차 지나가는 앰비언스, horn=짧은 경적, buzz=오답 부저(PENALTY),
# pass=차 한 대 쌩 지나감, tick=깜빡이, whoosh=장면 전환, lvl=아케이드 레벨업(GOOD/OK), win=레트로 별 획득(PERFECT·RESULT)
import sys; sys.path.insert(0, '.'); import vmix
T = 30.5
SEG = [(0, 4.56, 0.6), (4.56, 9.03, 5.34), (9.03, 10.16, 10.23), (10.16, 12.92, 11.68), (12.92, 15.11, 15.48), (15.11, 18.21, 18.53), (18.21, 22.83, 22.67)]
E = [(0, 'amb.mp3', 0.45, (5, 35.5))]
E += [(1.2, 'horn.mp3', 0.5, None), (1.75, 'horn.mp3', 0.45, None), (3.35, 'buzz.mp3', 0.6, None)]
E += [(2.4, 'pass.mp3', 0.5, (0, 3.2)), (20.4, 'pass.mp3', 0.55, (0, 3.2))]
E += [(c - 0.3, 'whoosh.mp3', 0.45, None) for c in [10.2, 22.6, 27.2]]
E += [(12.2, 'tick.mp3', 0.5, (0, 2.3)), (19.1, 'tick.mp3', 0.5, (0, 2.1))]
E += [(t, 'lvl.mp3', 0.55, None) for t in [14.4, 17.6, 25.0]] + [(21.1, 'win.mp3', 0.55, None), (27.5, 'win.mp3', 0.5, None)]
F = 'aresample=44100,aformat=channel_layouts=stereo'
inp = ['-i', 'silent.mp4', '-i', 'narr.mp3']
flt = [f'[1:a]{F},asplit={len(SEG)}' + ''.join(f'[a{i}]' for i in range(len(SEG)))]
for i, (a, b, o) in enumerate(SEG): flt.append(f'[a{i}]atrim={a}:{b},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st={b - a - 0.04:.2f}:d=0.04,adelay={int(o * 1000)}:all=1[n{i}]')
flt.append(''.join(f'[n{i}]' for i in range(len(SEG))) + f'amix=inputs={len(SEG)}:normalize=0:duration=longest[n]')
lab = ['[n]']
for i, (tt, f, v, tr) in enumerate(E):
    inp += ['-i', f]; d = (tr[1] - tr[0]) if tr else 0
    x = f',atrim={tr[0]}:{tr[1]},asetpts=PTS-STARTPTS,afade=t=in:d=0.08,afade=t=out:st={max(0, d - .25)}:d=0.25' if tr else ''
    flt.append(f'[{i + 2}:a]{F}{x},volume={v},adelay={int(max(0, tt) * 1000)}:all=1[s{i}]'); lab.append(f'[s{i}]')
print(vmix.run(inp, flt, lab, T, 'final.mp4'))

# 2027-01-03 19:30 상식형 '꼬리물기: 초록불보다 건너편 빈자리'(게임 화면 새 틀: 교차로 퍼즐 — STEP n/3 칩 + 건너편 자리 타일 + 도장 + 대화창 자막 + STAGE CLEAR)
# Higgsfield sandbox ~/rl/bj 에서 실행, 마지막 단계 vmix. silent.mp4 = 영상만, narr.mp3 = 필재 1.1(32.5초, 0.6초에 시작)
# 효과음 = 이번 편에서 새로 받은 Epidemic 실제 소리: amb=교차로 앰비언스, brk=급제동, short=짧은 경적, buzz=오답 부저(BLOCKED/자리 0칸),
# snap=카메라 셔터(단속), pop=UI 버튼(글자·타일), whoosh=장면 전환(REPLAY·끝 카드), clear=레벨 클리어, pull=출발
import sys; sys.path.insert(0, '.'); import vmix
T = 34.8
E = [(0, 'amb.mp3', 0.45, (5, 40))]
E += [(2.7, 'brk.mp3', 0.45, None), (6.0, 'brk.mp3', 0.4, None)]
E += [(t, 'short.mp3', 0.5, None) for t in [6.6, 7.2, 8.2]]
E += [(6.3, 'buzz.mp3', 0.5, None), (19.3, 'buzz.mp3', 0.4, None)]
E += [(11.2, 'snap.mp3', 0.6, (0, 0.9))]
E += [(t, 'pop.mp3', 0.6, None) for t in [0.9, 4.15, 9.35, 11.9, 14.15, 18.95, 22.25, 26.35]]
E += [(13.75, 'whoosh.mp3', 0.5, None), (29.1, 'whoosh.mp3', 0.45, None)]
E += [(27.4, 'clear.mp3', 0.5, None), (29.6, 'clear.mp3', 0.5, None)]
E += [(27.2, 'pull.mp3', 0.5, (7.5, 11.0))]
F = 'aresample=44100,aformat=channel_layouts=stereo'
inp = ['-i', 'silent.mp4', '-i', 'narr.mp3']
flt = [f'[1:a]{F},adelay=600:all=1[n]']
lab = ['[n]']
for i, (tt, f, v, tr) in enumerate(E):
    inp += ['-i', f]; d = (tr[1] - tr[0]) if tr else 0
    x = f',atrim={tr[0]}:{tr[1]},asetpts=PTS-STARTPTS,afade=t=in:d=0.08,afade=t=out:st={max(0, d - .25)}:d=0.25' if tr else ''
    flt.append(f'[{i + 2}:a]{F}{x},volume={v},adelay={int(max(0, tt) * 1000)}:all=1[s{i}]'); lab.append(f'[s{i}]')
print(vmix.run(inp, flt, lab, T, 'final.mp4'))

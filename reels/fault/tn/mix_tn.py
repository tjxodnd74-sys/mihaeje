# 12/28 19:30 상식형 터널 꿀버튼(게임 화면 새 틀: 모바일 게임 TUTORIAL 말풍선 + 버튼 2개 패드 + 장갑 손가락 탭) — Higgsfield sandbox ~/rl/tn, 마지막 단계 vmix
# silent.mp4 = 영상 + 필재 나레이션(0.6초부터). 효과음 = 이번 편에서 새로 받은 Epidemic 실제 소리
# (말 시작과 겹치는 whoosh는 뺌; vmix gap 8 소리:6/68) hwy=고속도로 앰비언스, tun=터널 주행 실내, click=UI 버튼, chime=게임 상승음, buzz=게임 오답, cough=기침, clear=레벨 완료, whoosh, coin=계산대
import sys; sys.path.insert(0, '.'); import vmix
T = 35.6
E = []
for a, b, f, off in [(0, 3.3, 'hwy.mp3', 20), (5.9, 9.8, 'hwy.mp3', 40), (14.4, 18.6, 'hwy.mp3', 60), (20.35, 25.7, 'hwy.mp3', 80)]: E.append((a, f, 0.5, (off, off + b - a)))
for a, b, off in [(3.3, 5.9, 30), (9.8, 14.4, 50), (18.6, 20.35, 70), (25.7, 29.5, 90), (29.5, 35.6, 110)]: E.append((a, 'tun.mp3', 0.55 if a < 29 else 0.3, (off, off + b - a)))
E += [(t, 'click.mp3', 1.2, None) for t in [3.08, 4.02, 8.06, 11.14, 16.72, 20.5]]
E += [(t, 'click.mp3', 0.7, None) for t in [29.8, 30.9, 32.5, 33.2]]
E += [(t, 'chime.mp3', 0.3, (0, 1.2)) for t in [8.2, 11.35, 16.85, 20.65]]
E += [(3.95, 'cough.mp3', 0.45, (0, 1.2))]
E += [(t, 'buzz.mp3', 0.5, None) for t in [23.42, 24.0, 24.7]] + [(27.18, 'buzz.mp3', 0.4, None)]
E += [(28.96, 'coin.mp3', 0.7, None), (29.6, 'clear.mp3', 0.3, None)]
F = 'aresample=44100,aformat=channel_layouts=stereo'
inp = ['-i', 'silent.mp4']
flt = [f'[0:a]{F},volume=1[n]']
lab = ['[n]']
for i, (tt, f, v, tr) in enumerate(E):
    inp += ['-i', f]; d = (tr[1] - tr[0]) if tr else 0
    x = f',atrim={tr[0]}:{tr[1]},asetpts=PTS-STARTPTS,afade=t=in:d=0.08,afade=t=out:st={max(0, d - .25)}:d=0.25' if tr else ''
    flt.append(f'[{i + 1}:a]{F}{x},volume={v},adelay={int(max(0, tt) * 1000)}:all=1[s{i}]'); lab.append(f'[s{i}]')
print(vmix.run(inp, flt, lab, T, 'final.mp4', gap=8.0))

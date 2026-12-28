# 12/29 얼어붙은 앞유리(손글씨 새 틀: 포스트잇 메모) — Higgsfield sandbox ~/rl/fw, 마지막 단계 vmix
# silent.mp4 = 영상 + 필재 나레이션(0.7초부터). 효과음 = 이번 편에서 새로 받은 Epidemic 실제 소리
# amb=눈 온 날 조용한 바깥, pour=주전자 물 붓기, crack=유리 금 가는 소리, click=차 버튼, fan=히터 바람, squeak=플라스틱 끼긱, scrape=얼음 긁기, drive=천천히 출발
import sys; sys.path.insert(0, '.'); import vmix
T = 33.4
E = []
for a, b, off in [(0, 3.6, 10), (6.8, 9.6, 20), (15.0, 33.4, 30)]: E.append((a, 'amb.mp3', 0.6, (off, off + b - a)))
E += [(0.0, 'pour.mp3', 1.0, (0.4, 2.9)), (1.15, 'crack.mp3', 1.3, (0, 1.7)), (7.3, 'crack.mp3', 0.55, (0, 1.2))]
E += [(t, 'click.mp3', 1.2, (0, 0.6)) for t in [4.95, 10.55]] + [(t, 'click.mp3', 0.7, (0, 0.6)) for t in [11.7, 12.3, 14.2, 14.8]]
E += [(10.7, 'fan.mp3', 0.55, (2, 8.9)), (25.4, 'fan.mp3', 0.45, (4, 5.8))]
E += [(t, 'squeak.mp3', 0.9, None) for t in [20.6, 21.05]]
E += [(23.2, 'scrape.mp3', 0.9, (1, 2.8)), (28.2, 'drive.mp3', 0.6, (3, 6.2))]
F = 'aresample=44100,aformat=channel_layouts=stereo'
inp = ['-i', 'silent.mp4']
flt = [f'[0:a]{F},volume=1[n]']
lab = ['[n]']
for i, (tt, f, v, tr) in enumerate(E):
    inp += ['-i', f]; d = (tr[1] - tr[0]) if tr else 0
    x = f',atrim={tr[0]}:{tr[1]},asetpts=PTS-STARTPTS,afade=t=in:d=0.05,afade=t=out:st={max(0, d - .25)}:d=0.25' if tr else ''
    flt.append(f'[{i + 1}:a]{F}{x},volume={v},adelay={int(max(0, tt) * 1000)}:all=1[s{i}]'); lab.append(f'[s{i}]')
print(vmix.run(inp, flt, lab, T, 'final.mp4', gap=7.0))

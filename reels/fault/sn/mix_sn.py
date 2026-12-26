# 12/27 상식형 눈길 바퀴 헛돌 때(손글씨 새 틀: 화면 가득 3D + 흰 마커 두 줄 덩어리 + 노란 형광 낙서) — Higgsfield sandbox ~/rl/sn, 마지막 단계 vmix(목소리 우선, gap 8)
# silent.mp4 = 영상 + 필재 나레이션(0.7초부터, 문장 사이 쉼 추가). 효과음 = 이번 편에서 새로 받은 Epidemic 실제 소리
# spin=Stuck In Snow 실제 헛돔, gear=Hyundai 기어 레버 클릭, plank=나무판 떨어짐, out=눈길 출발, tow=트럭 후진 경고음, pen=마커, whoosh, chime, amb=겨울 동네 바람
import sys; sys.path.insert(0, '.'); import vmix
T = 32.0
E = []
E += [(0.0, 'spin.mp3', 1.0, (26.0, 30.1)), (4.8, 'spin.mp3', 0.7, (11.0, 15.1)), (12.4, 'spin.mp3', 0.45, (42.0, 48.5)), (25.3, 'spin.mp3', 0.6, (62.0, 63.8))]
E += [(t, 'gear.mp3', 1.2, None) for t in [13.0, 14.2, 15.4, 16.6, 17.8]]
E += [(19.95, 'plank.mp3', 0.6, None)]
E += [(21.2, 'out.mp3', 0.4, (5.0, 6.8))]
E += [(25.4, 'tow.mp3', 0.35, (0.0, 3.0))]
E += [(t, 'pen.mp3', 1.1, None) for t in [0.4, 1.6, 5.6, 9.3, 9.7, 12.7, 13.1]] + [(t, 'pen.mp3', 0.6, None) for t in [22.2, 23.0, 25.6, 26.1, 26.6, 27.15]]
E += [(t, 'pen.mp3', 0.6, None) for t in [28.6, 29.0, 29.4, 29.8, 30.2]]
E += [(t - 0.15, 'whoosh.mp3', 0.6, None) for t in [8.9, 12.2, 18.9, 25.0]]
E += [(30.3, 'chime.mp3', 0.5, None)]
F = 'aresample=44100,aformat=channel_layouts=stereo'
inp = ['-i', 'silent.mp4', '-i', 'amb.mp3']
flt = [f'[0:a]{F},volume=1[n]', f'[1:a]atrim=10:{T + 10},asetpts=PTS-STARTPTS,volume=0.4,afade=t=in:d=0.2,afade=t=out:st={T - 1}:d=1,{F}[b]']
lab = ['[n]', '[b]']
for i, (tt, f, v, tr) in enumerate(E):
    inp += ['-i', f]; d = (tr[1] - tr[0]) if tr else 0
    x = f',atrim={tr[0]}:{tr[1]},asetpts=PTS-STARTPTS,afade=t=in:d=0.03,afade=t=out:st={max(0, d - .3)}:d=0.3' if tr else ''
    flt.append(f'[{i + 2}:a]{F}{x},volume={v},adelay={int(max(0, tt) * 1000)}:all=1[s{i}]'); lab.append(f'[s{i}]')
print(vmix.run(inp, flt, lab, T, 'final.mp4', gap=8.0))

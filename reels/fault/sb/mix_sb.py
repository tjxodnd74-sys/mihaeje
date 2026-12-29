# 12/30 10:30 상식형 학원 차 빨간불(게임 화면 새 틀: 레이싱 미션 — 왼쪽 위 기울어진 MISSION 패널 + 오른쪽 SPEED 게이지 + 노란 타깃 브래킷 + MISSION COMPLETE)
# Higgsfield sandbox ~/rl/sb 에서 실행, 마지막 단계 vmix. silent.mp4 = 영상 + 필재 나레이션(0.6초부터, atempo 1.05)
# 효과음 = 이번 편에서 새로 받은 Epidemic 실제 소리: amb=조용한 시내 거리, tick=깜빡이 틱톡(학원 차 점멸등), skid=급제동 끼익,
# kids=아이들 바깥 소리, door=승합 문 열림·닫힘, click=게임 메뉴 선택, alert=알림음, rew=테이프 되감기(REPLAY), whoosh, clear=레벨 클리어
import sys; sys.path.insert(0, '.'); import vmix
T = 37.0
E = [(0, 'amb.mp3', 0.55, (10, 47))]
for a, b, off in [(0, 6.8, 0), (6.82, 12.2, 0.4), (20.1, 25.6, 1.0), (27.14, 32.8, 2.0)]: E.append((a, 'tick.mp3', 0.45, (off, off + b - a)))
E += [(1.5, 'skid.mp3', 0.9, None)]
E += [(12.24, 'kids.mp3', 0.6, (5, 8.6)), (1.3, 'kids.mp3', 0.35, (20, 22.5))]
E += [(12.3, 'door.mp3', 0.7, (0, 1.4)), (25.3, 'door.mp3', 0.6, (1.4, 3.0))]
E += [(t, 'click.mp3', 1.0, None) for t in [6.82, 12.24, 20.1, 24.46, 27.14]]
E += [(t, 'click.mp3', 0.7, None) for t in [9.1, 21.7, 29.8, 35.15, 35.4, 35.65, 35.9]]
E += [(t, 'alert.mp3', 0.6, None) for t in [1.65, 22.6, 33.6]]
E += [(15.6, 'rew.mp3', 0.5, (0, 1.0)), (32.45, 'whoosh.mp3', 0.35, (0, 0.6)), (34.9, 'clear.mp3', 0.45, None)]
F = 'aresample=44100,aformat=channel_layouts=stereo'
inp = ['-i', 'silent.mp4']
flt = [f'[0:a]{F},volume=1[n]']
lab = ['[n]']
for i, (tt, f, v, tr) in enumerate(E):
    inp += ['-i', f]; d = (tr[1] - tr[0]) if tr else 0
    x = f',atrim={tr[0]}:{tr[1]},asetpts=PTS-STARTPTS,afade=t=in:d=0.08,afade=t=out:st={max(0, d - .25)}:d=0.25' if tr else ''
    flt.append(f'[{i + 1}:a]{F}{x},volume={v},adelay={int(max(0, tt) * 1000)}:all=1[s{i}]'); lab.append(f'[s{i}]')
print(vmix.run(inp, flt, lab, T, 'final.mp4', gap=8.0))

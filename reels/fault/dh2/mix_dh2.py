# 1/2 "박으면 ㅈ되는 차" 믹스 — Higgsfield sandbox ~/rl/dh2, 마지막 단계 vmix. silent.mp4 = 영상만, narr.mp3 = 필재 1.1(0.7초부터)
# 태웅 효과음 팩: count 숫자 올라가는 소리, cash 돈 소리, whoosh, boom 쾅, dudung 두둥, fail 실패 빠밤, paper 종이, ding 띵
# Epidemic 실제 소리: skid 급제동, kick 차체 퉁, glass 자동차 유리 깨짐, rec 영수증 출력, scrape 쇠 긁힘, amb 한국 도로
import sys; sys.path.insert(0, '.'); import vmix
T = 36.0
C = [1.75, 3.2, 6.13, 9.35, 11.75, 14.68, 17.6, 22.55, 24.9, 29.8]
E = [(0, 'amb.mp3', 0.45, (20, 56)), (0.0, 'skid.mp3', 0.8, (0, 1.5)), (1.0, 'dudung.mp3', 0.5, None)]
E += [(max(0, c - 0.25), 'whoosh.mp3', 0.35, (0, 0.8)) for c in C]
E += [(3.8, 'kick.mp3', 1.3, None), (6.7, 'kick.mp3', 1.5, None), (9.92, 'glass.mp3', 1.3, (11.2, 12.0)), (12.07, 'kick.mp3', 1.3, None), (12.57, 'kick.mp3', 1.3, None)]
E += [(15.45, 'scrape.mp3', 0.8, None), (15.6, 'boom.mp3', 0.9, None)]
E += [(t, 'count.mp3', 0.5, (0, 0.6)) for t in [5.2, 8.05, 10.85, 13.7, 21.25]] + [(t, 'cash.mp3', 0.55, None) for t in [5.75, 8.6, 11.4, 14.2, 21.8]]
E += [(t, 'paper.mp3', 0.6, None) for t in [4.1, 6.65, 9.85, 12.45, 16.3, 30.1]] + [(18.15, 'rec.mp3', 0.6, (0, 1.1)), (19.8, 'rec.mp3', 0.6, (4.2, 5.2))]
E += [(23.25, 'boom.mp3', 0.9, None), (27.7, 'fail.mp3', 0.5, (0, 1.9)), (33.4, 'ding.mp3', 0.6, None)]
F = 'aresample=44100,aformat=channel_layouts=stereo'
inp = ['-i', 'silent.mp4', '-i', 'narr.mp3']; flt = [f'[1:a]{F},adelay=700:all=1[n]']; lab = ['[n]']
for i, (tt, f, v, tr) in enumerate(E):
    inp += ['-i', f]; d = (tr[1] - tr[0]) if tr else 0
    x = f',atrim={tr[0]}:{tr[1]},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st={max(0, d - .25)}:d=0.25' if tr else ''
    flt.append(f'[{i + 2}:a]{F}{x},volume={v},adelay={int(max(0, tt) * 1000)}:all=1[s{i}]'); lab.append(f'[s{i}]')
print(vmix.run(inp, flt, lab, T, 'final.mp4', gap=7.5))

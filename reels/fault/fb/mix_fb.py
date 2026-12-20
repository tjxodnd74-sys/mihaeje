# 12/21 앞뒤 범퍼 감(물병) mix — Higgsfield sandbox ~/rl/fb
# narr(타입캐스트 필재 1.1x, 0.5초 시작) + Epidemic 실제 소리(amb 주택가·drive 실내 저속·bottle 물병 놓기·brake 핸드브레이크·mirror 전동 사이드미러) + 저장소 sfx(whoosh·pop·ding·success)
# 마지막 단계는 vmix(목소리 우선: 효과음 묶음을 나레이션보다 7dB 작게 + 말할 때 살짝 덕킹)
import sys; sys.path.insert(0, '..'); import vmix
T = 30.5; NO = 0.5; X = 'sfx/'
E = [  # (time, file, vol, trim)
    (3.6, X + 'whoosh_snap.wav', 0.3, None), (4.12, 'bottle.mp3', 1.0, None), (5.2, X + 'whoosh_snap.wav', 0.25, None),
    (6.9, 'brake.mp3', 0.9, None), (6.95, X + 'ding.wav', 0.3, None), (8.2, X + 'whoosh_snap.wav', 0.3, None), (8.9, X + 'pop.wav', 0.4, None),
    (10.9, X + 'whoosh_snap.wav', 0.3, None), (13.6, 'brake.mp3', 0.9, None), (13.65, X + 'pop.wav', 0.35, None),
    (14.9, X + 'whoosh_snap.wav', 0.3, None), (15.82, 'bottle.mp3', 1.0, None), (16.6, X + 'pop.wav', 0.3, None),
    (18.4, X + 'whoosh_snap.wav', 0.25, None), (18.45, 'mirror.mp3', 1.1, (0.3, 1.5)), (20.3, X + 'pop.wav', 0.4, None),
    (21.8, X + 'whoosh_snap.wav', 0.25, None), (24.1, 'brake.mp3', 0.9, None), (24.12, X + 'ding.wav', 0.35, None),
    (25.2, X + 'whoosh_snap.wav', 0.3, None), (26.9, X + 'pop.wav', 0.4, None), (27.6, X + 'pop.wav', 0.4, None), (28.4, X + 'success.wav', 0.5, None)]
D = [(0, 3.6, 20, 0.55), (5.2, 7.0, 40, 0.45), (10.9, 13.7, 60, 0.45), (21.8, 24.2, 80, 0.4)]  # drive bed windows (start,end,src offset,vol)
F = 'aresample=44100,aformat=channel_layouts=stereo'
inp = ['-i', 'silent.mp4', '-i', 'narr.mp3', '-i', 'amb.mp3']
flt = [f'[1:a]{F},adelay={int(NO*1000)}:all=1[n]',
       f'[2:a]atrim=10:{T+10},asetpts=PTS-STARTPTS,volume=0.45,afade=t=in:d=0.2,afade=t=out:st={T-1.2}:d=1.2,{F}[b]']
lab = ['[n]', '[b]']; k = 3
for i, (a, b, o, v) in enumerate(D):
    inp += ['-i', 'drive.mp3']; d = b - a
    flt.append(f'[{k}:a]atrim={o}:{o+d},asetpts=PTS-STARTPTS,volume={v},afade=t=in:d=0.25,afade=t=out:st={d-0.35}:d=0.35,{F},adelay={int(a*1000)}:all=1[d{i}]'); lab.append(f'[d{i}]'); k += 1
for i, (tt, f, v, tr) in enumerate(E):
    inp += ['-i', f]; ms = int(tt * 1000)
    extra = f',atrim={tr[0]}:{tr[1]},asetpts=PTS-STARTPTS,afade=t=out:st={tr[1]-tr[0]-0.3}:d=0.3' if tr else ''
    flt.append(f'[{k}:a]{F}{extra},volume={v},adelay={ms}:all=1[s{i}]'); lab.append(f'[s{i}]'); k += 1
vmix.run(inp, flt, lab, T, 'final.mp4')

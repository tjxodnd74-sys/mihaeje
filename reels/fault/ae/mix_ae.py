# 12/23 골목→큰길 mix (Higgsfield sandbox ~/rl/ae): silent.mp4(필재 나레이션 1.1x 실림, 0.5초 시작)
# + Epidemic 실제 소리(amb 거리 앰비언스, bike 스쿠터 지나감, skid, horn 스쿠터 빵, scr 마커 펜, stamp 도장, blink 깜빡이, drive 저속 주행)
# 마지막 단계는 vmix(목소리 우선).
import sys; sys.path.insert(0, '.'); import vmix
T = 32.0
pen = [0.9, 2.0, 4.0, 4.9, 7.6, 9.4, 11.2, 12.8, 15.4, 16.8, 17.6, 19.7, 21.0, 22.0, 23.4, 24.5, 27.2, 27.9, 28.4]
segs = [(0, 1.5), (2.7, 4.2), (5.4, 6.9)]
E = [(t, 'scr.mp3', 1.6, (segs[i % 3][0] + 0.2 * (i // 3 % 3), segs[i % 3][0] + 0.2 * (i // 3 % 3) + 0.45)) for i, t in enumerate(pen)]
E += [(0.0, 'drive.mp3', 1.0, (2.0, 3.6)), (0.0, 'bike.mp3', 1.4, (11.0, 13.2)), (1.2, 'skid.mp3', 1.3, (0.0, 1.2)), (1.85, 'horn.mp3', 1.1, None),
      (6.8, 'drive.mp3', 0.9, (5.0, 6.9)), (14.6, 'drive.mp3', 0.0, None),
      (19.6, 'drive.mp3', 0.6, (8.0, 8.9)), (20.9, 'drive.mp3', 0.6, (9.0, 9.9)),
      (24.3, 'drive.mp3', 0.0, None), (25.7, 'drive.mp3', 1.0, (10.0, 13.8)), (20.0, 'blink.mp3', 0.45, (0.0, 9.3)),
      (29.4, 'stamp.mp3', 2.0, (0.84, 1.1))]
E = [x for x in E if x[2] > 0]
F = 'aresample=44100,aformat=channel_layouts=stereo'
inp = ['-i', 'silent.mp4', '-i', 'amb.mp3']
flt = [f'[0:a]{F},volume=1[n]', f'[1:a]atrim=10:{T + 10},asetpts=PTS-STARTPTS,volume=0.8,afade=t=in:d=0.2,afade=t=out:st={T - 1}:d=1,{F}[b]']
lab = ['[n]', '[b]']
for i, (tt, f, v, tr) in enumerate(E):
    inp += ['-i', f]; d = (tr[1] - tr[0]) if tr else 0
    x = f',atrim={tr[0]}:{tr[1]},asetpts=PTS-STARTPTS,afade=t=in:d=0.03,afade=t=out:st={max(0, d - .25)}:d=0.25' if tr else ''
    flt.append(f'[{i + 2}:a]{F}{x},volume={v},adelay={int(max(0, tt) * 1000)}:all=1[s{i}]'); lab.append(f'[s{i}]')
print(vmix.run(inp, flt, lab, T, 'final.mp4'))

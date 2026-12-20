# 목소리 우선 믹서 (태웅 12/19: "tts보다 효과음·배경음이 압도적으로 커서 묻힌다")
# 모든 릴스 믹스는 마지막 단계를 이걸로 한다. 사용법(기존 mix 스크립트 끝부분 교체):
#   import sys; sys.path.insert(0,'..'); import vmix   (또는 vmix.py를 같은 폴더에 복사)
#   vmix.run(inp, flt, lab, T, 'final.mp4')
#   - inp: ffmpeg 입력 인자 목록 (0번 = 영상)
#   - flt: 각 소리를 라벨로 만드는 필터 목록
#   - lab: 라벨 목록. lab[0] = 나레이션, 나머지 = 배경음·효과음
# 하는 일
#   1) 나레이션만 / 효과음만 따로 뽑아 실제 크기(LUFS)를 잰다
#   2) 효과음 묶음 전체를 나레이션보다 GAP(기본 7, 12/20 태웅 '너무 줄여서 안 들림' → 11에서 7로)dB 작게 맞춘다 (파일마다 볼륨을 손으로 키워도 여기서 잡힘)
#   3) 말하는 동안 효과음을 더 눌러준다(사이드체인 덕킹, 약 -4dB). 말 없는 틈엔 원래 크기
#   4) 합친 뒤 -14 LUFS로 맞춘다
#   5) 검사: 말하는 0.5초 칸 중 효과음이 목소리보다 6dB 이내로 큰 칸이 10%를 넘으면 실패(예외)
import subprocess, re, json

def _lufs(path):
    o = subprocess.run(['ffmpeg', '-nostdin', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    m = re.findall(r'I:\s+(-?[\d.]+) LUFS', o)
    return float(m[-1]) if m else -70.0

def _mom(path):
    o = subprocess.run(['ffmpeg', '-nostdin', '-i', path, '-af', 'ebur128=metadata=1,ametadata=print:key=lavfi.r128.M:file=-', '-f', 'null', '-'], capture_output=True, text=True).stdout
    d = {}
    for a, b in zip(re.findall(r'pts_time:([\d.]+)', o), re.findall(r'r128\.M=(\S+)', o)):
        k = round(float(a) * 2) / 2
        v = -70.0 if 'inf' in b else float(b)
        d[k] = max(d.get(k, -70.0), v)
    return d

def _bus(flt, lab, T):
    v, fx = lab[0], lab[1:]
    g = list(flt)
    g.append(f'{v}asplit=3[vo][vk][vm]')
    if len(fx) == 1:
        g.append(f'{fx[0]}anull[fxr]')
    else:
        g.append(''.join(fx) + f'amix=inputs={len(fx)}:normalize=0:duration=longest[fxr]')
    g.append('[fxr]asplit=2[fxm][fxd]')
    return g

def run(inp, flt, lab, T, out, gap=7.0, vmap=None, check=True):
    vmap = vmap if vmap is not None else ['-map', '0:v', '-c:v', 'copy']
    T = float(T)
    # 1) 따로 뽑아 재기
    g = _bus(flt, lab, T)
    g += [f'[vm]atrim=0:{T},apad=whole_dur={T}[vw]', f'[fxm]atrim=0:{T},apad=whole_dur={T}[fw]', '[vo]anullsink', '[vk]anullsink', '[fxd]anullsink']
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y'] + inp + ['-filter_complex', ';'.join(g),
                    '-map', '[vw]', '-ar', '44100', '_v.wav', '-map', '[fw]', '-ar', '44100', '_f.wav'], check=True)
    Iv, If = _lufs('_v.wav'), _lufs('_f.wav')
    fxgain = (Iv - gap) - If          # 효과음 묶음 전체 보정(dB)
    vgain = -16.0 - Iv                # 나레이션을 -16 LUFS 근처로
    # 2~4) 최종
    g = _bus(flt, lab, T)
    g += ['[vm]anullsink', '[fxm]anullsink',
          f'[vo]volume={vgain:.2f}dB,acompressor=threshold=0.1:ratio=2.5:attack=5:release=120:makeup=1[vv]',
          f'[vk]volume={vgain:.2f}dB[key]',
          f'[fxd]volume={fxgain:.2f}dB[fx0]',
          '[fx0][key]sidechaincompress=threshold=0.02:ratio=3:attack=20:release=300:knee=4[fx]',
          f'[vv][fx]amix=inputs=2:normalize=0:duration=longest,atrim=0:{T},loudnorm=I=-14:TP=-1.5:LRA=9,alimiter=limit=0.84:level=false[a]']
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y'] + inp + ['-filter_complex', ';'.join(g)] + vmap +
                   ['-map', '[a]', '-c:a', 'aac', '-b:a', '192k', '-ar', '44100', '-t', str(T), '-map_metadata', '-1', '-movflags', '+faststart', out], check=True)
    # 5) 검사 (최종과 같은 처리로 효과음만 다시 뽑아 비교)
    rep = {'voice_I': round(Iv, 1), 'fx_I_before': round(If, 1), 'fx_gain_dB': round(fxgain, 1)}
    if check:
        g = _bus(flt, lab, T)
        g += ['[vm]anullsink', '[fxm]anullsink',
              f'[vo]volume={vgain:.2f}dB,asplit=2[vv][vv2]', f'[vk]volume={vgain:.2f}dB[key]', f'[fxd]volume={fxgain:.2f}dB[fx0]',
              '[fx0][key]sidechaincompress=threshold=0.02:ratio=3:attack=20:release=300:knee=4[fx]',
              f'[vv]atrim=0:{T}[o1]', f'[fx]atrim=0:{T}[o2]', '[vv2]anullsink']
        subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y'] + inp + ['-filter_complex', ';'.join(g),
                        '-map', '[o1]', '-ar', '44100', '_v2.wav', '-map', '[o2]', '-ar', '44100', '_f2.wav'], check=True)
        V, F = _mom('_v2.wav'), _mom('_f2.wav')
        talk = [k for k in V if V[k] > -40]
        bad = [k for k in talk if F.get(k, -70) > V[k] - 6]
        rep.update(talk_slots=len(talk), fx_too_loud_slots=len(bad), worst=[(k, round(V[k], 1), round(F.get(k, -70), 1)) for k in sorted(bad)[:8]])
        print(json.dumps(rep, ensure_ascii=False))
        if talk and len(bad) > 0.10 * len(talk):
            raise SystemExit(f'vmix: 효과음이 목소리를 덮는 칸 {len(bad)}/{len(talk)} — gap을 키우거나 그 구간 효과음을 줄일 것')
    else:
        print(json.dumps(rep, ensure_ascii=False))
    return rep

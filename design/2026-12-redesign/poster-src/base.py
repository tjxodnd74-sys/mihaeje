# 1단계: 세로 원본(1664x2496) → (필요하면 2:3 안쪽 자르기) → 테마별 가벼운 색 보정 → 1080x1620 바탕
import json, os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', '..', 'gen1', '{}.png')
CASES = '/home/claude/mihaeje-src/mystery-site/web/cases.json'
W, H = 1080, 1620   # 1.5배로 만들어 두고 720·360은 줄여서 저장

def grade(a, theme):
    a = a.astype(np.float32) / 255.0
    lum = (0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2])[..., None]
    if theme == 'm':      # 추리·미스터리: 살짝 차갑게, 채도 조금 낮게, 검정 조금만 깊게
        a = lum + (a - lum) * 0.92
        a = a * np.array([0.985, 1.0, 1.015], np.float32)
        a = np.clip((a - 0.008) / 0.992, 0, 1) ** 1.02
    else:                 # 감동·힐링: 살짝 따뜻하게, 그림자 조금 들어올림
        a = a * np.array([1.012, 1.0, 0.982], np.float32)
        a = 0.5 + (a - 0.5) * 0.97
        a = 0.015 + a * 0.985
    return (np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)

def main():
    cfg = json.load(open(os.path.join(HERE, 'posters.json')))['posters']
    cases = {c['id']: c for c in json.load(open(CASES))}
    out = []
    for p in cfg:
        im = Image.open(SRC.format(p['id'])).convert('RGB')
        if p.get('flip'):  # 좌우 뒤집기(글자 없는 사진만)
            im = im.transpose(Image.FLIP_LEFT_RIGHT)
        if 'crop' in p:
            x, y, w = p['crop']
            im = im.crop((x, y, x + w, y + round(w * 1.5)))
        im = im.resize((W, H), Image.LANCZOS)
        a = grade(np.asarray(im), p['theme'])
        if 'burn' in p:  # 사진 안에서 한쪽 구석만 부드럽게 어둡게(빛이 떨어지는 느낌, 덮개 아님): [중심x, 중심y(0~1), 반경(폭 비율), 세기]
            cx, cy, r, s = p['burn']
            yy, xx = np.mgrid[0:H, 0:W]
            dd = np.hypot(xx - cx * W, yy - cy * H) / (r * W)
            m = 1 - s * np.clip(1 - dd, 0, 1) ** 2
            a = (a.astype(np.float32) * m[..., None]).clip(0, 255).astype(np.uint8)
        Image.fromarray(a).save(os.path.join(HERE, 'base-' + p['id'] + '.png'))
        out.append({**p, 'tagline': cases[p['id']]['subtitle']})
    json.dump(out, open(os.path.join(HERE, 'build.json'), 'w'), ensure_ascii=False, indent=1)
    print('ok', len(out))

main()

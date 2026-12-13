# 고양이·보호자: 2:3 안쪽 자르기 위치·제목 자리·글자색을 바꿔 가며 네 글자 상자 모두 4.5:1 이상인 조합 찾기
import json, os, sys
import numpy as np
from PIL import Image
sys.argv = sys.argv[:1]
from contrast import L, INK, PAPER
HERE = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(HERE, 'base.py')).read().split('def main')[0].replace("os.path.abspath(__file__)", repr(os.path.join(HERE, 'base.py'))))
rects = json.load(open(os.path.join(HERE, 'rects.json')))
build = {p['id']: p for p in json.load(open(os.path.join(HERE, 'build.json')))}
D = 2  # 절반 해상도로 계산
def variants(id):
    r = rects[id]; p = build[id]
    hd, h1, tg = r[:2], r[2], r[3]
    hgt = tg[3] - h1[1]
    tl = [h1[0], 128, h1[2], 128 + (h1[3] - h1[1])], [tg[0], 128 + (tg[1] - h1[1]), tg[2], 128 + hgt]
    bl = [h1[0], 1014 - hgt, h1[2], 1014 - hgt + (h1[3] - h1[1])], [tg[0], 1014 - (tg[3] - tg[1]), tg[2], 1014]
    return {'tl': hd + list(tl), 'bl': hd + list(bl)}
NEED = {'cat-invite': [(1110, 1930, 1500, 2110), (780, 650, 1100, 1000)],   # 봉투, 고양이 머리
        'pet-home': [(400, 870, 1240, 1450)]}                               # 강아지 머리
AVOID = {'cat-invite': [(1110, 1930, 1500, 2110)]}                           # 봉투 위에 글자 금지
for id in ['cat-invite', 'pet-home']:
    src = Image.open(SRC.format(id)).convert('RGB')
    g = grade(np.asarray(src.resize((1664 // D, 2496 // D), Image.LANCZOS)), build[id]['theme'])
    lum = L(g)
    best = []
    for w in range(1056, 1665, 32):
        h = int(w * 1.5)
        for x0 in range(0, 1664 - w + 1, 32):
            for y0 in range(0, 2496 - h + 1, 32):
                if any(not (x0 <= a and y0 <= b and c <= x0 + w and d <= y0 + h) for a, b, c, d in NEED[id]): continue
                k = w / 720
                for pos, rs in variants(id).items():
                    boxes = [(x0 + r[0] * k, y0 + r[1] * k, x0 + r[2] * k, y0 + r[3] * k) for r in rs]
                    if any(not (bx1 < a or bx0 > c or by1 < b or by0 > d) for (bx0, by0, bx1, by1) in boxes[2:] for a, b, c, d in AVOID.get(id, [])): continue
                    for ink in (True, False):
                        cs = []
                        for bx0, by0, bx1, by1 in boxes:
                            b = lum[int(by0 / D):int(by1 / D), int(bx0 / D):int(bx1 / D)]
                            cs.append((np.percentile(b, 5) + .05) / (INK + .05) if ink else (PAPER + .05) / (np.percentile(b, 95) + .05))
                        best.append((min(cs), w, x0, y0, pos, ink, [round(c, 2) for c in cs]))
    best.sort(key=lambda t: (-t[0], -t[1]))
    print(id)
    for b in best[:6]: print('  ', b)

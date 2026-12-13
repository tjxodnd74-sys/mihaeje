# 글자 상자 안 배경 밝기로 대비 확인 (먹색 글자는 가장 어두운 5%, 종이색 글자는 가장 밝은 5% 배경 기준)
import json, os, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
def lin(a):
    a = a / 255.0
    return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
def L(rgb):
    l = lin(np.asarray(rgb, np.float64))
    return 0.2126 * l[..., 0] + 0.7152 * l[..., 1] + 0.0722 * l[..., 2]
INK, PAPER = L([0x1A, 0x19, 0x17]), L([0xF2, 0xEE, 0xE6])
def check(img, rects, ink, k=1.5):
    lum = L(np.asarray(img.convert('RGB')))
    out = []
    for (x0, y0, x1, y1) in rects:
        b = lum[int(y0 * k):int(y1 * k), int(x0 * k):int(x1 * k)]
        if ink:
            bg = np.percentile(b, 5); c = (bg + .05) / (INK + .05)
        else:
            bg = np.percentile(b, 95); c = (PAPER + .05) / (bg + .05)
        out.append(round(float(c), 2))
    return out
if __name__ == '__main__':
    rects = json.load(open(os.path.join(HERE, 'rects.json')))
    build = {p['id']: p for p in json.load(open(os.path.join(HERE, 'build.json')))}
    for i in (sys.argv[1:] or rects):
        img = Image.open(os.path.join(HERE, 'base-' + i + '.png'))
        p = build[i]; hd = p.get('hdink', p.get('ink')); t = p.get('ink')
        hc = p.get('hdcolors') or [None, None]
        hds = [check(img, [rects[i][j]], (hc[j] == 'ink') if hc[j] else hd)[0] for j in (0, 1)]
        print(i, '워드마크/번호/제목/한줄 =', hds + check(img, rects[i][2:], t))

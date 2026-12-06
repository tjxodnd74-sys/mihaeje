# 그림 속 단서를 사진에 '구워 넣는다': 원근·조명·흐림·노이즈를 원본에 맞춰 합성
import math, random, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
HAND = ImageFont.truetype('hand.ttf', 200)
def coeffs(dst, src):
    A = []; B = []
    for (x, y), (u, v) in zip(dst, src):
        A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]; B += [u, v]
    return np.linalg.solve(np.array(A, float), np.array(B, float)).tolist()
def tally_strokes(d, n, x0, y0, s, col, wdt, rnd):
    S = [(1, 1.4, 9, 1.4), (5, 1.4, 5, 9), (5, 5, 8.2, 5), (2.2, 5.4, 2.2, 9), (0.6, 9.2, 9.4, 9.2)]
    k = 0; w = 0
    while k < n:
        c = min(5, n - k)
        for i in range(c):
            a = S[i]; j = lambda: rnd.uniform(-.35, .35)
            d.line([(x0 + (a[0] + w + j()) * s, y0 + (a[1] + j()) * s), (x0 + (a[2] + w + j()) * s, y0 + (a[3] + j()) * s)], fill=col, width=wdt)
        k += c; w += 11.5
    return w * s
def label_img(text, tally=0, paper=(236, 232, 220), ink=(28, 40, 86), seed=1):
    rnd = random.Random(seed)
    fw = HAND.getbbox(text); tw = fw[2] - fw[0]; th = 200
    s = 17; tlw = 0
    if tally: tlw = (math.ceil(tally / 5) * 11.5) * s
    W = int(tw + tlw + 120 + (60 if tally else 0)); H = 260
    im = Image.new('RGBA', (W, H), paper + (255,)); d = ImageDraw.Draw(im)
    # 종이 결: 살짝 얼룩
    px = im.load()
    for _ in range(1600):
        x, y = rnd.randrange(W), rnd.randrange(H); v = rnd.randint(-10, 6)
        p = px[x, y]; px[x, y] = (max(0, p[0] + v), max(0, p[1] + v), max(0, p[2] + v), 255)
    im = im.filter(ImageFilter.GaussianBlur(2))
    d = ImageDraw.Draw(im)
    d.text((50 - fw[0], 20 - fw[1] + 20), text, font=HAND, fill=ink + (255,))
    if tally: tally_strokes(d, tally, 50 + tw + 60, 45, s, ink + (255,), 16, rnd)
    # 테이프 두 조각 (반투명)
    tape = Image.new('RGBA', im.size, (0, 0, 0, 0)); td = ImageDraw.Draw(tape)
    for cx in (0, W):
        td.polygon([(cx - 40, -10), (cx + 40, -10), (cx + 50, 70), (cx - 30, 70)], fill=(250, 248, 235, 90))
    im = Image.alpha_composite(im, tape)
    return im
def bake(scene, lab, center, width, angle=0, lean=0, near_left=1.0, near_right=1.0, light=(0.55, 0.6), tint=0.22, blur=0.7, shadow=0.35):
    """center: px in scene, width: px. angle: horizontal edge deg. near_*: height scale of left/right edges (perspective)"""
    W, H = scene.size; lw, lh = lab.size; h = width * lh / lw
    a = math.radians(angle); ux, uy = math.cos(a), math.sin(a)
    vx, vy = math.sin(math.radians(lean)), math.cos(math.radians(lean))
    cx, cy = center
    hl, hr = h * near_left, h * near_right
    TL = (cx - ux * width / 2 - vx * hl / 2, cy - uy * width / 2 - vy * hl / 2)
    BL = (cx - ux * width / 2 + vx * hl / 2, cy - uy * width / 2 + vy * hl / 2)
    TR = (cx + ux * width / 2 - vx * hr / 2, cy + uy * width / 2 - vy * hr / 2)
    BR = (cx + ux * width / 2 + vx * hr / 2, cy + uy * width / 2 + vy * hr / 2)
    S = 4  # 4배 캔버스에서 그린 뒤 줄여서 원본 해상도의 부드러움에 맞춘다
    x0 = int(min(p[0] for p in (TL, BL, TR, BR))) - 6; y0 = int(min(p[1] for p in (TL, BL, TR, BR))) - 6
    x1 = int(max(p[0] for p in (TL, BL, TR, BR))) + 8; y1 = int(max(p[1] for p in (TL, BL, TR, BR))) + 8
    bw, bh = (x1 - x0) * S, (y1 - y0) * S
    dst = [((p[0] - x0) * S, (p[1] - y0) * S) for p in (TL, TR, BR, BL)]
    src = [(0, 0), (lw, 0), (lw, lh), (0, lh)]
    warped = lab.transform((bw, bh), Image.PERSPECTIVE, coeffs(dst, src), Image.BICUBIC)
    warped = warped.resize((x1 - x0, y1 - y0), Image.LANCZOS)
    region = scene.crop((x0, y0, x1, y1)).convert('RGB')
    # 조명: 밑바탕 밝기를 크게 흐려 종이에 입힌다 + 장면 색 섞기
    reg = np.asarray(region, float) / 255
    L = np.asarray(region.convert('L').filter(ImageFilter.GaussianBlur(max(3, (x1 - x0) / 5))), float)[..., None] / 255
    mean = reg.reshape(-1, 3).mean(0)
    lab_np = np.asarray(warped, float); rgb = lab_np[..., :3] / 255; al = lab_np[..., 3:] / 255
    lit = rgb * (light[0] + light[1] * L)
    Lc = np.asarray(region.filter(ImageFilter.GaussianBlur(max(3, (x1 - x0) / 5))), float) / 255
    chroma = (Lc + 0.02) / (Lc.mean(-1, keepdims=True) + 0.02)  # 주변 빛 색(암실의 붉은 빛 등)을 종이에 옮긴다
    lit = lit * np.clip(chroma, 0.2, 2.5) ** 0.85
    dark = float(np.asarray(region.convert('L'), float).mean() / 255)
    if dark < 0.3: lit = lit * (0.62 + dark)  # 어두운 곳의 종이는 더 어둡게
    lit = lit * (1 - tint) + (lit.mean(-1, keepdims=True) * (mean / max(mean.mean(), 1e-3))) * tint
    lit = np.clip(lit + np.random.normal(0, 0.018, lit.shape), 0, 1)
    # 그림자
    sh = Image.fromarray((al[..., 0] * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.6))
    sh = np.asarray(sh, float)[..., None] / 255
    sh = np.roll(np.roll(sh, 1, 0), 1, 1) * shadow
    out = reg * (1 - sh)
    out = out * (1 - al) + lit * al
    o = Image.fromarray((np.clip(out, 0, 1) * 255).astype('uint8'))
    if blur: 
        m = Image.fromarray(((al[..., 0] > 0.02) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5))
        o = Image.composite(o.filter(ImageFilter.GaussianBlur(blur)), o, m)
    scene.paste(o, (x0, y0))
    return scene

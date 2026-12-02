"""클로드 새 기능 3개 릴스 — 프레임 단위 렌더 (무음 mp4). 목소리·효과음은 sandbox에서 합침.
시간은 전부 '원래 음성 기준(orig)'으로 적고, 영상 시간 = orig / SPEED."""
import subprocess, math, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

W, H, FPS = 1080, 1920, 30
SPEED = 1.1
END = 30.7                       # orig 기준 끝
FB = '/tmp/nexus_fonts/Pretendard-Black.ttf'; FM = '/tmp/nexus_fonts/Pretendard-Bold.ttf'
_fc = {}
def F(p, s):
    k = (p, s)
    if k not in _fc: _fc[k] = ImageFont.truetype(p, s)
    return _fc[k]

OR = (255, 140, 66); YEL = (255, 216, 77); WHITE = (255, 255, 255); INK = (24, 22, 28)
DARK = (18, 15, 14)
S = [0.0, 4.206, 9.77, 17.66, 25.36, END]   # 장면 경계

def cl(x, a=0., b=1.): return max(a, min(b, x))
def ease(x): x = cl(x); return 1 - (1 - x) ** 3
def back(x):  # 살짝 튕기는 등장
    x = cl(x); c1 = 1.70158; c3 = c1 + 1
    return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2

def canvas(path, blur=0, dark=1.0):
    im = Image.open(path).convert('RGB').resize((W, H), Image.LANCZOS)
    if blur: im = im.filter(ImageFilter.GaussianBlur(blur))
    if dark != 1.0: im = ImageEnhance.Brightness(im).enhance(dark)
    return im
BG1 = canvas('p1.png'); BG2 = canvas('p2.png', blur=10, dark=0.5); BG3 = canvas('p3.png')

def zoom(im, s, cx, cy):
    w, h = W / s, H / s
    x0 = cl(cx - w / 2, 0, W - w); y0 = cl(cy - h / 2, 0, H - h)
    return im.resize((W, H), Image.BILINEAR, box=(x0, y0, x0 + w, y0 + h))

def paste_scaled(dst, src, cx, cy, sc, alpha=1.0):
    """src(RGBA)를 (cx,cy) 중심으로 sc배 붙이기"""
    if sc <= 0.01 or alpha <= 0.01: return
    w, h = max(1, int(src.width * sc)), max(1, int(src.height * sc))
    s = src.resize((w, h), Image.BILINEAR) if (w, h) != src.size else src
    if alpha < 1:
        a = s.getchannel('A').point(lambda v: int(v * alpha)); s = s.copy(); s.putalpha(a)
    dst.alpha_composite(s, (int(cx - w / 2), int(cy - h / 2)))

def text_c(d, y, t, f, fill, **kw):
    w = d.textlength(t, font=f); d.text(((W - w) / 2, y), t, font=f, fill=fill, **kw)

def rich(d, x, y, t, f, keys, base=WHITE, key=YEL, **kw):
    pos = 0; segs = []
    while pos < len(t):
        hit = next((k for k in keys if t.startswith(k, pos)), None)
        if hit: segs.append((hit, key)); pos += len(hit)
        else:
            if segs and segs[-1][1] == base: segs[-1] = (segs[-1][0] + t[pos], base)
            else: segs.append((t[pos], base))
            pos += 1
    for s, c in segs:
        d.text((x, y), s, font=f, fill=c, **kw); x += d.textlength(s, font=f)

def pill(text, f, fg, bg, padx=34, pady=18, outline=None):
    tmp = ImageDraw.Draw(Image.new('RGBA', (1, 1)))
    tw = tmp.textlength(text, font=f); bb = f.getbbox('가Ag')
    w, h = int(tw + padx * 2), int(bb[3] - bb[1] + pady * 2)
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w - 1, h - 1], radius=h // 2, fill=bg, outline=outline, width=3 if outline else 0)
    d.text((padx, pady - bb[1]), text, font=f, fill=fg)
    return im

# ── 위쪽 헤더(장면 1~3) ─────────────────────────────
GRAD_TOP = Image.new('RGBA', (W, 520), (0, 0, 0, 0))
for y in range(520):
    ImageDraw.Draw(GRAD_TOP).line([(0, y), (W, y)], fill=(0, 0, 0, int(215 * (1 - y / 520) ** 1.3)))
GRAD_BOT = Image.new('RGBA', (W, 900), (0, 0, 0, 0))
for y in range(900):
    ImageDraw.Draw(GRAD_BOT).line([(0, y), (W, y)], fill=(0, 0, 0, int(225 * (y / 900) ** 1.4)))

def header(im, num, title, lt):
    im.alpha_composite(GRAD_TOP, (0, 0))
    d = ImageDraw.Draw(im)
    f0 = F(FM, 40); t0 = '클로드 새 기능 3개'
    text_c(d, 132, t0, f0, (255, 255, 255, 200))
    # 번호 배지 + 제목 (튕기며 등장)
    k = back(lt / 0.35)
    hd = Image.new('RGBA', (W, 170), (0, 0, 0, 0)); hdd = ImageDraw.Draw(hd)
    fn = F(FB, 92); ft = F(FB, 84)
    nw = hdd.textlength(num, font=fn); tw = hdd.textlength(title, font=ft)
    tot = 150 + 28 + tw; x = (W - tot) / 2
    hdd.rounded_rectangle([x, 22, x + 150, 152], radius=34, fill=OR)
    hdd.text((x + 75 - nw / 2, 30), num, font=fn, fill=WHITE)
    hdd.text((x + 178, 36), title, font=ft, fill=WHITE, stroke_width=3, stroke_fill=(0, 0, 0))
    paste_scaled(im, hd, W / 2, 270, 0.6 + 0.4 * k, alpha=cl(lt / 0.15))

# ── 아래 자막 ────────────────────────────────────
SUBS = [
    (4.04, 7.88, '애플워치에서 말로 대화', ['애플워치']),
    (7.88, 9.77, '무료 요금제도 된다', ['무료']),
    (9.77, 13.90, '이번 달 몇 시간 썼는지 확인', ['몇 시간']),
    (13.90, 15.92, "설정에서 '리플렉트' 누르기", ['리플렉트']),
    (15.92, 17.66, '월간 리캡이 나온다', ['월간 리캡']),
    (17.66, 22.34, '아티팩트를 컴퓨터 앱처럼 설치', ['앱처럼 설치']),
    (22.34, 25.36, '아이콘 생기고 창이 따로 뜬다', ['아이콘']),
    (25.36, 27.08, '켜는 방법 정리해 뒀다', ['정리']),
    (27.08, END, "댓글에 '클로드' → DM 발송", ["'클로드'", 'DM']),
]
_subc = {}
def sub_img(t, keys):
    if t in _subc: return _subc[t]
    f = F(FB, 70); tmp = ImageDraw.Draw(Image.new('RGBA', (1, 1)))
    w = int(tmp.textlength(t, font=f)) + 60
    im = Image.new('RGBA', (w, 140), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    rich(d, 30, 30, t, f, keys, stroke_width=7, stroke_fill=(0, 0, 0))
    _subc[t] = im; return im

def subtitles(im, t):
    for a, b, txt, keys in SUBS:
        if a <= t < b:
            k = back((t - a) / 0.22)
            paste_scaled(im, sub_img(txt, keys), W / 2, 1640, 0.82 + 0.18 * k)

# ── 장면 0: 훅 ───────────────────────────────────
THUMBS = []
for p in ('p1.png', 'p2.png', 'p3.png'):
    th = Image.open(p).convert('RGB').resize((330, 590), Image.LANCZOS)
    m = Image.new('L', th.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, 329, 589], radius=30, fill=255)
    c = Image.new('RGBA', (346, 606), (0, 0, 0, 0)); ImageDraw.Draw(c).rounded_rectangle([0, 0, 345, 605], radius=36, fill=WHITE)
    c.paste(th, (8, 8), m); THUMBS.append(c)
LABELS = ['워치 음성 대화', '월간 사용 시간', '앱으로 설치']

def scene0(t):
    im = Image.new('RGBA', (W, H), DARK + (255,))
    d = ImageDraw.Draw(im)
    # 은은한 주황 빛
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0)); gd = ImageDraw.Draw(glow)
    gd.ellipse([140, 1000, 940, 1800], fill=(255, 120, 50, 70)); glow = glow.filter(ImageFilter.GaussianBlur(160))
    im.alpha_composite(glow)
    # 사진 카드 3장 날아오기
    pos = [(250, 1260, -9), (540, 1210, 0), (830, 1260, 9)]
    for i, (x, y, ang) in enumerate(pos):
        lt = t - (0.25 + 0.22 * i)
        if lt < 0: continue
        k = back(lt / 0.4)
        card = THUMBS[i].rotate(ang, resample=Image.BICUBIC, expand=True)
        yy = y + (1 - ease(lt / 0.4)) * 500 + math.sin((t + i) * 2.2) * 8
        paste_scaled(im, card, x, yy, 0.86 * (0.7 + 0.3 * k))
        lab = pill(LABELS[i], F(FB, 36), INK, YEL, padx=22, pady=12)
        if lt > 0.25:
            paste_scaled(im, lab, x, yy + 255, back((lt - 0.25) / 0.3))
    # 제목
    k1 = back(t / 0.35)
    tt = Image.new('RGBA', (W, 420), (0, 0, 0, 0)); td = ImageDraw.Draw(tt)
    text_c(td, 20, '클로드에 새로 생긴', F(FB, 96), WHITE)
    text_c(td, 150, '기능 3개', F(FB, 200), OR, stroke_width=4, stroke_fill=(0, 0, 0))
    paste_scaled(im, tt, W / 2, 520, 0.7 + 0.3 * k1, alpha=cl(t / 0.12))
    if t >= 2.14:
        k2 = back((t - 2.14) / 0.3)
        sb = pill('아직 모르는 분이 많다', F(FB, 54), INK, WHITE, padx=40, pady=20)
        paste_scaled(im, sb, W / 2, 800, k2)
    return im

# ── 장면 1: 애플워치 ─────────────────────────────
# 워치 화면 네 모서리(캔버스 좌표). p1 원본 좌표 × 1.4362
SC = W / 752
Q1 = [(300 + 6, 287 + 8), (452 - 4, 267 + 8), (512 - 8, 455 - 6), (345 + 4, 487 - 8)]
Q1 = [(x * SC, y * SC) for x, y in Q1]
UW, UH = 300, 370
def persp_coeffs(src, dst):
    import numpy as np
    A = []; B = []
    for (x, y), (u, v) in zip(dst, src):
        A.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); B.append(u)
        A.append([0, 0, 0, x, y, 1, -v * x, -v * y]); B.append(v)
    return list(np.linalg.solve(np.array(A, float), np.array(B, float)))
PC1 = persp_coeffs([(0, 0), (UW, 0), (UW, UH), (0, UH)], Q1)

def watch_ui(lt):
    ui = Image.new('RGBA', (UW, UH), (6, 6, 8, 255)); d = ImageDraw.Draw(ui)
    d.text((22, 18), '10:24', font=F(FM, 30), fill=(200, 200, 205))
    # 파형
    n = 9; cx = UW / 2
    for i in range(n):
        ph = math.sin(lt * 9 + i * 0.9) * 0.5 + 0.5
        amp = 30 + 110 * ph * (0.6 + 0.4 * math.sin(lt * 3 + i))
        x = cx + (i - (n - 1) / 2) * 28
        d.rounded_rectangle([x - 9, 175 - amp / 2, x + 9, 175 + amp / 2], radius=9, fill=OR)
    lab = '듣는 중' if (lt % 2.4) < 1.6 else '말하는 중'
    w = d.textlength(lab, font=F(FB, 40)); d.text(((UW - w) / 2, 270), lab, font=F(FB, 40), fill=WHITE)
    return ui

def scene1(t):
    lt = t - S[1]
    base = BG1.copy().convert('RGBA')
    ui = watch_ui(lt).transform((W, H), Image.PERSPECTIVE, PC1, Image.BICUBIC)
    base.alpha_composite(ui)
    pk = ease(lt / 0.3)
    s = 1.18 - 0.1 * pk + 0.08 * ease(lt / 5.5)
    im = zoom(base.convert('RGB'), s, 600, 640).convert('RGBA')
    im.alpha_composite(GRAD_BOT, (0, H - 900))
    header(im, '01', '애플워치로 음성 대화', lt)
    # 말풍선
    if lt > 1.2:
        k = back((lt - 1.2) / 0.3)
        b = pill('“오늘 일정 정리해줘”', F(FB, 50), INK, WHITE, padx=40, pady=24)
        paste_scaled(im, b, 330, 1020, k)
    if lt > 2.3:
        k = back((lt - 2.3) / 0.3)
        b = pill('오후 3시 미팅 하나 있어요', F(FB, 46), WHITE, OR, padx=40, pady=24)
        paste_scaled(im, b, 700, 1150, k)
    # 정보 칩
    if t >= 7.88:
        for j, (txt, x) in enumerate([('무료 요금제 OK', 300), ('watchOS 26 이상', 760)]):
            k = back((t - 7.88 - 0.12 * j) / 0.3)
            paste_scaled(im, pill(txt, F(FB, 44), INK, YEL), x, 1400, k)
    return im

# ── 장면 2: 월간 리캡 ────────────────────────────
import random
random.seed(3)
BARS = [random.random() ** 0.8 for _ in range(30)]
def recap_card(lt):
    cw, ch = 860, 800
    c = Image.new('RGBA', (cw, ch), (0, 0, 0, 0)); d = ImageDraw.Draw(c)
    d.rounded_rectangle([0, 0, cw - 1, ch - 1], radius=44, fill=(250, 248, 244))
    d.text((56, 50), 'Reflect · 지난 한 달', font=F(FM, 36), fill=(130, 125, 120))
    d.text((56, 112), '클로드와 보낸 시간', font=F(FB, 56), fill=INK)
    k = ease((lt - 0.5) / 1.6)
    mins = int((23 * 60 + 40) * k); hh, mm = divmod(mins, 60)
    d.text((56, 190), f'{hh}시간 {mm:02d}분', font=F(FB, 128), fill=OR)
    # 막대그래프
    x0, y0, bw, gap, hmax = 60, 640, 20, 5.2, 190
    for i, v in enumerate(BARS):
        g = ease((lt - 0.8 - i * 0.035) / 0.5)
        h = max(4, v * hmax * g); x = x0 + i * (bw + gap)
        d.rounded_rectangle([x, y0 - h, x + bw, y0], radius=6, fill=OR if v > 0.75 else (240, 200, 170))
    d.text((56, 668), '하루별 사용량', font=F(FM, 32), fill=(130, 125, 120))
    tw = d.textlength('※ 예시 화면', font=F(FM, 30)); d.text((cw - 56 - tw, 670), '※ 예시 화면', font=F(FM, 30), fill=(170, 165, 160))
    return c

def scene2(t):
    lt = t - S[2]
    s = 1.12 - 0.08 * ease(lt / 0.3) + 0.05 * ease(lt / 8)
    im = zoom(BG2, s, 540, 900).convert('RGBA')
    header(im, '02', '월간 사용 시간 확인', lt)
    k = back(lt / 0.4)
    paste_scaled(im, recap_card(lt), W / 2, 1000, 0.75 + 0.25 * k, alpha=cl(lt / 0.15))
    # 경로 칩
    if t >= 13.9:
        kk = back((t - 13.9) / 0.3)
        p = pill('설정 › Wellbeing › Reflect', F(FB, 50), WHITE, (40, 36, 34), padx=40, pady=22, outline=OR)
        paste_scaled(im, p, W / 2, 1480, kk)
    return im

# ── 장면 3: 아티팩트 → 앱 설치 ────────────────────
MX0, MY0, MX1, MY1 = 97, 568, 992, 1095        # 모니터 화면(캔버스)
def win(d, x, y, w, h, title, active=True):
    d.rounded_rectangle([x, y, x + w, y + h], radius=14, fill=(252, 251, 249), outline=(200, 196, 190), width=2)
    d.rounded_rectangle([x, y, x + w, y + 44], radius=14, fill=(236, 233, 228))
    d.rectangle([x, y + 30, x + w, y + 44], fill=(236, 233, 228))
    for i, c in enumerate([(255, 95, 87), (254, 188, 46), (40, 200, 64)]):
        d.ellipse([x + 16 + i * 26, y + 14, x + 32 + i * 26, y + 30], fill=c)
    d.text((x + 110, y + 8), title, font=F(FM, 24), fill=(80, 76, 72))

def budget(d, x, y, w):
    d.text((x, y), '이번 달 가계부', font=F(FB, 30), fill=INK)
    rows = [('식비', '32만'), ('교통', '8만'), ('구독', '5만'), ('카페', '6만')]
    for i, (a, b) in enumerate(rows):
        yy = y + 52 + i * 42
        d.text((x, yy), a, font=F(FM, 24), fill=(90, 86, 82))
        tw = d.textlength(b, font=F(FB, 24)); d.text((x + w - tw, yy), b, font=F(FB, 24), fill=INK)
        d.line([(x, yy + 34), (x + w, yy + 34)], fill=(225, 222, 218), width=1)

def cursor(d, x, y):
    d.polygon([(x, y), (x, y + 38), (x + 10, y + 29), (x + 17, y + 44), (x + 24, y + 41), (x + 17, y + 26), (x + 29, y + 26)],
              fill=WHITE, outline=(0, 0, 0))

def desktop(base, lt):
    d = ImageDraw.Draw(base)
    # 클로드 앱 창 + 아티팩트
    wx, wy, ww, wh = MX0 + 40, MY0 + 30, 620, 390
    win(d, wx, wy, ww, wh, '클로드 데스크톱')
    d.rounded_rectangle([wx + 20, wy + 60, wx + 220, wy + wh - 20], radius=10, fill=(244, 241, 236))
    for i in range(5): d.rounded_rectangle([wx + 34, wy + 80 + i * 44, wx + 200, wy + 104 + i * 44], radius=8, fill=(228, 224, 218))
    ax, ay = wx + 240, wy + 60
    d.rounded_rectangle([ax, ay, wx + ww - 20, wy + wh - 20], radius=10, fill=WHITE, outline=(230, 226, 220))
    d.text((ax + 18, ay + 12), '내 가계부  ▾', font=F(FB, 24), fill=INK)
    budget(d, ax + 18, ay + 60, ww - 300)
    # 메뉴
    cur = None
    if 1.0 <= lt < 3.4:
        mx, my = ax + 30, ay + 46
        d.rounded_rectangle([mx, my, mx + 300, my + 150], radius=12, fill=WHITE, outline=(205, 200, 194), width=2)
        items = ['Share', 'Install as app', 'Download']
        for i, it in enumerate(items):
            yy = my + 10 + i * 44
            if i == 1 and lt >= 1.6:
                d.rounded_rectangle([mx + 8, yy, mx + 292, yy + 40], radius=8, fill=OR)
                d.text((mx + 22, yy + 6), it, font=F(FB, 26), fill=WHITE)
            else:
                d.text((mx + 22, yy + 6), it, font=F(FM, 26), fill=(60, 56, 52))
        cur = (mx + 200, my + 70)
    if 3.0 <= lt < 4.6:
        # 설치 확인창
        bx, by = MX0 + 300, MY0 + 180
        d.rounded_rectangle([bx, by, bx + 340, by + 170], radius=16, fill=WHITE, outline=(200, 196, 190), width=2)
        d.text((bx + 26, by + 22), '앱으로 설치할까요?', font=F(FB, 28), fill=INK)
        prog = ease((lt - 3.7) / 0.8)
        if lt < 3.7:
            d.rounded_rectangle([bx + 190, by + 100, bx + 316, by + 146], radius=10, fill=OR)
            d.text((bx + 214, by + 106), 'Install', font=F(FB, 26), fill=WHITE)
            cur = (bx + 250, by + 124)
        else:
            d.rounded_rectangle([bx + 26, by + 110, bx + 314, by + 126], radius=8, fill=(230, 226, 220))
            d.rounded_rectangle([bx + 26, by + 110, bx + 26 + 288 * prog, by + 126], radius=8, fill=OR)
    # 독(dock)
    dk = [(110, 160, 230), (90, 200, 130), (240, 200, 70), (200, 120, 230)]
    n = len(dk) + (1 if lt >= 4.68 else 0)
    dw = n * 64 + 24; dx = (MX0 + MX1) / 2 - dw / 2; dy = MY1 - 86
    d.rounded_rectangle([dx, dy, dx + dw, dy + 76], radius=20, fill=(255, 255, 255, 170))
    for i, c in enumerate(dk):
        d.rounded_rectangle([dx + 16 + i * 64, dy + 10, dx + 70 + i * 64, dy + 64], radius=14, fill=c)
    if lt >= 4.68:
        k = back((lt - 4.68) / 0.35)
        ic = Image.new('RGBA', (60, 60), (0, 0, 0, 0)); icd = ImageDraw.Draw(ic)
        icd.rounded_rectangle([0, 0, 59, 59], radius=14, fill=OR)
        for r in range(3):
            icd.rounded_rectangle([14, 14 + r * 12, 46, 20 + r * 12], radius=3, fill=WHITE)
        bounce = abs(math.sin((lt - 4.68) * 6)) * 14 * max(0, 1 - (lt - 4.68) / 1.2)
        paste_scaled(base, ic, dx + 16 + len(dk) * 64 + 27, dy + 37 - bounce, k)
    # 따로 뜬 앱 창
    if lt >= 5.0:
        k = back((lt - 5.0) / 0.4)
        aw = Image.new('RGBA', (400, 330), (0, 0, 0, 0)); ad = ImageDraw.Draw(aw)
        win(ad, 0, 0, 398, 328, '내 가계부')
        budget(ad, 24, 64, 350)
        paste_scaled(base, aw, MX0 + 660, MY0 + 230, k)
    if cur: cursor(d, *cur)

def scene3(t):
    lt = t - S[3]
    base = BG3.copy().convert('RGBA')
    desktop(base, lt)
    s = 1.3 - 0.08 * ease(lt / 0.3) + 0.08 * ease(lt / 7)
    im = zoom(base.convert('RGB'), s, 545, 830).convert('RGBA')
    im.alpha_composite(GRAD_BOT, (0, H - 900))
    header(im, '03', '아티팩트 → 앱 설치', lt)
    if lt >= 4.68:
        for j, (txt, x) in enumerate([('Mac · Windows', 320), ('베타 · 무료도 가능', 760)]):
            k = back((lt - 4.68 - 0.12 * j) / 0.3)
            paste_scaled(im, pill(txt, F(FB, 44), INK, YEL), x, 1400, k)
    return im

# ── 장면 4: 댓글 CTA ─────────────────────────────
def scene4(t):
    lt = t - S[4]
    im = Image.new('RGBA', (W, H), DARK + (255,))
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(glow).ellipse([100, 300, 980, 1200], fill=(255, 120, 50, 60))
    im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(150)))
    d = ImageDraw.Draw(im)
    k0 = back(lt / 0.35)
    tt = Image.new('RGBA', (W, 140), (0, 0, 0, 0)); text_c(ImageDraw.Draw(tt), 10, '켜는 방법 자료', F(FB, 96), WHITE)
    paste_scaled(im, tt, W / 2, 300, 0.7 + 0.3 * k0)
    # 자료 카드
    c = Image.new('RGBA', (800, 560), (0, 0, 0, 0)); cd = ImageDraw.Draw(c)
    cd.rounded_rectangle([0, 0, 799, 559], radius=40, fill=(250, 248, 244))
    cd.text((50, 44), '클로드 새 기능 3개 · 켜는 법', font=F(FB, 44), fill=INK)
    rows = ['애플워치 설치 순서', 'Reflect 여는 경로', '앱으로 설치 메뉴 위치']
    for i, r in enumerate(rows):
        y = 150 + i * 120
        on = lt > 0.5 + i * 0.3
        cd.ellipse([50, y, 110, y + 60], fill=OR if on else (225, 220, 214))
        if on: cd.line([(64, y + 31), (77, y + 44), (97, y + 18)], fill=WHITE, width=8)
        cd.text((136, y + 6), r, font=F(FB, 42), fill=INK)
    paste_scaled(im, c, W / 2, 760, 0.8 + 0.2 * back(lt / 0.4), alpha=cl(lt / 0.15))
    # 댓글창
    typed = ''
    for ch_, ta in zip('클로드', (27.82, 27.98, 28.14)):
        if t >= ta: typed += ch_
    sent = t >= 28.75
    d.rounded_rectangle([90, 1150, 990, 1270], radius=60, fill=WHITE)
    if typed: d.text((150, 1178), typed, font=F(FB, 54), fill=INK)
    else: d.text((150, 1182), '댓글 달기...', font=F(FM, 48), fill=(150, 150, 160))
    if typed and not sent and int(t * 3) % 2 == 0:
        x = 150 + d.textlength(typed, font=F(FB, 54)) + 4; d.rectangle([x, 1180, x + 4, 1240], fill=INK)
    d.ellipse([880, 1165, 970, 1255], fill=OR if typed else (200, 205, 215))
    d.polygon([(905, 1185), (950, 1210), (905, 1235), (915, 1210)], fill=WHITE)
    # DM 알림
    if t >= 29.1:
        k = ease((t - 29.1) / 0.35)
        n = Image.new('RGBA', (900, 150), (0, 0, 0, 0)); nd = ImageDraw.Draw(n)
        nd.rounded_rectangle([0, 0, 899, 149], radius=36, fill=(40, 37, 35, 245), outline=(80, 74, 70), width=2)
        nd.rounded_rectangle([30, 30, 120, 120], radius=24, fill=OR)
        nd.text((52, 44), 'DM', font=F(FB, 40), fill=WHITE)
        nd.text((150, 30), 'nexus_studio.kr', font=F(FB, 38), fill=WHITE)
        nd.text((150, 84), '자료 링크 보내드려요', font=F(FM, 36), fill=(210, 205, 200))
        im.alpha_composite(n, (90, int(-170 + 205 * k)))
    return im

SCENES = [scene0, scene1, scene2, scene3, scene4]
def frame(t):
    i = max(j for j in range(5) if t >= S[j])
    im = SCENES[i](t)
    if i > 0: subtitles(im, t)
    # 장면 바뀔 때 0.08초 하얀 번쩍
    for b in S[1:5]:
        if 0 <= t - b < 0.08:
            fl = Image.new('RGBA', (W, H), (255, 255, 255, int(150 * (1 - (t - b) / 0.08)))); im.alpha_composite(fl)
    return im.convert('RGB')

if __name__ == '__main__':
    if len(sys.argv) > 1:   # 미리보기: python3 render.py 1.0 6.5 ...
        for x in sys.argv[1:]:
            frame(float(x)).save(f'prev_{x}.jpg', quality=85)
        sys.exit()
    n = int(END / SPEED * FPS)
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                          '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p', 'silent.mp4'], stdin=subprocess.PIPE)
    for k in range(n):
        p.stdin.write(frame(k / FPS * SPEED).tobytes())
        if k % 150 == 0: print(k, n, flush=True)
    p.stdin.close(); p.wait(); print('done')

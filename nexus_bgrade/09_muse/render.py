"""메타 뮤즈 할 수 있는 일 — 카드형 정리 릴스 (무음 mp4). 시간은 원래 음성 기준(orig), 영상 = orig / SPEED"""
import subprocess, math, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H, FPS = 1080, 1920, 30
SPEED = 1.15
T = [0.0, 7.157, 13.505, 21.133, 28.839, 37.433, 46.681, 55.3]
END = T[-1]
CTA = 49.45                      # '연결 방법…' 시작
FD = '/tmp/nexus_fonts/Pretendard-'
_fc = {}
def F(w, s):
    k = (w, s)
    if k not in _fc: _fc[k] = ImageFont.truetype(f'{FD}{w}.ttf', s)
    return _fc[k]

NAVY = (9, 13, 28); CARD = (22, 29, 52); LINE = (52, 66, 110); BLUE = (47, 107, 255); CYAN = (64, 224, 255)
WHITE = (255, 255, 255); SUB = (186, 194, 214); MUTE = (120, 130, 158); GREEN = (46, 204, 113); OR = (255, 140, 66)
YEL = (255, 216, 77)

def cl(x, a=0., b=1.): return max(a, min(b, x))
def ease(x): x = cl(x); return 1 - (1 - x) ** 3
def back(x):
    x = cl(x); c1 = 1.70158; c3 = c1 + 1
    return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2

# ── 배경 ─────────────────────────────────
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
g = (yy / H)[..., None]
bg = (np.array([14, 20, 44], np.float32) * (1 - g) + np.array([6, 8, 18], np.float32) * g)
glow = np.exp(-(((xx - 540) / 520) ** 2 + ((yy - 560) / 480) ** 2))[..., None]
bg = bg + glow * np.array([30, 55, 130], np.float32) * 0.55
BG = Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8)).convert('RGBA')
del yy, xx, g, glow, bg

# ── 그리기 도우미 (2배로 그려 줄여서 매끈하게) ──────────
def ss(w, h, fn):
    im = Image.new('RGBA', (w * 2, h * 2), (0, 0, 0, 0)); fn(ImageDraw.Draw(im), 2)
    return im.resize((w, h), Image.LANCZOS)

def panel(w, h, fill=CARD + (240,), outline=LINE, r=36, glow_c=None):
    def fn(d, s):
        d.rounded_rectangle([0, 0, w * s - 1, h * s - 1], radius=r * s, fill=fill, outline=outline, width=3 * s)
    im = ss(w, h, fn)
    if glow_c:
        gl = Image.new('RGBA', (w + 80, h + 80), (0, 0, 0, 0))
        ImageDraw.Draw(gl).rounded_rectangle([40, 40, w + 40, h + 40], radius=r, outline=glow_c + (160,), width=10)
        gl = gl.filter(ImageFilter.GaussianBlur(16)); gl.alpha_composite(im, (40, 40)); return gl
    return im

def check_badge(sz=56):
    def fn(d, s):
        d.ellipse([0, 0, sz * s - 1, sz * s - 1], fill=GREEN)
        d.line([(sz * .27 * s, sz * .52 * s), (sz * .44 * s, sz * .68 * s), (sz * .74 * s, sz * .34 * s)], fill=WHITE, width=int(sz * .11 * s), joint='curve')
    return ss(sz, sz, fn)

def glyph(d, kind, x, y, S, s, col=WHITE):
    """S: 아이콘 박스 크기(px, 1배 기준), (x,y) 좌상단 — 2배 캔버스에 그림"""
    X = lambda v: (x + v * S) * s; Y = lambda v: (y + v * S) * s; lw = int(max(3, S * .07) * s)
    if kind == 'mail':
        d.rounded_rectangle([X(.2), Y(.3), X(.8), Y(.72)], radius=int(S * .06 * s), outline=col, width=lw)
        d.line([(X(.22), Y(.33)), (X(.5), Y(.53)), (X(.78), Y(.33))], fill=col, width=lw, joint='curve')
    elif kind == 'form':
        d.rounded_rectangle([X(.28), Y(.2), X(.72), Y(.8)], radius=int(S * .05 * s), outline=col, width=lw)
        for i, v in enumerate((.36, .5, .64)):
            d.line([(X(.37), Y(v)), (X(.63 - .08 * (i == 2)), Y(v))], fill=col, width=lw)
    elif kind == 'plan':
        d.rounded_rectangle([X(.22), Y(.26), X(.78), Y(.78)], radius=int(S * .06 * s), outline=col, width=lw)
        d.line([(X(.22), Y(.4)), (X(.78), Y(.4))], fill=col, width=lw)
        for v in (.36, .64): d.line([(X(v), Y(.18)), (X(v), Y(.31))], fill=col, width=lw)
        d.line([(X(.36), Y(.6)), (X(.46), Y(.68)), (X(.64), Y(.5))], fill=col, width=lw)
    elif kind == 'compare':
        for i, (h0) in enumerate((.35, .55, .25)):
            x0 = .26 + i * .18
            d.rounded_rectangle([X(x0), Y(.78 - h0), X(x0 + .12), Y(.78)], radius=int(S * .03 * s), fill=col)
    elif kind == 'lock':
        d.rounded_rectangle([X(.28), Y(.45), X(.72), Y(.8)], radius=int(S * .06 * s), fill=col)
        d.arc([X(.34), Y(.2), X(.66), Y(.6)], 180, 360, fill=col, width=lw)
        d.line([(X(.34), Y(.4)), (X(.34), Y(.47))], fill=col, width=lw); d.line([(X(.66), Y(.4)), (X(.66), Y(.47))], fill=col, width=lw)
    elif kind == 'cloud':
        for (a, b, r) in ((.36, .55, .16), (.52, .45, .2), (.68, .57, .14)):
            d.ellipse([X(a - r), Y(b - r), X(a + r), Y(b + r)], fill=col)
        d.rounded_rectangle([X(.2), Y(.55), X(.82), Y(.71)], radius=int(S * .08 * s), fill=col)
    elif kind == 'pin':
        d.ellipse([X(.3), Y(.18), X(.7), Y(.58)], fill=col)
        d.polygon([(X(.33), Y(.46)), (X(.67), Y(.46)), (X(.5), Y(.82))], fill=col)
        d.ellipse([X(.43), Y(.31), X(.57), Y(.45)], fill=(0, 0, 0, 0) if col == WHITE else WHITE)
    elif kind == 'chat':
        d.rounded_rectangle([X(.18), Y(.24), X(.82), Y(.66)], radius=int(S * .14 * s), fill=col)
        d.polygon([(X(.3), Y(.62)), (X(.44), Y(.62)), (X(.28), Y(.8))], fill=col)
    elif kind == 'bag':
        d.rounded_rectangle([X(.24), Y(.36), X(.76), Y(.82)], radius=int(S * .06 * s), fill=col)
        d.arc([X(.36), Y(.18), X(.64), Y(.5)], 180, 360, fill=col, width=lw)
    elif kind == 'plane':
        d.polygon([(X(.18), Y(.52)), (X(.82), Y(.28)), (X(.58), Y(.8)), (X(.48), Y(.58))], fill=col)
    elif kind == 'bed':
        d.rounded_rectangle([X(.18), Y(.5), X(.82), Y(.68)], radius=int(S * .03 * s), fill=col)
        d.rounded_rectangle([X(.2), Y(.36), X(.4), Y(.5)], radius=int(S * .04 * s), fill=col)
        d.line([(X(.2), Y(.68)), (X(.2), Y(.78))], fill=col, width=lw); d.line([(X(.8), Y(.68)), (X(.8), Y(.78))], fill=col, width=lw)
    elif kind == 'screen':
        d.rounded_rectangle([X(.2), Y(.22), X(.8), Y(.78)], radius=int(S * .06 * s), outline=col, width=lw)
        d.rectangle([X(.28), Y(.32), X(.48), Y(.5)], fill=col); d.rectangle([X(.52), Y(.32), X(.72), Y(.5)], fill=col)
        d.rectangle([X(.28), Y(.56), X(.72), Y(.68)], fill=col)

def icon(kind, S=110, c1=BLUE, c2=(120, 80, 255)):
    def fn(d, s):
        n = S * s
        for i in range(n):   # 대각 그라데이션 대신 세로 그라데이션
            t = i / n; c = tuple(int(c1[k] * (1 - t) + c2[k] * t) for k in range(3))
            d.line([(0, i), (n, i)], fill=c)
        glyph(d, kind, 0, 0, S, s)
    im = ss(S, S, fn)
    m = Image.new('L', (S * 2, S * 2), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, S * 2 - 1, S * 2 - 1], radius=int(S * .52), fill=255)
    m = m.resize((S, S), Image.LANCZOS)
    out = Image.new('RGBA', (S, S), (0, 0, 0, 0)); out.paste(im, (0, 0), m)
    return out

def pill(text, f, fg, bg_, padx=28, pady=14, outline=None, lead=None):
    tmp = ImageDraw.Draw(Image.new('RGBA', (1, 1)))
    tw = tmp.textlength(text, font=f); bb = f.getbbox('가Ag'); th = bb[3] - bb[1]
    lw = (lead.width + 14) if lead else 0
    w, h = int(tw + padx * 2 + lw), int(th + pady * 2)
    def fn(d, s):
        d.rounded_rectangle([0, 0, w * s - 1, h * s - 1], radius=h * s // 2, fill=bg_, outline=outline, width=3 * s if outline else 0)
    im = ss(w, h, fn); d = ImageDraw.Draw(im)
    if lead: im.alpha_composite(lead, (padx, (h - lead.height) // 2))
    d.text((padx + lw, pady - bb[1]), text, font=f, fill=fg)
    return im

def paste_scaled(dst, src, cx, cy, sc=1.0, alpha=1.0):
    if sc <= 0.02 or alpha <= 0.02: return
    w, h = max(1, int(src.width * sc)), max(1, int(src.height * sc))
    s = src.resize((w, h), Image.BILINEAR) if (w, h) != src.size else src
    if alpha < 0.99:
        s = s.copy(); s.putalpha(s.getchannel('A').point(lambda v: int(v * alpha)))
    dst.alpha_composite(s, (int(cx - w / 2), int(cy - h / 2)))

def wrap(text, f, maxw):
    d = ImageDraw.Draw(Image.new('RGBA', (1, 1))); out = []; cur = ''
    for word in text.split(' '):
        tst = (cur + ' ' + word).strip()
        if d.textlength(tst, font=f) <= maxw: cur = tst
        else: out.append(cur); cur = word
    if cur: out.append(cur)
    return out

# ── 마스코트 ───────────────────────────────
MASC = []
for n in range(7):
    im = Image.open(f'mc{n}.png').convert('RGBA')
    MASC.append(im)
def mascot(im, n, lt, cx, cy, hgt, delay=0.15):
    m = MASC[n]; sc0 = hgt / m.height
    k = back((lt - delay) / 0.4)
    if lt < delay: return
    bob = math.sin(lt * 3.2) * 8
    sh = Image.new('RGBA', (int(hgt * .7), 60), (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse([0, 0, sh.width - 1, 59], fill=(0, 0, 0, 110)); sh = sh.filter(ImageFilter.GaussianBlur(14))
    paste_scaled(im, sh, cx, cy + hgt / 2 - 10, 0.6 + 0.4 * k - abs(bob) / 120)
    paste_scaled(im, m, cx, cy + bob, sc0 * (0.55 + 0.45 * k))

# ── 글자 블록 ───────────────────────────────
TEXT = [
    ('12월 10일 한국 출시', ['메타 AI 비서 뮤즈', '할 수 있는 일 5가지'], '기본 기능은 무료다', '출처: Meta 뉴스룸 (2026.12.10)'),
    ('01  직접 실행', ['시키면 직접 한다'], '메일 발송부터 온라인 신청서 작성까지 알아서 처리한다', '출처: Meta 뉴스룸 (2026.12.10)'),
    ('02  Muse Secure VM', ['앱을 꺼도 일한다'], '클라우드 전용 컴퓨터에서 돌아가서 오래 걸리는 작업도 끝까지 한다', '출처: Meta 뉴스룸 (2026.12.10)'),
    ('03  인스타그램 연동', ['저장한 맛집으로 주말 코스'], 'DM 확인과 답장 초안까지 대신 써 준다', '출처: Meta 뉴스룸 (2026.12.10)'),
    ('04  국내 앱 9곳 연동', ['비교부터 주문까지'], '무신사·올리브영·요기요·쏘카 등에서 비교하고 주문을 돕는다', '출처: Meta 뉴스룸 (2026.12.10) · 구매는 매번 승인'),
    ('05  Spaces(공간)', ['말로 만드는 나만의 화면'], '항공권과 숙소와 일정을 한 화면에 모아 준다', '출처: Meta 뉴스룸 (2026.12.10) · 화면은 예시'),
    ('안심 장치', ['결제·발송 전엔 꼭 승인'], '민감한 작업은 실행 전에 내용을 보여 주고 승인을 받는다', '출처: Meta 뉴스룸 (2026.12.10)'),
    ('자료 받기', ["댓글에 '뮤즈' 남기면"], '연결 방법 정리 자료를 DM으로 보내 준다', '@nexus_studio.kr'),
]
_tb = {}
def text_block(i):
    if i in _tb: return _tb[i]
    lab, heads, sub, foot = TEXT[i]
    lay = Image.new('RGBA', (W, 560), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    parts = []
    p = pill(lab, F('Bold', 34), WHITE, BLUE, padx=26, pady=12)
    y = 0; parts.append((p, 70, y)); y += p.height + 26
    hl = []
    for h_ in heads:
        im = Image.new('RGBA', (W, 100), (0, 0, 0, 0)); dd = ImageDraw.Draw(im)
        dd.text((70, 0), h_, font=F('Black', 80), fill=WHITE); hl.append((im, 0, y)); y += 100
    y += 14
    sl = []
    for ln in wrap(sub, F('SemiBold', 40), 920):
        im = Image.new('RGBA', (W, 60), (0, 0, 0, 0)); ImageDraw.Draw(im).text((70, 0), ln, font=F('SemiBold', 40), fill=SUB)
        sl.append((im, 0, y)); y += 58
    y += 22
    fi = Image.new('RGBA', (W, 44), (0, 0, 0, 0)); ImageDraw.Draw(fi).text((70, 0), foot, font=F('Medium', 28), fill=MUTE)
    _tb[i] = (parts, hl, sl, (fi, 0, y)); return _tb[i]

TOP_Y = 1270
def draw_text(im, i, lt, alpha=1.0):
    parts, hl, sl, foot = text_block(i)
    groups = [parts, hl, sl, [foot]]
    for gi, g_ in enumerate(groups):
        k = ease((lt - 0.05 - gi * 0.09) / 0.35)
        for (lay, x, y) in g_:
            a = k * alpha
            if a <= 0.02: continue
            src = lay
            if a < 0.99:
                src = lay.copy(); src.putalpha(lay.getchannel('A').point(lambda v: int(v * a)))
            im.alpha_composite(src, (x, int(TOP_Y + y + (1 - k) * 34)))

# ── 위쪽 진행 막대 ────────────────────────────
def progress(im, t):
    d = ImageDraw.Draw(im); n = 7; gap = 10; x0, x1 = 40, 1040; sw = (x1 - x0 - gap * (n - 1)) / n
    for i in range(n):
        a, b = T[i], T[i + 1]
        f = cl((t - a) / (b - a))
        x = x0 + i * (sw + gap)
        d.rounded_rectangle([x, 64, x + sw, 72], radius=4, fill=(255, 255, 255, 60))
        if f > 0: d.rounded_rectangle([x, 64, x + sw * f, 72], radius=4, fill=(255, 255, 255, 230))
    d.text((40, 92), 'NEXUS · AI 꿀팁', font=F('Bold', 30), fill=(255, 255, 255, 170))

# ── 카드별 그림 ───────────────────────────────
CHECK = check_badge(58)
TILE = panel(440, 250)

# 0: 훅
HOOK_CHIPS = [('메일', 'mail', (185, 330)), ('인스타 DM', 'chat', (870, 360)), ('쇼핑·배달', 'bag', (210, 860)),
              ('여행 예약', 'plane', (870, 830)), ('나만의 화면', 'screen', (540, 1060))]
HC = [pill(t, F('Bold', 38), WHITE, (30, 40, 72, 235), padx=24, pady=16, outline=LINE, lead=icon(k, 52)) for t, k, _ in HOOK_CHIPS]
MUSE_TAG = pill('Meta Muse', F('Black', 46), WHITE, (24, 32, 60, 240), padx=34, pady=18, outline=BLUE)
def card0(im, lt):
    paste_scaled(im, MUSE_TAG, 540, 230, back(lt / 0.35))
    mascot(im, 0, lt, 540, 640, 620, delay=0.05)
    for i, (t_, k, (x, y)) in enumerate(HOOK_CHIPS):
        a = lt - (0.9 + 0.32 * i)
        if a < 0: continue
        fl = math.sin(lt * 2.4 + i * 1.3) * 7
        paste_scaled(im, HC[i], x if i != 4 else 540, y + fl, back(a / 0.35))

# 1: 직접 실행
C1 = [('mail', '메일 발송', BLUE, (90, 60, 230)), ('form', '신청서 작성', (0, 170, 140), (0, 110, 200)),
      ('plan', '계획 세우기', (255, 120, 60), (230, 60, 120)), ('compare', '가격 비교', (150, 90, 255), (60, 60, 220))]
C1T = []
for k, t_, a, b in C1:
    tl = TILE.copy(); tl.alpha_composite(icon(k, 104, a, b), (36, 73))
    ImageDraw.Draw(tl).text((166, 98), t_, font=F('Bold', 46), fill=WHITE); C1T.append(tl)
def card1(im, lt):
    pos = [(310, 330), (770, 330), (310, 610), (770, 610)]
    for i, (x, y) in enumerate(pos):
        a = lt - (0.1 + 0.12 * i)
        if a < 0: continue
        paste_scaled(im, C1T[i], x, y + 125, 0.8 + 0.2 * back(a / 0.35), cl(a / 0.15))
        c = lt - (1.6 + 0.45 * i)
        if c > 0: paste_scaled(im, CHECK, x + 185, y + 25, back(c / 0.3))
    mascot(im, 1, lt, 830, 1060, 330, delay=0.4)

# 2: 앱 꺼도 계속
PHONE = panel(300, 500, fill=(16, 20, 38, 250), outline=(90, 104, 150), r=48)
pd = ImageDraw.Draw(PHONE); PHONE.alpha_composite(icon('lock', 120, (70, 78, 104), (50, 56, 80)), (90, 150))
pp = pill('앱 종료', F('Bold', 32), WHITE, (60, 66, 92), padx=22, pady=10); PHONE.alpha_composite(pp, ((300 - pp.width) // 2, 310))
VM = panel(470, 470, fill=(20, 32, 70, 245), outline=BLUE, r=40, glow_c=BLUE)
vd = ImageDraw.Draw(VM); VM.alpha_composite(icon('cloud', 140, CYAN, BLUE), (40 + 165, 40 + 60))
tw = vd.textlength('Muse Secure VM', font=F('Black', 42)); vd.text((40 + (470 - tw) / 2, 40 + 220), 'Muse Secure VM', font=F('Black', 42), fill=WHITE)
H24 = pill('계속 실행 중', F('Bold', 30), (10, 30, 20), GREEN, padx=20, pady=8)
def card2(im, lt):
    a = ease(lt / 0.35)
    paste_scaled(im, PHONE, 220, 560, 0.85 + 0.15 * back(lt / 0.4), a)
    if lt > 0.5:
        # 점선 화살표
        d = ImageDraw.Draw(im)
        for j in range(6):
            ph = (lt * 2.2 + j / 6) % 1
            x = 385 + ph * 110
            d.ellipse([x - 7, 553, x + 7, 567], fill=CYAN + (int(255 * math.sin(ph * math.pi)),))
    if lt > 0.6:
        k = back((lt - 0.6) / 0.4)
        vm = VM.copy(); d = ImageDraw.Draw(vm)
        pr = (lt * 0.35) % 1
        d.rounded_rectangle([110, 40 + 300, 440, 40 + 318], radius=9, fill=(40, 52, 96))
        d.rounded_rectangle([110, 40 + 300, 110 + 330 * pr, 40 + 318], radius=9, fill=CYAN)
        vm.alpha_composite(H24, ((vm.width - H24.width) // 2, 40 + 350))
        paste_scaled(im, vm, 790, 560, 0.8 + 0.2 * k, cl((lt - 0.6) / 0.15))
    mascot(im, 2, lt, 820, 1080, 300, delay=0.9)

# 3: 인스타
SAVED = panel(940, 250)
sd = ImageDraw.Draw(SAVED); sd.text((36, 26), '저장한 게시물', font=F('Bold', 36), fill=SUB)
SV = [('맛집', (255, 120, 80), (230, 60, 110)), ('카페', (200, 140, 80), (150, 90, 50)), ('전시', (90, 120, 255), (140, 70, 220))]
SVT = []
for t_, a, b in SV:
    tl = Image.new('RGBA', (270, 150), (0, 0, 0, 0))
    tl.alpha_composite(icon('pin', 100, a, b), (14, 25)); ImageDraw.Draw(tl).text((132, 50), t_, font=F('Black', 44), fill=WHITE); SVT.append(tl)
COURSE = panel(520, 360)
cd = ImageDraw.Draw(COURSE); cd.text((34, 26), '주말 코스', font=F('Black', 40), fill=WHITE)
CR = [('12:00', '브런치'), ('14:30', '카페'), ('17:00', '전시')]
DMC = panel(400, 360, glow_c=None)
dd = ImageDraw.Draw(DMC); DMC.alpha_composite(icon('chat', 80, (255, 90, 140), (180, 70, 255)), (30, 28)); dd.text((128, 46), 'DM 3개', font=F('Black', 40), fill=WHITE)
dd.text((34, 140), '협업 제안 1', font=F('Bold', 34), fill=SUB)
def card3(im, lt):
    paste_scaled(im, SAVED, 540, 380, 0.85 + 0.15 * back(lt / 0.35), cl(lt / 0.15))
    for i in range(3):
        a = lt - (0.3 + 0.15 * i)
        if a > 0: paste_scaled(im, SVT[i], 230 + i * 310, 410, back(a / 0.3))
    if lt > 0.9:
        k = back((lt - 0.9) / 0.35); c = COURSE.copy(); d = ImageDraw.Draw(c)
        for j, (tm, nm) in enumerate(CR):
            if lt > 1.3 + 0.35 * j:
                y = 108 + j * 78
                d.ellipse([36, y + 12, 60, y + 36], fill=CYAN)
                if j < 2: d.line([(48, y + 38), (48, y + 86)], fill=(64, 224, 255, 120), width=4)
                d.text((80, y), tm, font=F('Bold', 36), fill=SUB); d.text((210, y), nm, font=F('Black', 38), fill=WHITE)
        paste_scaled(im, c, 340, 750, 0.85 + 0.15 * k, cl((lt - 0.9) / 0.15))
    if lt > 3.0:
        k = back((lt - 3.0) / 0.35); c = DMC.copy()
        if lt > 3.6:
            pp = pill('답장 초안 작성', F('Bold', 30), (10, 30, 20), GREEN, padx=18, pady=8); c.alpha_composite(pp, (34, 200))
        paste_scaled(im, c, 830, 750, 0.85 + 0.15 * k, cl((lt - 3.0) / 0.15))
        if lt > 3.6: paste_scaled(im, CHECK, 1000, 590, back((lt - 3.6) / 0.3))
    mascot(im, 3, lt, 860, 1090, 280, delay=0.5)

# 4: 국내 앱 9곳
SVC = ['11번가', '마이리얼트립', '무신사·29CM', '쏘카', '요기요', '지니뮤직', 'CJ온스타일', '올리브영', 'G마켓']
SVCT = []
for s_ in SVC:
    tl = panel(300, 120, r=28); d = ImageDraw.Draw(tl)
    f = F('Black', 40 if len(s_) <= 5 else 34); tw = d.textlength(s_, font=f); d.text(((300 - tw) / 2, 36 if len(s_) <= 5 else 40), s_, font=f, fill=WHITE)
    SVCT.append(tl)
ORDER = pill('비교 → 승인 → 주문', F('Black', 42), WHITE, BLUE, padx=40, pady=20)
def card4(im, lt):
    for i in range(9):
        a = lt - (0.1 + 0.09 * i)
        if a < 0: continue
        x = 220 + (i % 3) * 320; y = 300 + (i // 3) * 140
        hi = i in (2, 7, 4, 3) and lt > 2.3
        tl = SVCT[i]
        if hi:
            tl = tl.copy(); ImageDraw.Draw(tl).rounded_rectangle([2, 2, 297, 117], radius=28, outline=CYAN, width=5)
        paste_scaled(im, tl, x, y, back(a / 0.3))
    if lt > 4.6: paste_scaled(im, ORDER, 400, 800, back((lt - 4.6) / 0.35))
    mascot(im, 4, lt, 850, 1070, 300, delay=0.6)

# 5: Spaces
ASK = pill('“여행 준비 공간 만들어 줘”', F('Bold', 40), (20, 20, 30), WHITE, padx=34, pady=20)
SPACE = panel(940, 520, fill=(18, 26, 50, 248), outline=BLUE, r=40)
spd = ImageDraw.Draw(SPACE); spd.text((40, 30), '여행 준비 공간', font=F('Black', 46), fill=WHITE)
ex = pill('예시', F('Bold', 26), SUB, (40, 50, 84), padx=16, pady=6); SPACE.alpha_composite(ex, (940 - ex.width - 36, 38))
SROWS = [('plane', '항공권', '인천 → 오사카 · 1월 24일', (90, 140, 255), (60, 80, 230)), ('bed', '숙소', '난바 근처 호텔 · 2박', (255, 140, 80), (230, 80, 90)),
         ('plan', '일정', 'Day 1 · Day 2 · Day 3', (0, 190, 150), (0, 120, 200))]
def card5(im, lt):
    if lt > 0.1: paste_scaled(im, ASK, 600, 260, back((lt - 0.1) / 0.35))
    if lt > 2.4:
        k = back((lt - 2.4) / 0.4); sp = SPACE.copy(); d = ImageDraw.Draw(sp)
        for j, (ic, a, b_, c1, c2) in enumerate(SROWS):
            if lt > 2.9 + 0.4 * j:
                y = 120 + j * 128
                sp.alpha_composite(icon(ic, 96, c1, c2), (40, y))
                d.text((160, y + 4), a, font=F('Bold', 32), fill=SUB); d.text((160, y + 44), b_, font=F('Black', 40), fill=WHITE)
        paste_scaled(im, sp, 540, 650, 0.85 + 0.15 * k, cl((lt - 2.4) / 0.15))
    mascot(im, 5, lt, 860, 1080, 300, delay=0.5)

# 6: 승인 + 댓글 CTA
APR = panel(820, 430, fill=(20, 28, 54, 250), outline=LINE, r=40)
ad = ImageDraw.Draw(APR); APR.alpha_composite(icon('bag', 90, OR, (230, 80, 90)), (40, 36))
ad.text((156, 40), '결제 승인 요청', font=F('Black', 44), fill=WHITE); ad.text((156, 96), '실행 전에 내용 확인', font=F('Bold', 30), fill=SUB)
ad.text((40, 170), '주문 금액', font=F('Bold', 34), fill=SUB)
tw = ad.textlength('39,000원', font=F('Black', 46)); ad.text((780 - tw, 164), '39,000원', font=F('Black', 46), fill=WHITE)
def card6(im, t, lt):
    if t < CTA:
        a = 1 - ease((t - (CTA - 0.3)) / 0.3)
        ap = APR.copy(); d = ImageDraw.Draw(ap)
        pressed = lt > 1.7
        d.rounded_rectangle([40, 290, 400, 390], radius=24, fill=(48, 56, 86))
        tw = d.textlength('거절', font=F('Bold', 40)); d.text((220 - tw / 2, 316), '거절', font=F('Bold', 40), fill=SUB)
        d.rounded_rectangle([420, 290, 780, 390], radius=24, fill=GREEN if pressed else BLUE)
        lab = '승인 완료' if pressed else '승인'
        tw = d.textlength(lab, font=F('Black', 40)); d.text((600 - tw / 2, 314), lab, font=F('Black', 40), fill=WHITE)
        paste_scaled(im, ap, 540, 560, (0.85 + 0.15 * back(lt / 0.4)) * (0.96 if 1.6 < lt < 1.75 else 1), cl(lt / 0.15) * a)
        mascot(im, 6, lt, 850, 1080, 300, delay=0.5)
    else:
        ct = t - CTA
        d = ImageDraw.Draw(im)
        # DM 알림
        if t > 53.0:
            k = ease((t - 53.0) / 0.35)
            n = panel(900, 150, fill=(36, 40, 60, 250), outline=(80, 90, 130), r=36); nd = ImageDraw.Draw(n)
            n.alpha_composite(icon('chat', 90, (255, 90, 140), (180, 70, 255)), (30, 30))
            nd.text((150, 30), 'nexus_studio.kr', font=F('Black', 38), fill=WHITE); nd.text((150, 84), '뮤즈 연결 방법 자료 보내드려요', font=F('Bold', 34), fill=SUB)
            im.alpha_composite(n, (90, int(150 + 100 * (1 - k))) if k < 1 else (90, 250))
        # 댓글창
        k = back(ct / 0.35)
        bar = Image.new('RGBA', (900, 130), (0, 0, 0, 0)); bd = ImageDraw.Draw(bar)
        bd.rounded_rectangle([0, 0, 899, 129], radius=65, fill=WHITE)
        typed = ''.join(ch for ch, ta in zip('뮤즈', (51.6, 51.85)) if t >= ta)
        if typed: bd.text((60, 30), typed, font=F('Black', 58), fill=(20, 20, 30))
        else: bd.text((60, 38), '댓글 달기...', font=F('Medium', 48), fill=(150, 150, 160))
        bd.ellipse([780, 15, 880, 115], fill=BLUE if typed else (200, 205, 215))
        bd.polygon([(808, 40), (858, 65), (808, 90), (818, 65)], fill=WHITE)
        paste_scaled(im, bar, 540, 620, 0.8 + 0.2 * k, cl(ct / 0.15))
        mascot(im, 3, ct, 540, 930, 300, delay=0.2)

CARDS = [card0, card1, card2, card3, card4, card5]
def frame(t):
    im = BG.copy()
    i = max(j for j in range(7) if t >= T[j])
    lt = t - T[i]
    if i < 6: CARDS[i](im, lt)
    else: card6(im, t, lt)
    # 글자
    if i < 6: draw_text(im, i, lt)
    else:
        if t < CTA: draw_text(im, 6, lt, 1 - ease((t - (CTA - 0.3)) / 0.3))
        else: draw_text(im, 7, t - CTA)
    progress(im, t)
    # 카드 바뀔 때 살짝 번쩍
    for b in T[1:7]:
        if 0 <= t - b < 0.1:
            im.alpha_composite(Image.new('RGBA', (W, H), (255, 255, 255, int(90 * (1 - (t - b) / 0.1)))))
    return im.convert('RGB')

if __name__ == '__main__':
    if len(sys.argv) > 1:
        for x in sys.argv[1:]: frame(float(x)).save(f'prev_{x}.jpg', quality=85)
        sys.exit()
    n = int(END / SPEED * FPS)
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                          '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p', 'silent.mp4'], stdin=subprocess.PIPE)
    for k in range(n):
        p.stdin.write(frame(k / FPS * SPEED).tobytes())
        if k % 300 == 0: print(k, n, flush=True)
    p.stdin.close(); p.wait(); print('done')

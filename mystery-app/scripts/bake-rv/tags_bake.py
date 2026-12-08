# 장치 소품 사진에 '얹혀 있던' CSS 이름표·물건을 사진 속 실제 물건으로 구워 넣는다 (2026-12-08)
#  - 아파트 우편함 이름표(mailwall) · 열쇠함 꼬리표(keys) · 상자 옆 종이테이프 볼펜 글씨(box)
#  - 아파트 301호 가계부·쪽지(unit-book*), 둑길 벤치 종이컵(bank-cup*)  ← story_bake.run() 이 이어서 부른다
#  - 승강장 기둥 네컷사진(platform), 열차 안내판 장치 배경(board)
#  원본은 orig/ 에 보관하고 늘 orig 에서 다시 만든다 (python3 tags_bake.py → 같은 결과)
import os, math, random, shutil, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import baker
HERE = os.path.dirname(os.path.abspath(__file__))
A = '/home/claude/mihaeje-src/mystery-site/web/assets/v2/'
HAND = os.path.join(HERE, 'hand.ttf')


def load(rel):
    o = os.path.join(HERE, 'orig', rel.replace('/', '__'))
    if not os.path.exists(o): shutil.copy(A + rel, o)
    return Image.open(o).convert('RGB')


def save(img, rel, v960=None):
    """v960: None = -960 파일이 이미 있으면 같이 만든다"""
    img.save(A + rel, quality=88, method=6)
    p960 = A + rel.replace('.webp', '-960.webp')
    if v960 or (v960 is None and os.path.exists(p960)):
        img.resize((960, round(img.height * 960 / img.width)), Image.LANCZOS).save(p960, quality=84, method=6)


def seed_np(s):
    np.random.seed(s)  # baker.bake 의 결 노이즈도 매번 같게


# ── 손글씨 ──────────────────────────────────────────────
def hand_run(m, xy, s, px, rnd, stroke=0, wob=1.0, track=0.92):
    """글자마다 기울기·높이·크기를 조금씩 흔든 손글씨를 L 마스크 m 에 그린다 (한 글꼴로 사람 손처럼)"""
    x, y = xy
    for ch in s:
        if ch == ' ':
            x += px * 0.32; continue
        f = ImageFont.truetype(HAND, int(px * rnd.uniform(0.93, 1.06)))
        bb = f.getbbox(ch); w = bb[2] - bb[0] + stroke * 2 + 8; h = int(px * 1.5)
        g = Image.new('L', (int(w + px * 0.4), h), 0)
        ImageDraw.Draw(g).text((px * 0.2 - bb[0], px * 0.15), ch, font=f, fill=255, stroke_width=stroke, stroke_fill=255)
        g = g.rotate(rnd.uniform(-5, 5) * wob, resample=Image.BICUBIC, expand=False)
        dy = rnd.uniform(-0.04, 0.04) * px * wob
        m.paste(255, (int(x - px * 0.2), int(y + dy)), g)
        x += (bb[2] - bb[0]) * track + px * 0.06
    return x


def hand_w(s, px, stroke=0):
    x = 0
    for ch in s:
        if ch == ' ': x += px * 0.32; continue
        f = ImageFont.truetype(HAND, int(px)); bb = f.getbbox(ch); x += (bb[2] - bb[0]) * 0.92 + px * 0.06
    return x + stroke * 2


def ink_mask(text, px, rnd, stroke=0, wob=1.0):
    """글씨 알파 마스크 (L) — 잉크가 있는 자리에 딱 맞게 자른다"""
    W = int(hand_w(text, px, stroke) + px * 0.8); H = int(px * 1.7)
    m = Image.new('L', (W, H), 0)
    hand_run(m, (px * 0.3, px * 0.05), text, px, rnd, stroke, wob)
    bb = m.getbbox() or (0, 0, 2, 2)
    return m.crop(bb)


def wear_ink(mask, rnd, fade=0.85, skip=0.12):
    """마커가 바래고 군데군데 끊긴 느낌: 낮은 주파수 얼룩으로 진하기를 흔든다"""
    a = np.asarray(mask, float) / 255
    h, w = a.shape
    n = cv2.resize(np.random.RandomState(rnd.randrange(1 << 30)).rand(max(2, h // 18), max(2, w // 18)), (w, h), interpolation=cv2.INTER_CUBIC)
    a = a * np.clip(fade + (n - 0.5) * 0.32, 0.45, 1)
    if skip:
        fine = cv2.resize(np.random.RandomState(rnd.randrange(1 << 30)).rand(max(2, h // 4), max(2, w // 4)), (w, h), interpolation=cv2.INTER_LINEAR)
        a = a * np.where(fine < skip, 0.45, 1)
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))


def grime(arr, rnd, amt=1.0, spots=40):
    """종이 얼룩·손때·먼지 (arr: float RGB 0~255)"""
    h, w = arr.shape[:2]
    rs = np.random.RandomState(rnd.randrange(1 << 30))
    low = cv2.resize(rs.rand(4, 6), (w, h), interpolation=cv2.INTER_CUBIC)
    arr = arr * (1 - 0.10 * amt + 0.16 * amt * low[..., None])
    for _ in range(int(spots * amt)):
        x, y, r = rs.randint(0, w), rs.randint(0, h), rs.randint(1, max(2, h // 22))
        cv2.circle(arr, (x, y), r, (arr[min(y, h - 1), min(x, w - 1)] * rs.uniform(0.7, 0.92)).tolist(), -1)
    # 가장자리 때
    yy, xx = np.mgrid[0:h, 0:w]
    edge = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)) / (h * 0.18)
    arr = arr * (0.86 + 0.14 * np.clip(edge, 0, 1)[..., None] ** 0.6)
    return arr


def torn_edge(alpha, rnd, side='lr', depth=0.05):
    """마스킹테이프 끝처럼 찢긴 가장자리"""
    a = np.asarray(alpha).copy(); h, w = a.shape
    rs = np.random.RandomState(rnd.randrange(1 << 30))
    if 'l' in side or 'r' in side:
        prof = np.cumsum(rs.normal(0, 1, h)); prof = (prof - prof.min()) / (np.ptp(prof) + 1e-6)
        prof = prof * 0.6 + 0.4 * rs.rand(h)
        for y in range(h):
            if 'l' in side: a[y, :int(w * depth * prof[y]) + 1] = 0
            if 'r' in side: a[y, w - int(w * depth * prof[::-1][y]) - 1:] = 0
    return Image.fromarray(a)


def name_tag(text, kind, rnd, px=150, ink=(30, 30, 36), lines=None, min_w=0, ref_h=None, wob=1.0, stroke=None, skip=0.12):
    """우편함·열쇠함 이름표 한 장 (크게 그려서 baker 가 줄인다)
    돌려주는 것: (그림, 기준 글씨 높이 px) — 기준 높이를 원하는 화면 px 로 맞춰 폭을 정한다"""
    lines = lines or [text]
    stroke = (3 if kind in ('card', 'mask', 'old') else 0) if stroke is None else stroke
    masks = [wear_ink(ink_mask(l, px, rnd, stroke, wob), rnd, fade=0.95 if kind != 'old' else 0.78, skip=skip) if l.strip() else Image.new('L', (int(px), int(px * 0.66)), 0) for l in lines]
    gap = px * 0.18
    th = sum(m.height for m in masks) + gap * (len(masks) - 1)
    tw = max(m.width for m in masks)
    ref = ref_h or max(m.height for m in masks)
    padx, pady = ref * 0.42, ref * 0.3
    W = int(max(min_w, tw + padx * 2)); H = int(th + pady * 2)
    base = {'card': (238, 236, 228), 'mask': (226, 212, 172), 'old': (222, 210, 182), 'blank': (214, 204, 180)}[kind]
    arr = np.ones((H, W, 3)) * np.array(base, float)
    arr = grime(arr, rnd, 1.2 if kind == 'old' else 0.8)
    if kind == 'mask':  # 테이프 결(가로 주름)
        rs = np.random.RandomState(rnd.randrange(1 << 30))
        arr *= (1 + 0.04 * cv2.resize(rs.rand(H // 6 + 2, 1), (W, H), interpolation=cv2.INTER_LINEAR)[..., None] - 0.02)
    yy, xx = np.mgrid[0:H, 0:W] / np.array([H, W])[:, None, None]
    ga = rnd.uniform(0, math.tau)
    arr *= (1 + 0.09 * ((xx - 0.5) * math.cos(ga) + (yy - 0.5) * math.sin(ga)))[..., None]  # 고르지 않은 빛
    arr *= (1 - 0.10 * np.clip(1 - np.minimum(yy, 1 - yy) * 7, 0, 1))[..., None]  # 위아래 끝이 살짝 들떠 그늘
    im = Image.fromarray(np.clip(arr, 0, 255).astype('uint8')).convert('RGBA')
    alpha = Image.new('L', (W, H), 255)
    if kind == 'mask': alpha = torn_edge(alpha, rnd, 'lr', 0.06)
    if kind in ('old', 'blank'):  # 한 귀퉁이가 떨어져 나감
        ad = ImageDraw.Draw(alpha); c = rnd.choice([0, 1, 2, 3]); s = H * rnd.uniform(0.25, 0.45)
        pts = {0: [(0, 0), (s * 1.3, 0), (0, s)], 1: [(W, 0), (W - s * 1.3, 0), (W, s)], 2: [(0, H), (s * 1.3, H), (0, H - s)], 3: [(W, H), (W - s * 1.3, H), (W, H - s)]}[c]
        ad.polygon(pts, fill=0)
    if kind == 'blank':  # 떼다 만 종이: 윗단 한 줄만 찢겨 남고 나머지는 옅은 풀 자국
        rs = np.random.RandomState(rnd.randrange(1 << 30))
        edge = H * (0.32 + 0.12 * cv2.resize(rs.rand(1, 12), (W, 1), interpolation=cv2.INTER_CUBIC)[0] + 0.05 * rs.rand(W))
        yy2 = np.arange(H)[:, None]
        a0 = np.where(yy2 < edge[None, :], 1.0, 0.18 + 0.1 * cv2.resize(rs.rand(4, 8), (W, H), interpolation=cv2.INTER_CUBIC))
        alpha = Image.fromarray((np.clip(a0, 0, 1) * np.asarray(alpha, float)).astype('uint8'))
    im.putalpha(alpha)
    im = im.filter(ImageFilter.GaussianBlur(1.0))
    y = pady
    for m in masks:
        x = (W - m.width) / 2 + rnd.uniform(-ref * 0.06, ref * 0.06)
        tmp = Image.new('RGBA', im.size, (0, 0, 0, 0)); tmp.paste(Image.new('RGBA', m.size, ink + (255,)), (int(x), int(y)), m)
        ta = np.asarray(tmp, float); ta[..., 3] *= np.asarray(im.split()[3], float) / 255  # 잉크는 종이에만
        im = Image.alpha_composite(im, Image.fromarray(ta.astype('uint8')))
        y += m.height + gap
    if kind == 'card':  # 투명 테이프 두 조각 (살짝 번들거림 + 먼지)
        t = Image.new('RGBA', im.size, (0, 0, 0, 0)); td = ImageDraw.Draw(t)
        for cx in (W * 0.06, W * 0.94):
            w2 = W * 0.11; td.polygon([(cx - w2, -4), (cx + w2, -4), (cx + w2 * 1.1, H + 4), (cx - w2 * 0.9, H + 4)], fill=(250, 248, 240, 70))
        im = Image.alpha_composite(im, t)
    return im, ref


def bake_quad(scene, lab, quad, light=(0.55, 0.6), tint=0.22, blur=0.6, shadow=0.0, shadow_off=(1, 1)):
    """baker.bake 와 같은 빛·결 처리, 자리만 네 꼭짓점(TL, TR, BR, BL)으로 직접 준다 (바닥에 비스듬히 누운 물건)"""
    lw, lh = lab.size; S = 4
    x0 = int(min(p[0] for p in quad)) - 6; y0 = int(min(p[1] for p in quad)) - 6
    x1 = int(max(p[0] for p in quad)) + 8; y1 = int(max(p[1] for p in quad)) + 8
    dst = [((p[0] - x0) * S, (p[1] - y0) * S) for p in quad]
    warped = lab.transform(((x1 - x0) * S, (y1 - y0) * S), Image.PERSPECTIVE, baker.coeffs(dst, [(0, 0), (lw, 0), (lw, lh), (0, lh)]), Image.BICUBIC)
    warped = warped.resize((x1 - x0, y1 - y0), Image.LANCZOS)
    region = scene.crop((x0, y0, x1, y1)).convert('RGB'); reg = np.asarray(region, float) / 255
    rad = max(3, (x1 - x0) / 5)
    L = np.asarray(region.convert('L').filter(ImageFilter.GaussianBlur(rad)), float)[..., None] / 255
    Lc = np.asarray(region.filter(ImageFilter.GaussianBlur(rad)), float) / 255
    mean = reg.reshape(-1, 3).mean(0)
    lab_np = np.asarray(warped, float); rgb = lab_np[..., :3] / 255; al = lab_np[..., 3:] / 255
    lit = rgb * (light[0] + light[1] * L)
    lit = lit * np.clip((Lc + 0.02) / (Lc.mean(-1, keepdims=True) + 0.02), 0.2, 2.5) ** 0.85
    lit = lit * (1 - tint) + (lit.mean(-1, keepdims=True) * (mean / max(mean.mean(), 1e-3))) * tint
    lit = np.clip(lit + np.random.normal(0, 0.018, lit.shape), 0, 1)
    out = reg
    if shadow:
        sh = cv2.GaussianBlur(al[..., 0], (0, 0), 1.6); sh = np.roll(np.roll(sh, shadow_off[1], 0), shadow_off[0], 1) * shadow
        out = reg * (1 - sh[..., None])
    out = out * (1 - al) + lit * al
    o = Image.fromarray((np.clip(out, 0, 1) * 255).astype('uint8'))
    if blur:
        m = Image.fromarray(((al[..., 0] > 0.02) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5))
        o = Image.composite(o.filter(ImageFilter.GaussianBlur(blur)), o, m)
    scene.paste(o, (x0, y0))
    return scene


# ── 1. 우편함 이름표 ─────────────────────────────────────
PLATE_X = [10.45, 28.43, 46.2, 63.3, 78.25, 92.0]
PLATE_Y = [[7.95, 8.6, 9.4, 10.0, 10.0, 10.9], [27.4, 27.7, 28.25, 28.65, 28.7, 29.0], [47.7, 48.0, 48.45, 48.6, 48.7, 48.5], [68.25, 68.25, 68.35, 68.55, 68.6, 68.65], [88.45, 88.65, 88.55, 88.55, 88.4, 88.6]]
MAILROWS = [[f'{f}0{u}' for u in (1, 2, 3, 4)] + x for f, x in zip((5, 4, 3, 2, 1), [['관리실', '신문'], ['반송', '우유'], ['공용', '공사 안내'], ['전단지', '택배 메모'], ['경비', '—']])]


def mailwall():
    rel = 'apartment/props/mailwall.webp'; img = load(rel); W, H = img.size
    rnd = random.Random(301); seed_np(301)
    # 호수 칸(1~4열)은 관리실이 한꺼번에 붙인 흰 카드에 매직, 오른쪽 두 열은 그때그때 붙인 마스킹테이프·헌 종이
    looks = {}
    for r in range(5):
        for c in range(6):
            lab = MAILROWS[r][c]
            if c < 4:
                k = 'card' if (r * 4 + c) % 5 not in (2,) else 'old'
                if lab in ('402', '203'): k = 'mask'
            else:
                k = {'관리실': 'card', '신문': 'mask', '반송': 'old', '우유': 'mask', '공용': 'card', '공사 안내': 'mask', '전단지': 'old', '택배 메모': 'mask', '경비': 'old', '—': 'blank'}[lab]
            looks[(r, c)] = k
    for r in range(5):
        for c in range(6):
            lab = MAILROWS[r][c]; k = looks[(r, c)]
            ink = (34, 34, 40) if k != 'old' else (44, 48, 84)
            if lab == '반송': ink = (150, 36, 30)  # 빨간 매직
            if lab == '—':
                p, ref = name_tag('', 'blank', rnd, lines=[' '], min_w=260, ref_h=100)
            else:
                hangul = c >= 4
                p, ref = name_tag(lab, k, rnd, px=150, ink=ink, min_w=250 if not hangul else 0, ref_h=99 if not hangul else 135, wob=0.3 if hangul else 1.0, stroke=3, skip=0.03 if hangul else 0.12)
            cx, cy = PLATE_X[c] / 100 * W, PLATE_Y[r][c] / 100 * H
            # 이웃 칸 이름표 받침의 높이 차로 기울기 (사진의 원근)
            c0, c1 = max(0, c - 1), min(5, c + 1)
            ang = math.degrees(math.atan2((PLATE_Y[r][c1] - PLATE_Y[r][c0]) / 100 * H, (PLATE_X[c1] - PLATE_X[c0]) / 100 * W))
            ang += rnd.uniform(-2.2, 2.2)
            th = 25 if c < 4 else 27  # 사진 속 글씨 높이(px): 숫자 25 · 한글 27 (한글은 획이 많아 조금 크게)
            wpx = p.width * th / ref
            nl, nr = 1 + rnd.uniform(-0.05, 0.05), 1 + rnd.uniform(-0.05, 0.05)  # 종이가 살짝 휘어 좌우 높이가 다르다
            baker.bake(img, p, (cx + rnd.uniform(-2, 2), cy + rnd.uniform(-1, 1.5)), wpx, angle=ang, lean=rnd.uniform(-1.5, 1.5), near_left=nl, near_right=nr, light=(0.26, 0.95), tint=0.25, blur=0.8 if c >= 4 else 0.95, shadow=0.5)
    save(img, rel)
    return img



# ── 2. 열쇠함 꼬리표 ─────────────────────────────────────
HOOKROWS = [['501', '502', '503', '504'], ['401', '402', '403', '404'], ['301', '302', '303', '304'], ['201', '202', '203', '204'], ['101', '102', '103', '104'], ['B01', 'B02', 'B03', 'B04']]
DISC_X = [320, 448, 575.5, 702.5]          # 사진 속 흰 원판(지름 30px) 가운데
DISC_Y = [56, 159, 262, 363, 463, 564]


def disc_tag(text, rnd, R=200, ink=(30, 32, 44), ew=1.5):
    """타원 종이 꼬리표 스티커: 높이 2R · 폭 2R*ew, 글씨는 고리 위쪽에"""
    S = 2 * R; SW = int(S * ew)
    arr = np.ones((S, SW, 3)) * np.array(rnd.choice([(240, 230, 208), (236, 224, 198), (242, 234, 216)]), float)
    arr = grime(arr, rnd, 0.9, 25)
    yy, xx = np.mgrid[0:S, 0:SW]; r = np.hypot((xx - SW / 2) / (SW / 2), (yy - R) / R)
    arr *= (1 - 0.16 * np.clip((r - 0.78) / 0.22, 0, 1))[..., None]  # 둘레가 살짝 휘어 어둡다
    im = Image.fromarray(np.clip(arr, 0, 255).astype('uint8')).convert('RGBA')
    al = Image.new('L', (SW, S), 0); ImageDraw.Draw(al).ellipse((2, 2, SW - 3, S - 3), fill=255); al = al.filter(ImageFilter.GaussianBlur(2)); im.putalpha(al)
    m = wear_ink(ink_mask(text, 150, rnd, 4, 0.7), rnd, fade=0.95, skip=0.05)
    th = R * 0.9; k = th / m.height; m = m.resize((int(m.width * k), int(th)), Image.LANCZOS)
    if m.width > SW * 0.7: m = m.resize((int(SW * 0.7), m.height), Image.LANCZOS)
    tmp = Image.new('RGBA', im.size, (0, 0, 0, 0)); tmp.paste(Image.new('RGBA', m.size, ink + (255,)), (int(SW / 2 - m.width / 2 + rnd.uniform(-6, 6)), int(R * 0.16)), m)
    ta = np.asarray(tmp, float); ta[..., 3] *= np.asarray(al, float) / 255
    return Image.alpha_composite(im, Image.fromarray(ta.astype('uint8')))


def keys():
    rel = 'apartment/props/keys.webp'; img = load(rel); W, H = img.size
    orig = np.asarray(img, float)
    rnd = random.Random(24); seed_np(24)
    Dn = 60  # 새 꼬리표 폭 60 · 높이 40 (원래 지름 30px 원판 — 휴대폰에서도 호수가 읽히게 키움, 고리·윗줄 열쇠 끝은 피함)
    for r in range(6):
        for c in range(4):
            cx, cy = DISC_X[c], DISC_Y[r]
            t = disc_tag(HOOKROWS[r][c], rnd, ink=(32, 34, 46) if rnd.random() < 0.7 else (36, 48, 110))
            baker.bake(img, t, (cx + rnd.uniform(-0.6, 0.6), cy - 3), Dn, angle=rnd.uniform(-3, 3), light=(0.42, 0.95), tint=0.3, blur=0.6, shadow=0.55)
            # 놋쇠 고리는 꼬리표 위로 다시 (사진의 원래 픽셀) — 원판 아래쪽 반에서 채도 높은 노란 부분만
            x0, x1, y0, y1 = int(cx - 32), int(cx + 32), int(cy - 2), int(cy + 22)
            reg = orig[y0:y1, x0:x1]; mx = reg.max(-1); mn = reg.min(-1)
            brass = ((mx - mn) / (mx + 1) > 0.34) & (reg[..., 0] > reg[..., 2] + 25)  # 흰 원판(누런 흰색)은 빼고 놋쇠만
            brass[:, np.abs(np.arange(x1 - x0) + x0 - cx) > 9] = False  # 고리 둘레만 (옛 원판 테두리는 빼고)
            bm = cv2.GaussianBlur(cv2.dilate(brass.astype(np.uint8) * 255, np.ones((2, 2), np.uint8)).astype(float), (3, 3), 0.8)[..., None] / 255
            cur = np.asarray(img, float)
            cur[y0:y1, x0:x1] = cur[y0:y1, x0:x1] * (1 - bm) + reg * bm
            # 고리가 꼬리표에 드리운 그림자
            sh = np.zeros_like(bm); sh[2:, 1:] = bm[:-2, :-1] * 0.35  # 감싸 돌지 않게 직접 민다
            cur[y0:y1, x0:x1] *= (1 - sh * (1 - bm))
            img = Image.fromarray(np.clip(cur, 0, 255).astype('uint8'))
    save(img, rel)
    return img


# ── 3. 상자 옆 종이테이프 롤: 겉면에 볼펜 글씨 ─────────────
def box():
    rel = 'apartment/props/box.webp'; img = load(rel); W, H = img.size
    rnd = random.Random(3); seed_np(3)
    lines = ['번호: 밤에 켜지는', '순서대로 스위치 번호']
    px = 120
    ms = [ink_mask(l, px, rnd, 0, 0.8) for l in lines]
    # 펼친 겉면(가로 = 둘레 각도, 세로 = 테이프 폭)에 두 줄을 쓴다
    U, V = 1400, 300
    flat = Image.new('L', (U, V), 0)
    y = 18
    for i, m in enumerate(ms):
        k = 118 / m.height; m = m.resize((int(m.width * k), 118), Image.LANCZOS)
        if m.width > U * 0.9: m = m.resize((int(U * 0.9), m.height), Image.LANCZOS)
        flat.paste(m, (int((U - m.width) / 2 + (-30 if i == 0 else 20)), int(y + rnd.uniform(-4, 4))), m)
        y += 140
    # 볼펜: 획이 가늘고 군데군데 잉크가 덜 묻는다
    flat = wear_ink(flat, rnd, fade=0.92, skip=0.08)
    fa = np.asarray(flat, float) / 255
    # 롤 모양 (사진에서 잰 값): 윗면 타원 가운데 (854.5, 462) 반지름 92.5 × 42, 옆면 높이 50 (앞쪽 아래 끝 y 554)
    cx, cy, a, b, hh = 854.5, 462.0, 92.5, 42.0, 50.0
    th0, th1 = math.radians(-62), math.radians(66)
    S = 4
    x0, x1, y0, y1 = 760, 950, 455, 560
    gx, gy = np.meshgrid(np.arange(x0 * S, x1 * S) / S + 0.5 / S, np.arange(y0 * S, y1 * S) / S + 0.5 / S)
    sx = np.clip((gx - cx) / a, -1, 1); th = np.arcsin(sx)
    ytop = cy + b * np.cos(th)
    t = (gy - ytop) / (hh * (0.78 + 0.22 * np.cos(th)))  # 옆쪽은 원근으로 조금 짧다
    u = (th - th0) / (th1 - th0) * U
    v = (t - 0.1) / 0.8 * V
    ok = (t > 0.04) & (t < 0.96) & (th > th0) & (th < th1)
    mp = cv2.remap(fa.astype(np.float32), u.astype(np.float32), v.astype(np.float32), cv2.INTER_LINEAR, borderValue=0) * ok
    mp = cv2.resize(mp, (x1 - x0, y1 - y0), interpolation=cv2.INTER_AREA)
    # 둥근 면이라 옆으로 갈수록 획이 눌리고 흐려진다
    xs = np.arange(x0, x1) + 0.5; edge = np.clip(1 - np.abs((xs - cx) / a) ** 3, 0.35, 1)[None, :]
    al = cv2.GaussianBlur(mp, (0, 0), 0.45) * edge * 0.86
    reg = np.asarray(img, float)[y0:y1, x0:x1] / 255
    ink = np.array([38, 52, 120]) / 255  # 파란 볼펜
    out = reg * (1 - al[..., None] * (1 - ink))
    out = np.clip(out + np.random.normal(0, 0.008, out.shape) * (al[..., None] > 0.03), 0, 1)
    arr = np.asarray(img).copy(); arr[y0:y1, x0:x1] = (out * 255).astype('uint8')
    img = Image.fromarray(arr)
    save(img, rel)
    return img


# ── 4. 301호·둑길: CSS 로 그리던 물건을 상태별 그림으로 ─────────
def open_book(rnd, cover=(38, 58, 48), W=900, H=640, old=False):
    """위에서 본 펼친 가계부 (표 줄 + 흐린 손글씨) — 눕혀 원근을 줄 땐 세로를 누른다"""
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 8, W - 1, H - 1), 14, fill=cover + (255,))
    pg = (232, 224, 204) if not old else (214, 200, 166)
    m = 22; gut = W / 2
    for side in (0, 1):
        xa, xb = (m, gut - 4) if side == 0 else (gut + 4, W - m)
        d.rectangle((xa, m, xb, H - m), fill=pg + (255,))
        # 표 칸 줄
        lw = max(3, W // 220)
        for k in range(1, 15): d.line([(xa + 20, m + 70 + k * (H - 2 * m - 100) / 15), (xb - 20, m + 70 + k * (H - 2 * m - 100) / 15)], fill=(150, 140, 120, 255), width=lw)
        for f in (0.22, 0.5, 0.74): d.line([(xa + (xb - xa) * f, m + 70), (xa + (xb - xa) * f, H - m - 30)], fill=(150, 140, 120, 255), width=lw)
        props_scrawl(d, (xa + 30, m + 76, xb - 30, H - m - 40), rnd, (60, 62, 90, 255), 13)
    arr = np.asarray(im, float)
    # 가운데로 갈수록 종이가 말려 들어가 그늘
    xx = np.abs(np.arange(W) - gut) / gut
    arr[..., :3] *= (0.72 + 0.28 * np.clip(xx * 3.2, 0, 1) ** 0.7)[None, :, None]
    if old:  # 물 먹었다 마른 얼룩
        rs = np.random.RandomState(rnd.randrange(1 << 30)); n = cv2.resize(rs.rand(5, 7), (W, H), interpolation=cv2.INTER_CUBIC)
        arr[..., :3] *= (0.82 + 0.25 * n)[..., None]
    return Image.fromarray(np.clip(arr, 0, 255).astype('uint8'))


def props_scrawl(d, box, rnd, ink, lines):
    import props_bake
    props_bake.scrawl(d, box, rnd, ink, lines)


def lay_flat(sp, squash, lift=0.0):
    """눕힌 종이: 세로만 눌러 원근"""
    W, H = sp.size
    return sp.resize((W, max(2, int(H * squash))), Image.LANCZOS)


def book_view(rnd, squash, cover=(38, 58, 48), old=False, W=1200, thick=0.022, arch=0.05):
    """낮은 눈높이에서 본 펼친 책: 표지(아래) + 책장 앞면(줄무늬) + 말려 올라온 책장 윗면
       squash: 윗면이 눌리는 정도, thick/arch: 폭 대비 책장 두께·말림 높이"""
    top = open_book(rnd, cover=cover, W=W, H=int(W * 0.7), old=old)
    tw, th = top.size; sh = max(4, int(th * squash))
    surf = top.resize((tw, sh), Image.LANCZOS)
    lift = lambda x: W * thick + W * arch * (np.sin(np.clip(abs(x - tw / 2) / (tw / 2), 0, 1) * np.pi) ** 0.8) * (0.35 + 0.65 * np.clip(abs(x - tw / 2) / (tw * 0.06), 0, 1))
    Lmax = int(W * (thick + arch)) + 4
    Hh = sh + Lmax + int(W * 0.012) + 4
    out = np.zeros((Hh, tw, 4), float)
    base = Hh - 2  # 표지 아래 끝
    cv = np.array(cover + (255,), float)
    # 표지판: 책장보다 조금 넓고 얇다
    ct = int(W * 0.012)
    out[base - ct:base, :] = cv * np.array([0.8, 0.8, 0.8, 1])
    s_arr = np.asarray(surf, float)
    edge = np.array((206, 196, 172, 255) if not old else (186, 170, 136, 255), float)
    for x in range(tw):
        if s_arr[:, x, 3].max() < 10: continue
        L = lift(x)
        y_front = base - ct  # 책장 앞 아래 끝
        y_top_front = int(y_front - L)
        # 책장 앞면 (종이 결 가로 줄)
        for y in range(max(0, y_top_front), y_front):
            k = 0.86 + 0.14 * ((y * 7 + x // 40) % 3 == 0)
            out[y, x] = edge * np.array([k, k, k, 1])
        # 윗면: 앞 모서리에서 뒤로 (눌린 높이 sh)
        y0 = y_top_front - sh
        col = s_arr[:, x]
        for j in range(sh):
            yy = y0 + j
            if 0 <= yy < Hh and col[j, 3] > 0: out[yy, x] = col[j]
    im = Image.fromarray(np.clip(out, 0, 255).astype('uint8'))
    return im


def glasses(W=420, H=160):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); c = (52, 30, 26, 255)
    d.ellipse((20, 30, 190, 140), outline=c, width=12); d.ellipse((230, 30, 400, 140), outline=c, width=12)
    d.arc((180, 40, 240, 100), 200, 340, fill=c, width=10)
    return im


def folded_note(rnd, W=420, H=300):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.polygon([(8, 20), (W - 10, 4), (W - 4, H - 12), (14, H - 4)], fill=(236, 230, 214, 255))
    props_scrawl(d, (40, 40, W - 40, H - 40), rnd, (40, 44, 70, 255), 5)
    arr = np.asarray(im, float)
    arr[:, :W // 2, :3] *= np.linspace(0.92, 1.12, W // 2)[None, :, None]  # 반 접었다 편 자국: 금 쪽으로 들떠 밝고
    arr[:, W // 2:, :3] *= np.linspace(0.78, 0.9, W - W // 2)[None, :, None]  # 다른 쪽은 그늘
    arr[:, W // 2 - 4:W // 2 + 4, :3] *= 0.8
    return Image.fromarray(np.clip(arr, 0, 255).astype('uint8'))


def keep_rng(f):
    """story_bake 안에서 불려도 그쪽 난수 흐름을 바꾸지 않게"""
    def g(*a, **k):
        st = np.random.get_state()
        try: return f(*a, **k)
        finally: np.random.set_state(st)
    return g


@keep_rng
def unit_states(base):
    """story_bake 가 만든 unit.webp(평면도 합성본)에서 이어 만든다
       unit-book.webp  : 상자를 연 뒤 — 이삿짐 상자 위에 펼친 가계부(2015) + 돋보기, 싱크대 앞 바닥에 쪽지
       unit-book2.webp : 창고를 다녀온 뒤 — 위에 더해 랜턴 옆 바닥에 펼친 2009년 가계부"""
    rnd = random.Random(2015); seed_np(2015)
    img = base.copy()
    # 맨 위 상자 윗면(사진 x 166~270 · 앞 모서리 y 273)에 펼친 가계부: 윗면이 거의 옆에서 보여 아주 얇게
    b = book_view(rnd, 0.11, thick=0.018, arch=0.045)
    bw = 60; bh = b.height * bw / b.width
    baker.bake(img, b, (212, 273 - bh / 2), bw, angle=0.8, light=(0.32, 0.95), tint=0.3, blur=0.45, shadow=0.5)
    g = lay_flat(glasses(), 0.28)
    baker.bake(img, g, (250, 270.5), 15, angle=-6, light=(0.4, 0.9), tint=0.15, blur=0.35, shadow=0.35)
    # 싱크대 앞 바닥(걸레받이 밑 y 545 아래)에 꺼내 둔 쪽지
    n = folded_note(rnd)
    # 바닥 원근: 먼 쪽(위)이 좁고 짧게, 25° 남짓 돌려 놓임 · 반 접힌 금을 따라 한쪽이 들떠 있다
    bake_quad(img, n, [(831.0, 560.5), (853.5, 555.0), (861.5, 565.0), (835.5, 572.0)], light=(0.22, 0.85), tint=0.22, blur=0.45, shadow=0.55, shadow_off=(1, 1))
    save(img, 'apartment/unit-book.webp', True)
    img2 = img.copy()
    # 창고 가계부(2009, 물 먹은 파란 표지): 랜턴 옆 바닥에 펼쳐 둠 — 랜턴 빛을 받는다
    # 위에서 본 펼친 책을 바닥 원근(먼 쪽이 좁고 짧다)으로 눕히고 15° 남짓 돌려 놓는다
    top = open_book(rnd, cover=(40, 52, 76), W=900, H=640, old=True)
    ga = np.asarray(top, float); ga[..., :3] *= np.linspace(0.8, 1.15, top.width)[None, :, None]  # 오른쪽 랜턴 빛
    top = Image.fromarray(np.clip(ga, 0, 255).astype('uint8'))
    quad = [(147.5, 487.0), (204.5, 482.5), (209.5, 497.5), (144.0, 502.5)]  # TL TR BR BL
    # 랜턴이 오른쪽이라 그림자는 왼쪽으로 · 책 앞 모서리엔 책장 두께(옅은 띠)
    bake_quad(img2, top, quad, light=(0.40, 1.05), tint=0.25, blur=0.45, shadow=0.5, shadow_off=(-3, 1))
    edge = Image.new('RGBA', (400, 20), (186, 172, 140, 255)); ed = np.asarray(edge, float); ed[::4, :, :3] *= 0.85; edge = Image.fromarray(ed.astype('uint8'))
    bake_quad(img2, edge, [(144.0, 502.5), (209.5, 497.5), (209.5, 499.3), (144.0, 504.3)], light=(0.40, 1.0), tint=0.25, blur=0.35)
    save(img2, 'apartment/unit-book2.webp', True)
    return img, img2


def paper_cup(steam=False, W=200, H=330):
    """자판기 종이컵: 아래로 좁아지는 흰 컵, 위 테두리 말림, 안엔 커피"""
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    top, bot, rimh = 70, H - 8, 46
    d.polygon([(8, top), (W - 8, top), (W - 34, bot), (34, bot)], fill=(232, 228, 218, 255))
    d.ellipse((34, bot - 16, W - 34, bot + 6), fill=(214, 210, 200, 255))
    arr = np.asarray(im, float); xx = np.arange(W) / W
    arr[..., :3] *= (0.62 + 0.5 * np.clip(1 - np.abs(xx - 0.3) * 1.6, 0, 1))[None, :, None]  # 왼쪽(가로등 쪽)이 밝다
    im = Image.fromarray(np.clip(arr, 0, 255).astype('uint8')); d = ImageDraw.Draw(im)
    d.ellipse((4, top - rimh / 2, W - 4, top + rimh / 2), fill=(250, 249, 244, 255))  # 테두리 (말린 입술, 가로등 빛을 받아 밝다)
    d.ellipse((16, top - rimh / 2 + 8, W - 16, top + rimh / 2 - 6), fill=(46, 30, 20, 255))  # 커피
    d.line([(10, top + 26), (W - 10, top + 26)], fill=(170, 120, 80, 255), width=10)  # 커피색 띠 무늬
    return im


@keep_rng
def bank_states(base):
    """story_bake 가 만든 bank.webp(철거 안내판 합성본)에서 이어 만든다
       bank-cup.webp      : 안방 불이 켜진 뒤 — 벤치 등받이 윗단에 김 오르는 종이컵
       bank-cup-cold.webp : 엉킨 선을 푼 뒤 — 같은 컵, 김 없음"""
    rnd = random.Random(9); seed_np(9)
    img = base.copy()
    cup = paper_cup()
    # CSS 컵 자리(x 29~31.2% · 바닥 y 79%) = 등받이 윗단 x 308 에서 윗면 y 546
    baker.bake(img, cup, (308, 537.5), 13.5, angle=0, light=(0.35, 0.9), tint=0.2, blur=0.45, shadow=0.0)
    # 등받이 윗면에 닿은 자리 그림자
    arr = np.asarray(img, float); yy, xx = np.mgrid[0:arr.shape[0], 0:arr.shape[1]]
    sh = np.exp(-(((xx - 311) / 8.5) ** 2 + ((yy - 546.5) / 1.6) ** 2)) * 0.45
    arr *= (1 - sh)[..., None]; img = Image.fromarray(np.clip(arr, 0, 255).astype('uint8'))
    save(img, 'apartment/bank-cup-cold.webp', True)
    hot = img.copy(); arr = np.asarray(hot, float)
    # 김: 가는 줄기 셋이 흔들리며 위로 퍼진다 (밝게 더하기, 옅게) — 4배 캔버스에 그려 줄인다
    S4 = 4; x0w, y0w, x1w, y1w = 290, 470, 330, 534
    st = np.zeros(((y1w - y0w) * S4, (x1w - x0w) * S4), np.float32)
    rs = np.random.RandomState(4)
    for k in range(3):
        x = 306.5 + (k - 1) * 2.2; ph = rs.uniform(0, 6); amp = rs.uniform(0.5, 0.9)
        pts = []
        for yv in np.arange(531, 474, -0.25):
            t = (531 - yv) / 57; x += np.sin(yv / 4.5 + ph) * 0.22 * amp + 0.03
            pts.append((x, yv, t))
        for (x, yv, t) in pts:
            w = 0.5 + t * 3.0; a = (1 - t) ** 1.6 * min(1, t * 8) * 0.55
            cv2.circle(st, (int((x - x0w) * S4), int((yv - y0w) * S4)), max(1, int(w * S4)), float(a), -1, lineType=cv2.LINE_AA) if a > 0.01 else None
    st = cv2.GaussianBlur(st, (0, 0), 5)
    st = cv2.resize(st, (x1w - x0w, y1w - y0w), interpolation=cv2.INTER_AREA)
    full = np.zeros(arr.shape[:2]); full[y0w:y1w, x0w:x1w] = st
    arr = arr + (np.array([214, 218, 222]) - arr) * np.clip(full * 0.9, 0, 0.6)[..., None]
    hot = Image.fromarray(np.clip(arr, 0, 255).astype('uint8'))
    save(hot, 'apartment/bank-cup.webp', True)
    return hot, img


# ── 5. 승강장 기둥의 네컷사진: 자료 사진(props/strip.webp)을 줄여 같은 모양으로 ─────
def platform():
    rel = 'station/platform.webp'; img = load(rel); W, H = img.size
    rnd = random.Random(5); seed_np(5)
    a = np.asarray(img)[:, :, ::-1].copy()
    # 1) 그림에 있던 어두운 사진 두 조각(+테이프 자국)을 기둥 콘크리트로 메운다: 오른쪽 옆 콘크리트를 옮겨 와 경계를 녹인다
    hole = np.zeros(a.shape[:2], np.uint8)
    for (x0, y0, x1, y1) in [(168, 98, 223, 196), (162, 216, 217, 274)]:
        hole[y0:y1, x0:x1] = 255
    dx = 66  # 같은 높이, 오른쪽 66px 콘크리트 (깨끗한 면)
    src = np.roll(a, -dx, axis=1)
    a = cv2.seamlessClone(src, a, hole, (int((168 + 223) / 2), int((98 + 274) / 2)), cv2.NORMAL_CLONE) if False else a
    ys, xs = np.where(hole > 0); box = (xs.min() - 6, ys.min() - 6, xs.max() + 7, ys.max() + 7)
    patch = a[box[1]:box[3], box[0] + dx:box[2] + dx]
    pm = np.zeros(patch.shape[:2], np.uint8); pm[6:-7, 6:-7] = hole[box[1] + 6:box[3] - 7, box[0] + 6:box[2] - 7]
    pm = cv2.dilate(pm, np.ones((5, 5), np.uint8))
    a = cv2.seamlessClone(patch, a, pm, ((box[0] + box[2]) // 2, (box[1] + box[3]) // 2), cv2.NORMAL_CLONE)
    img = Image.fromarray(a[:, :, ::-1])
    # 2) 자료 사진에서 종이 두 조각 + 테이프만 오려 낸다 (셋째 칸 자리는 비어 있고 테이프 자국만)
    st = Image.open(A + 'station/props/strip.webp').convert('RGB'); sa = np.asarray(st, float)
    al = Image.new('L', st.size, 0); d = ImageDraw.Draw(al)
    d.rectangle((214, 92, 482, 526), fill=255)          # 1·2번째 칸
    d.rectangle((213, 762, 489, 974), fill=255)         # 4번째 칸
    d.polygon([(258, 36), (437, 33), (438, 112), (261, 118)], fill=235)  # 맨 위 종이테이프
    d.polygon([(256, 531), (300, 531), (300, 551), (256, 551)], fill=200)  # 오려 낸 칸 자리 테이프 자국
    d.polygon([(404, 741), (452, 741), (452, 760), (404, 760)], fill=220)  # 4번째 칸 위 테이프
    al = al.filter(ImageFilter.GaussianBlur(1.2))
    crop = (200, 25, 500, 985)
    # 3) 같은 콘크리트 기둥이 두 사진에서 어떤 빛인지 비교해 색·밝기를 옮긴다 (안개 낀 해 질 녘 · 푸른 빛)
    conc_doc = sa[600:700, 100:200].reshape(-1, 3).mean(0)
    pa = np.asarray(img, float); conc_scene = pa[150:200, 235:280].reshape(-1, 3).mean(0)
    ratio = conc_scene / conc_doc
    spr = np.clip(sa * ratio, 0, 255)
    spr = np.dstack([spr, np.asarray(al, float)])[crop[1]:crop[3], crop[0]:crop[2]]
    k = 0.170; sw, sh = int(round(spr.shape[1] * k)), int(round(spr.shape[0] * k))
    small = Image.fromarray(spr.astype('uint8'), 'RGBA').rotate(-0.6, resample=Image.BICUBIC, expand=False).resize((sw, sh), Image.LANCZOS)
    sm = np.asarray(small, float); rgb = sm[..., :3]; sal = sm[..., 3:] / 255
    # 안개: 대비를 살짝 죽이고 장면 결(노이즈)을 입힌다
    rgb = rgb * 0.86 + conc_scene * 0.14
    rgb = rgb + np.random.normal(0, 3.2, rgb.shape)
    ox, oy = int(round(172.5 - (214 - crop[0]) * k)), int(round(118 - (92 - crop[1]) * k))
    reg = pa[oy:oy + sh, ox:ox + sw]
    # 종이 그림자: 아래로 1px, 아주 옅게
    shd = cv2.GaussianBlur(sal[..., 0], (0, 0), 1.0); shd = np.pad(shd, ((1, 0), (0, 0)))[:-1] * 0.28
    reg = reg * (1 - shd[..., None])
    out = reg * (1 - sal) + rgb * sal
    o = Image.fromarray(np.clip(out, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.5))
    pa[oy:oy + sh, ox:ox + sw] = np.asarray(o, float)
    img = Image.fromarray(np.clip(pa, 0, 255).astype('uint8'))
    save(img, rel)
    return img


# ── 6. 열차 안내판 장치 배경: 밝은 대도시 역 → 대합실(hall.webp)의 어둑한 회벽 ─────
def board():
    rel = 'station/props/board.webp'; img = load(rel); W, H = img.size
    rnd = random.Random(6); seed_np(6)
    a = np.asarray(img, float)
    # 안내판 테두리 (사진에서 잰 값: x 42~980, y 26~655) — 그 밖(천장 조명·바닥·걸이 막대)을 벽으로 바꾼다
    bx0, by0, bx1, by1 = 42, 26, 980, 655
    m = np.zeros((H, W), np.float32); cv2.rectangle(m, (bx0, by0), (bx1, by1), 1.0, -1)
    m = cv2.GaussianBlur(m, (0, 0), 0.8)
    # 대합실 회벽: hall.webp 안내판 둘레에서 잰 색 — 위(천장 쪽)는 어둡고 가운데는 조금 밝다, 오른쪽은 누렇게 어둡다
    h = np.asarray(Image.open(A + 'station/hall.webp').convert('RGB'), float)
    wall_mid = h[60:300, 520:575].reshape(-1, 3).mean(0); wall_top = h[0:60, 560:1050].reshape(-1, 3).mean(0); wall_r = h[150:400, 1110:1150].reshape(-1, 3).mean(0)
    yy, xx = np.mgrid[0:H, 0:W] / np.array([H, W])[:, None, None]
    tv = np.clip(1 - yy * 2.2, 0, 1)[..., None]; rv = np.clip((xx - 0.55) * 1.6, 0, 1)[..., None] * 0.6
    wall = wall_mid * (1 - tv) + wall_top * tv
    wall = wall * (1 - rv) + wall_r * rv
    rs = np.random.RandomState(6)
    low = cv2.resize(rs.rand(6, 9).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
    mid = cv2.resize(rs.rand(40, 60).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
    wall = wall * (0.9 + 0.16 * low[..., None] + 0.05 * mid[..., None]) + rs.normal(0, 3.0, (H, W, 1))
    # 안내판이 벽에 드리운 그림자 (천장 형광등 → 아래로 조금)
    sh = np.zeros((H, W), np.float32); cv2.rectangle(sh, (bx0 + 4, by0 + 10), (bx1 + 2, by1 + 9), 1.0, -1)
    sh = cv2.GaussianBlur(sh, (0, 0), 7) * 0.55
    wall = wall * (1 - sh[..., None])
    # 걸이: 천장 막대 대신 위 모서리 고리 둘에서 철사가 위로 (대합실 안내판처럼)
    wl = Image.fromarray(np.clip(wall, 0, 255).astype('uint8')); d = ImageDraw.Draw(wl)
    for cxh, tilt in ((160, -6), (862, 6)):
        d.line([(cxh, 14), (cxh + tilt, -2)], fill=(34, 33, 31), width=2)
        d.line([(cxh + 3, 16), (cxh + 3 + tilt, 0)], fill=tuple(int(v * 0.8) for v in wall_mid), width=2)  # 철사 그림자
        d.ellipse((cxh - 7, 12, cxh + 7, 30), outline=(40, 39, 37), width=3)
    wall = np.asarray(wl, float)
    # 안내판 자체도 어둑한 대합실 빛에 맞춰 낮춘다 (글자판은 읽히게 165 남짓)
    brd = a * 0.83
    brd[..., 2] *= 0.97; brd[..., 0] *= 0.99  # 형광등 아래 살짝 푸른 쪽
    out = wall * (1 - m[..., None]) + brd * m[..., None]
    img = Image.fromarray(np.clip(out, 0, 255).astype('uint8'))
    save(img, rel)
    return img

if __name__ == '__main__':
    import sys
    todo = sys.argv[1:] or ['mailwall']
    for t in todo: globals()[t](); print('baked', t)

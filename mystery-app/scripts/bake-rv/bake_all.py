# 재수사 장면에 숨은 글씨를 사진처럼 합성해 새 그림을 만든다.
#  <scene>-rv.webp / -rv-960.webp  : 재수사(본편 숨은 글씨)
#  <scene>-rvb.webp / -rvb-960.webp : 숨은 자물쇠(본편 + 숨은 자물쇠 글씨)
import json, math, random, sys, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from fontTools.ttLib import TTFont
import baker
import props_bake
import scene_prep  # 2027-03: 장면 손보기 · 별 스티커 · 다이얼 숫자
A = '/home/claude/mihaeje-src/mystery-site/web/assets/v2/'
OUT = '/home/claude/mihaeje-src/mystery-app/shell/rv-scenes/'
HANDP = 'hand.ttf'; HCM = TTFont(HANDP).getBestCmap()
NSANS = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'; NSERIF = '/usr/share/fonts/opentype/noto/NotoSerifCJK-Black.ttc'
MONO = '/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf'
SC = 2  # 원본 1024 → 2048 로 키워서 합성
def F(path, px, idx=0): return ImageFont.truetype(path, max(4, int(round(px))), index=idx)
def hexrgb(h, d=(43, 38, 32)):
    if not h: return d
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def text_run(d, xy, s, px, fill, stroke=0, track=1.0):
    """손글씨 글꼴에 없는 글자(♥ 등)는 본고딕으로"""
    x, y = xy
    for ch in s:
        f = F(HANDP, px) if ord(ch) in HCM else F(NSANS, px * 0.82, 1)
        d.text((x, y + (0 if ord(ch) in HCM else px * 0.12)), ch, font=f, fill=fill, stroke_width=stroke, stroke_fill=fill)
        x += d.textlength(ch, font=f) * (track if 0x3131 <= ord(ch) <= 0x318E else 1)
    return x
def run_w(s, px):
    tmp = ImageDraw.Draw(Image.new('L', (1, 1))); return text_run(tmp, (0, 0), s, px, 0) 
def ink_layer(m, W):
    """글씨 하나를 4배로 그린 알파 마스크 (회전·좌우반전 포함)"""
    em = m.get('size', 0.9) / 100 * W * 4 * (1 if (m.get('osd') or m.get('fog')) else 1.3)  # 합성하면 흐려지니 손글씨는 조금 크게
    if m.get('osd'): f = F(MONO, em * 0.95); w = int(ImageDraw.Draw(Image.new('L', (1, 1))).textlength(m['t'], font=f)) + int(em)
    else: w = int(run_w(m['t'], em)) + int(em)
    h = int(em * 1.6)
    L = Image.new('L', (w, h), 0); d = ImageDraw.Draw(L)
    if m.get('osd'): d.text((em / 2, em * 0.25), m['t'], font=F(MONO, em * 0.95), fill=255)
    elif m.get('fog'): text_run(d, (em / 2, em * 0.2), m['t'], em, 255, stroke=int(em * 0.06))
    else: text_run(d, (em / 2, em * 0.2), m['t'], em, 255)
    if m.get('mirror'): L = L.transpose(Image.FLIP_LEFT_RIGHT)
    L = L.rotate(-m.get('rot', 0), resample=Image.BICUBIC, expand=True)
    return L.resize((max(1, L.width // 4), max(1, L.height // 4)), Image.LANCZOS)
def put_ink(img, m):
    W, H = img.size
    a = ink_layer(m, W)
    cx, cy = m['x'] / 100 * W, m['y'] / 100 * H
    x0, y0 = int(cx - a.width / 2), int(cy - a.height / 2)
    reg = np.asarray(img.crop((x0, y0, x0 + a.width, y0 + a.height)), float) / 255
    al = np.asarray(a, float)[..., None] / 255
    ink = np.array(hexrgb(m.get('color')), float) / 255
    lum = ink @ [0.3, 0.59, 0.11]
    Lb = np.asarray(img.crop((x0, y0, x0 + a.width, y0 + a.height)).convert('L').filter(ImageFilter.GaussianBlur(6)), float)[..., None] / 255
    if m.get('fog'):  # 김 서린 유리에 손가락: 닦인 자리는 바깥이 더 또렷하고 밝게 비친다
        al = np.asarray(Image.fromarray((al[..., 0] * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.4)), float)[..., None] / 255
        out = reg + al * 0.55 * (np.array([0.86, 0.9, 0.95]) - reg)
    elif m.get('osd'):  # 모니터 화면 글씨: 밝게, 살짝 번짐
        glow = np.asarray(Image.fromarray((al[..., 0] * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(2)), float)[..., None] / 255
        out = reg + (glow * 0.35 + al * 0.75) * (ink - reg)
    elif lum < 0.5:  # 어두운 잉크: 곱하기 (종이 결과 조명이 그대로 비친다)
        out = reg * (1 - al * 0.92 * (1 - ink))
    else:  # 밝은 잉크(분필·흰 펜): 조명 따라 밝기
        lit = ink * (0.55 + 0.55 * Lb)
        out = reg + al * 0.88 * (lit - reg)
    out = np.clip(out + np.random.normal(0, 0.012, out.shape) * (al > 0.02), 0, 1)
    o = Image.fromarray((out * 255).astype('uint8'))
    o = o.filter(ImageFilter.GaussianBlur(m.get('blur', 0.4)))  # blur: 원본 글씨가 흐린 자리(화이트보드 등)에 맞춤
    mask = Image.fromarray(((al[..., 0] > 0.01) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1))
    img.paste(o, (x0, y0), mask)
PAPER = {None: ((236, 232, 220), 'hand'), 'kraft': ((196, 172, 128), 'hand'), 'white': ((246, 243, 238), 'hand'), 'brass': ((196, 160, 86), 'serif')}
def tag_img(m, seed):
    rnd = random.Random(seed)
    paper, font = PAPER[m.get('paper')]
    ink = hexrgb(m.get('color'), (29, 44, 90))
    em = 200
    lines = m.get('lines') or [m['t']]
    tally = m.get('tally', 0)
    big = em * (1.7 if tally else 1.55 if m.get('lines') else 1)
    if font == 'serif': f = F(NSERIF, em, 1); ws = [ImageDraw.Draw(Image.new('L', (1, 1))).textlength(l, font=f) for l in lines]
    else: ws = [run_w(l, big) for l in lines]
    s = em / 10.5 * 0.95
    tw = (math.ceil(tally / 5) * 11.5 * s + em * 0.3) if tally else 0
    pad = em * (0.18 if m.get('lines') else 0.42)
    W = int(max(ws) + tw + pad * 2); H = int((big * 1.15) * len(lines) + pad * 1.1)
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    r = int(H * 0.5) if m.get('paper') == 'white' else int(em * 0.08)
    d.rounded_rectangle((0, 0, W - 1, H - 1), r, fill=paper + (255,))
    px = im.load()
    for _ in range(W * H // 60):  # 종이 얼룩
        x, y = rnd.randrange(W), rnd.randrange(H); p = px[x, y]
        if p[3]: v = rnd.randint(-12, 6); px[x, y] = (max(0, p[0] + v), max(0, p[1] + v), max(0, p[2] + v), 255)
    if m.get('paper') == 'brass':  # 놋쇠: 위는 밝고 아래는 어둡게
        g = np.linspace(1.18, 0.7, H)[:, None, None]; arr = np.asarray(im, float); arr[..., :3] *= g; im = Image.fromarray(np.clip(arr, 0, 255).astype('uint8'))
    im = im.filter(ImageFilter.GaussianBlur(1.5)); d = ImageDraw.Draw(im)
    y = pad * 0.45
    for l, w in zip(lines, ws):
        x = (W - tw - w) / 2 if not tally else pad
        if font == 'serif': d.text((x, y - em * 0.08), l, font=F(NSERIF, em, 1), fill=ink + (255,))
        else: text_run(d, (x, y), l, big, ink + (255,))
        y += big * 1.15
    if tally: baker.tally_strokes(d, tally, pad + ws[0] + em * 0.3, H / 2 - 5 * s, s, ink + (255,), int(em * 0.11), rnd)
    if m.get('lines'):  # 병 라벨: 글씨만 다시 그려 실제 잉크 크기에 맞춰 종이를 자른다
        rows = []
        for l in lines:  # 줄마다 따로 그려 잉크 영역으로 잘라 가운데 맞춘다
            c = Image.new('RGBA', (int(big * (len(l) + 2)), int(big * 1.6)), (0, 0, 0, 0))
            text_run(ImageDraw.Draw(c), (big * 0.5, big * 0.2), l, big, ink + (255,), track=0.62); rows.append(c.crop(c.getchannel('A').getbbox()))
        gap = int(big * 0.22); TW = max(r.width for r in rows); TH = sum(r.height for r in rows) + gap * (len(rows) - 1)
        t = Image.new('RGBA', (TW, TH), (0, 0, 0, 0)); y = 0
        for r in rows: t.alpha_composite(r, ((TW - r.width) // 2, y)); y += r.height + gap
        im = tight(t, paper, 0.1, seed=seed)
        return im, im.height / 2.2
    return im, (big if not tally else em * 1.7)
def tight(im, paper, pad_frac, radius_frac=0.06, seed=1):
    """글씨가 그려진 투명 판에서 실제 잉크 영역만큼만 종이를 깐다"""
    rnd = random.Random(seed)
    bb = im.getchannel('A').getbbox(); ink = im.crop(bb)
    p = int(max(ink.size) * pad_frac) + 8
    W, H = ink.width + p * 2, ink.height + int(p * 1.6)
    base = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(base)
    d.rounded_rectangle((0, 0, W - 1, H - 1), int(min(W, H) * radius_frac), fill=paper + (255,))
    px = base.load()
    for _ in range(W * H // 60):
        x, y = rnd.randrange(W), rnd.randrange(H); q = px[x, y]
        if q[3]: v = rnd.randint(-12, 6); px[x, y] = (max(0, q[0] + v), max(0, q[1] + v), max(0, q[2] + v), 255)
    base = base.filter(ImageFilter.GaussianBlur(1.5))
    base.alpha_composite(ink, (p, int(p * 0.8)))
    return base
def put_tag(img, m, seed):
    W, H = img.size
    lab, em = tag_img(m, seed)
    target_em = m.get('size', 1.2) / 100 * W * (1.7 if m.get('tally') else 1) if m.get('tally') else m.get('size', 1.2) / 100 * W
    scale = target_em / em * (1.0 if m.get('lines') else 0.75 if m.get('paper') == 'brass' else 1)
    width = lab.width * scale
    baker.bake(img, lab, (m['x'] / 100 * W, m['y'] / 100 * H), width, angle=m.get('rot', 0) + m.get('skew', 0), lean=m.get('lean', 0),
               near_left=m.get('nearL', 1), near_right=m.get('nearR', 1), light=tuple(m.get('light', (0.3, 0.78))), tint=0.25, blur=0.6 * SC / 2, shadow=0.3)
def render(rid, scene, micros, suffix, props=(), ep=None):
    src = Image.open(A + (ep or rid) + '/' + scene + '.webp').convert('RGB')  # ep: 재수사 id 와 이야기 id 가 다를 때 (2027-03~)
    img = src.resize((src.width * SC, src.height * SC), Image.LANCZOS)
    img = scene_prep.prep(img, rid)
    props_bake.bake_props(img, rid, props)
    for i, m in enumerate(micros):
        if m.get('star'): scene_prep.put_star(img, m, i * 13 + 5)
        elif m.get('dial'): scene_prep.put_dial(img, m)
        elif m.get('tag'): put_tag(img, m, i * 7 + 3)
        else: put_ink(img, m)
    import os; od = OUT + rid + '/'; os.makedirs(od, exist_ok=True)
    img.save(od + scene + suffix + '.webp', quality=84, method=6)
    img.resize((960, round(img.height * 960 / img.width)), Image.LANCZOS).save(od + scene + suffix + '-960.webp', quality=82, method=6)
D = json.load(open('micro.json'))
only = sys.argv[1:]
for rid, v in D.items():
    if only and rid not in only: continue
    PR = json.load(open('props.json'))[rid]
    render(rid, v['scene'], v['micro'], '-rv', PR['props'], v.get('ep'))
    render(rid, v['scene'], v['micro'] + v['bmicro'], '-rvb', PR['props'] + PR['bprops'], v.get('ep'))
    print('baked', rid)

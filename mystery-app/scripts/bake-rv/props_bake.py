# 재수사 쪽지·엽서·봉투·꼬리표를 장면 사진에 실제 물건처럼 합성한다 (bake_all 에서 불러 씀)
import math, random, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import baker
HAND = 'hand.ttf'
WORDS = ['오늘', '내일', '오후', '꼭', '전화', '부탁', '두고', '갑니다', '먼저', '다시', '확인', '놓고', '나중에', '보내', '드려요', '저녁', '그대로']
# 사건별 쪽지 자리: (모양, 폭%, 회전, 종이) / 'skip' = 그림에 이미 있는 물건
LOOK = {
 'cat-invite': ['skip', ('table', 2.6, -8), 'skip', ('table', 2.4, 6), ('table', 3.0, -4, 'post'), ('table', 3.4, 9, 'post'), ('table', 3.0, -12, 'post'), ('table', 3.4, 4, 'post')],
 'station': [('table', 3.0, -6), ('table', 3.4, 3, None, 0, 6), ('wall', 2.4, -3)],
 'letter': ['skip', ('shelf', 3.0, 0, 'env'), 'skip', ('shelf', 3.0, 12, 'env'), 'skip', ('table', 3.0, -6, 'post'), ('table', 3.0, 8, 'post'), ('table', 3.2, -10, 'post'), ('shelf', 3.0, -8, 'post')],
 'studio': ['skip', ('hang', 1.6, 6), ('wall', 3.0, 2, 'env'), ('table', 2.6, -6), ('table', 2.4, 10), ('table', 2.8, -4, 'env'), ('wall', 2.4, -4), ('wall', 2.0, 5)],
 'pet-home': ['skip', ('table', 2.6, -7), ('table', 1.6, 20, 'tag'), ('wall', 2.2, 3), ('table', 2.6, 6)],
 'ohang': [('table', 2.6, -5), 'skip', ('table', 2.4, 7), ('wall', 2.2, -2)],
 'laundry': ['skip', ('wall', 3.0, 0, None, 6.5, 0), 'skip', ('table', 2.6, 14)],
 'apartment': ['skip', ('wall', 2.2, 3), 'skip', ('table', 2.6, -5), 'skip'],
 'garage': [('wall', 2.2, -4, 'sticky'), ('hang', 1.3, 8), ('hang', 1.3, -6), ('hang', 1.3, 5), 'skip'],
 'radio': ['skip', ('table', 3.0, 4, None, 1.5, 6), ('shelf', 2.6, -3, 'post'), 'skip', ('table', 2.4, -9, None, -6, -2), ('shelf', 2.2, 4)],
 # 2027-03 재수사 (본편 쪽지 + 숨은 자물쇠 쪽지 차례)
 'laundry-store': ['skip', ('table', 2.8, -6)],
 'station-surim': ['skip', ('wall', 1.9, -4), ('wall', 1.7, 3), ('table', 2.4, 8), ('table', 2.8, -5), ('wall', 2.4, 1), ('wall', 1.7, -2)],
 'letter-alley': [('wall', 1.4, -4, 'post'), ('table', 3.4, 7), ('wall', 1.7, 2), ('wall', 1.6, -2), ('wall', 1.6, 3), ('wall', 1.5, 3)],
 'studio-front': ['skip', ('table', 2.6, 6), ('table', 2.6, -8)],
}
PAPERC = {'note': (238, 234, 222), 'post': (232, 224, 205), 'env': (226, 214, 186), 'sticky': (238, 214, 98), 'tag': (205, 182, 136)}
def scrawl(d, box, rnd, ink, lines):
    """흐릿한 손글씨 줄: 읽히지 않게 (자료 내용은 열어서 본다)"""
    x0, y0, x1, y1 = box; lh = (y1 - y0) / (lines + 0.5)
    f = ImageFont.truetype(HAND, int(lh * 0.62))
    for i in range(lines):
        y = y0 + lh * (i + 0.3); x = x0
        lim = x1 - rnd.uniform(0, (x1 - x0) * 0.35)
        while x < lim:
            w = rnd.choice(WORDS); d.text((x, y), w, font=f, fill=ink); x += d.textlength(w, font=f) + lh * 0.3
def paper(kind, rnd):
    if kind == 'tag':
        W, H = 260, 470; im = Image.new('RGBA', (W, H + 260), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
        d.line([(W / 2, 0), (W / 2 + rnd.uniform(-20, 20), 300)], fill=(235, 232, 220, 255), width=6)  # 끈
        d.polygon([(40, 300), (W - 40, 300), (W, 360), (W, 260 + H), (0, 260 + H), (0, 360)], fill=PAPERC['tag'] + (255,))
        d.ellipse((W / 2 - 18, 322, W / 2 + 18, 358), fill=(60, 50, 40, 255))
        scrawl(d, (24, 400, W - 24, 260 + H - 30), rnd, (40, 34, 30, 255), 3); return im
    if kind == 'ribbon':
        W, H = 600, 360; im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
        for col in [(205, 120, 140), (110, 150, 200), (120, 170, 120), (220, 190, 110)]:
            pts = []; x, y = rnd.uniform(60, 160), rnd.uniform(80, 280)
            for t in range(60): x += rnd.uniform(-14, 22); y += math.sin(t / 4 + rnd.random()) * 18; pts.append((min(W - 20, max(20, x)), min(H - 20, max(20, y))))
            d.line(pts, fill=col + (255,), width=30, joint='curve')
        return im
    kk = 'post' if kind == 'post' else 'env' if kind == 'env' else 'sticky' if kind == 'sticky' else 'note'
    W, H = {'note': (440, 560), 'post': (600, 400), 'env': (620, 400), 'sticky': (420, 420)}[kk]
    im = Image.new('RGBA', (W, H), PAPERC[kk] + (255,)); d = ImageDraw.Draw(im)
    px = im.load()
    for _ in range(W * H // 50):
        x, y = rnd.randrange(W), rnd.randrange(H); q = px[x, y]; v = rnd.randint(-10, 5); px[x, y] = (max(0, q[0] + v), max(0, q[1] + v), max(0, q[2] + v), 255)
    im = im.filter(ImageFilter.GaussianBlur(1.6)); d = ImageDraw.Draw(im)
    ink = (38, 42, 70, 255)
    if kk == 'note' or kk == 'sticky': scrawl(d, (40, 50, W - 40, H - 40), rnd, ink, 5)
    if kk == 'post':
        d.rectangle((W - 120, 30, W - 30, 130), fill=(190, 90, 80, 255)); d.rectangle((W - 112, 38, W - 38, 122), outline=(240, 230, 210, 255), width=4)
        d.line([(W / 2, 40), (W / 2, H - 40)], fill=(150, 140, 120, 255), width=3)
        scrawl(d, (36, 60, W / 2 - 30, H - 40), rnd, ink, 4)
        for i in range(3): d.line([(W / 2 + 30, 200 + i * 55), (W - 40, 200 + i * 55)], fill=(160, 150, 130, 255), width=3)
    if kk == 'env':
        d.line([(0, 0), (W / 2, H * 0.55), (W, 0)], fill=(190, 176, 146, 255), width=5)
        d.rectangle((W - 120, H - 150, W - 40, H - 50), fill=(120, 140, 170, 255))
        scrawl(d, (60, H * 0.6, W - 160, H - 30), rnd, ink, 2)
    # 귀퉁이 살짝 접힘·그늘
    shade = Image.new('L', (W, H), 0); sd = ImageDraw.Draw(shade); sd.polygon([(W - 60, 0), (W, 0), (W, 60)], fill=70)
    arr = np.asarray(im, float); arr[..., :3] *= (1 - np.asarray(shade, float)[..., None] / 255 * 0.4); return Image.fromarray(arr.clip(0, 255).astype('uint8'))
def bake_props(img, rid, props, seed0=0):
    W, H = img.size; looks = LOOK.get(rid, [])
    for i, p in enumerate(props):
        lk = looks[i] if i < len(looks) else 'skip'
        if lk == 'skip': continue
        shape, wp, rot = lk[:3]; dx = lk[4] if len(lk) > 4 else 0; dy = lk[5] if len(lk) > 5 else 0
        pk = lk[3] if len(lk) > 3 and lk[3] else ('tag' if p['kind'] == 'tag' else 'ribbon' if shape == 'ribbon' else p['kind'] if p['kind'] in ('env', 'post') else 'note')
        if p['kind'] == 'postcard': pk = lk[3] if len(lk) > 3 and lk[3] else 'post'
        rnd = random.Random(seed0 + i * 31 + len(rid))
        im = paper('tag' if shape == 'hang' else 'ribbon' if shape == 'ribbon' else pk, rnd)
        if pk == 'tag' and shape != 'hang': im = im.crop((0, 260, im.width, im.height))  # 눕힌 꼬리표는 끈 없이
        width = wp / 100 * W
        cx, cy = (p['x'] + dx) / 100 * W, (p['y'] + dy) / 100 * H
        if shape in ('table', 'ribbon'):  # 바닥·탁자에 누운 종이: 세로를 눌러 원근
            baker.bake(img, im.resize((im.width, int(im.height * 0.42))), (cx, cy), width, angle=rot, lean=0, light=(0.35, 0.8), tint=0.15, blur=0.55, shadow=0.45)
        elif shape == 'hang':
            baker.bake(img, im, (cx, cy - width * 0.6), width, angle=rot, lean=rot * 0.5, light=(0.3, 0.8), tint=0.15, blur=0.55, shadow=0.4)
        else:  # wall / shelf
            baker.bake(img, im, (cx, cy), width, angle=rot, lean=0, light=(0.32, 0.8), tint=0.15, blur=0.55, shadow=0.38)

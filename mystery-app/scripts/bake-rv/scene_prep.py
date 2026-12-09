# 2027년 3월 재수사용: 장면 사진을 합성 전에 손보는 일 (지우고 다시 쓰기) + 별 스티커·다이얼 숫자 합성
#  bake_all.render 가 불러 쓴다. 늘 원본 장면에서 다시 시작하므로 여러 번 돌려도 같은 결과.
import math, random, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import baker
MONO = '/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf'
def erase(img, box):
    """box(그림 비율) 안을 주변 색으로 메운다 (화이트보드 글씨 지우기)"""
    W, H = img.size; a = np.asarray(img)[:, :, ::-1].copy()
    m = np.zeros(a.shape[:2], np.uint8); x0, y0, x1, y1 = [int(v) for v in (box[0] * W, box[1] * H, box[2] * W, box[3] * H)]
    m[y0:y1, x0:x1] = 255
    r = cv2.inpaint(a, m, 7, cv2.INPAINT_TELEA)
    out = Image.fromarray(r[:, :, ::-1])
    # 메운 자리에 보드 결(아주 옅은 잡티)을 다시 얹는다
    reg = np.asarray(out.crop((x0, y0, x1, y1)), float)
    reg += np.random.RandomState(x0).normal(0, 1.6, reg.shape)
    out.paste(Image.fromarray(np.clip(reg, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.6)), (x0, y0))
    return out
def laundry_store(img):
    # 편의점 근무표: 야간 줄 월~금 다섯 칸의 이름만 지운다 (칸 선·줄 이름 빨간 글씨는 그대로)
    cols = [0.4988, 0.5237, 0.5493, 0.575, 0.6006, 0.6262]
    for c in range(5):
        img = erase(img, (cols[c] + 0.0045, 0.3565, cols[c + 1] - 0.0045, 0.3875))
    return img
PREP = {'laundry-store': laundry_store}
def prep(img, rid):
    f = PREP.get(rid)
    return f(img) if f else img
def star_img(seed, col=(214, 176, 52)):
    """노란 별 스티커 (반짝이 없는 종이 스티커 · 가장자리 흰 테두리)"""
    rnd = random.Random(seed); S = 400; im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    def pts(R, r):
        out = []
        for i in range(10):
            a = -math.pi / 2 + i * math.pi / 5; rr = R if i % 2 == 0 else r
            out.append((S / 2 + math.cos(a) * rr, S / 2 + 6 + math.sin(a) * rr))
        return out
    d.polygon(pts(190, 80), fill=(236, 230, 210, 255))  # 흰 테두리(칼선)
    d.polygon(pts(172, 70), fill=col + (255,))
    px = im.load()
    for _ in range(9000):
        x, y = rnd.randrange(S), rnd.randrange(S); p = px[x, y]
        if p[3]: v = rnd.randint(-14, 8); px[x, y] = (max(0, p[0] + v), max(0, p[1] + v), max(0, p[2] + v), 255)
    g = np.linspace(1.08, 0.86, S)[:, None]  # 위는 조금 밝게
    a = np.asarray(im, float); a[..., :3] *= g[..., None]; im = Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
    return im.filter(ImageFilter.GaussianBlur(1.6))
def put_star(img, m, seed):
    W, H = img.size
    baker.bake(img, star_img(seed), (m['x'] / 100 * W, m['y'] / 100 * H), m.get('size', 2.3) / 100 * W, angle=m.get('rot', 0),
               light=(0.45, 0.62), tint=0.18, blur=0.7, shadow=0.28)
def put_dial(img, m):
    """보관함 번호 다이얼 창: 바퀴 넷에 지금 맞춰진 숫자 (검은 창 안 흰 숫자)"""
    W, H = img.size; x0, y0, x1, y1 = [int(v) for v in (0.6094 * W, 0.5735 * H, 0.6272 * W, 0.6025 * H)]
    w, h = x1 - x0, y1 - y0; S = 6
    lab = Image.new('RGB', (w * S, h * S), (22, 21, 18)); d = ImageDraw.Draw(lab)
    f = ImageFont.truetype(MONO, int(h * S * 0.5))
    t = str(m['t']); cw = w * S / len(t)
    col = tuple(int(m.get('color', '#f2f0e8').lstrip('#')[i:i + 2], 16) for i in (0, 2, 4))
    for i, ch in enumerate(t):
        cx = cw * (i + 0.5)
        d.rectangle((cx - cw * 0.34, h * S * 0.08, cx + cw * 0.34, h * S * 0.92), fill=(40, 38, 34))  # 바퀴 (사이는 검은 틈)
        for k in range(2): d.line((cx - cw * 0.34, h * S * (0.14 + k * 0.72), cx + cw * 0.34, h * S * (0.14 + k * 0.72)), fill=(28, 27, 24), width=3)  # 위아래 바퀴 눈금
        tw = d.textlength(ch, font=f); d.text((cx - tw / 2, h * S * 0.2), ch, font=f, fill=tuple(int(v * 0.62) for v in col))  # 칠이 바랜 흰 숫자
    lab = lab.resize((w, h), Image.LANCZOS)
    reg = np.asarray(img.crop((x0, y0, x1, y1)), float); a = np.asarray(lab, float)
    L = np.asarray(img.crop((x0 - 20, y0 - 20, x1 + 20, y1 + 20)).convert('L').filter(ImageFilter.GaussianBlur(10)), float)[20:-20, 20:-20, None] / 255
    out = a * (0.5 + 0.55 * L) + np.random.normal(0, 3.5, a.shape)
    o = Image.fromarray(np.clip(out, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.85))
    mask = Image.new('L', (w, h), 0); ImageDraw.Draw(mask).rounded_rectangle((1, 1, w - 2, h - 2), 3, fill=255); mask = mask.filter(ImageFilter.GaussianBlur(1))
    img.paste(o, (x0, y0), mask)

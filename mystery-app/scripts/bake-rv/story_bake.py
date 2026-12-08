# 이야기 장면 원본 그림에서 '덧붙인 티'가 나는 종이를 실제 종이처럼 다시 합성한다
#  원본은 orig/ 에 보관하고, 항상 orig 에서 다시 만든다 (여러 번 돌려도 같은 결과)
import os, shutil, random, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import baker, props_bake
import tags_bake  # 2026-12-08: 둑길 종이컵·301호 가계부/쪽지 상태 그림
A = '/home/claude/mihaeje-src/mystery-site/web/assets/v2/'
F_SANS = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def load(rel):
    o = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'orig', rel.replace('/', '__'))
    if not os.path.exists(o): shutil.copy(A + rel, o)
    return Image.open(o).convert('RGB')
def save(img, rel):
    img.save(A + rel, quality=88, method=6)
    img.resize((960, round(img.height * 960 / img.width)), Image.LANCZOS).save(A + rel.replace('.webp', '-960.webp'), quality=84, method=6)
def erase(img, box):
    """그림에 그려진 가짜 종이를 지운다 (주변으로 메움)"""
    W, H = img.size; a = np.asarray(img)[:, :, ::-1].copy()
    m = np.zeros(a.shape[:2], np.uint8); x0, y0, x1, y1 = [int(v) for v in (box[0] / 100 * W, box[1] / 100 * H, box[2] / 100 * W, box[3] / 100 * H)]
    m[y0:y1, x0:x1] = 255
    r = cv2.inpaint(a, m, 9, cv2.INPAINT_TELEA)
    return Image.fromarray(r[:, :, ::-1])
def notice(rnd, w=520, h=700, head=(176, 52, 44), title='안 내'):
    """인쇄된 안내문: 색 띠 + 굵은 제목 + 회색 본문 줄"""
    im = Image.new('RGBA', (w, h), (236, 234, 226, 255)); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, w, int(h * 0.16)), fill=head + (255,))
    f = ImageFont.truetype(F_SANS, int(h * 0.085), index=1)
    tw = d.textlength(title, font=f); d.text(((w - tw) / 2, h * 0.035), title, font=f, fill=(250, 246, 238, 255))
    y = h * 0.24
    while y < h * 0.9:
        lw = rnd.uniform(0.55, 0.86) * (w - 80); d.rectangle((40, y, 40 + lw, y + h * 0.014), fill=(128, 128, 132, 255)); y += h * 0.07
    return im.filter(ImageFilter.GaussianBlur(1.2))
def plan(rnd, w=420, h=520):
    """손으로 그린 집 평면도"""
    im = Image.new('RGBA', (w, h), (238, 234, 222, 255)); d = ImageDraw.Draw(im); ink = (40, 44, 70, 255)
    d.rectangle((50, 80, w - 50, h - 90), outline=ink, width=9)
    d.line([(w * 0.5, 80), (w * 0.5, h * 0.55)], fill=ink, width=7); d.line([(50, h * 0.55), (w - 50, h * 0.55)], fill=ink, width=7)
    d.line([(w * 0.62, h * 0.55), (w * 0.62, h - 90)], fill=ink, width=6)
    props_bake.scrawl(d, (50, 18, w - 50, 70), rnd, ink, 1)
    return im.filter(ImageFilter.GaussianBlur(1.3))
def tape(im, n=2, rnd=None):
    """종이 위쪽 모서리에 반투명 테이프"""
    W, H = im.size; t = Image.new('RGBA', (W + 80, H + 80), (0, 0, 0, 0)); t.alpha_composite(im, (40, 40)); d = ImageDraw.Draw(t)
    for cx in ([W / 2 + 40] if n == 1 else [60, W + 20]):
        d.polygon([(cx - 55, 10), (cx + 55, 22), (cx + 50, 90), (cx - 60, 78)], fill=(246, 244, 232, 120))
    return t
def run():
    rnd = random.Random(7)
    # 우체국 구분실: 캐비닛 쪽지 (그림 속 만화 같은 쪽지를 지우고 진짜 메모지로)
    rel = 'letter/sorting.webp'; img = load(rel); W, H = img.size
    img = erase(img, (13.0, 28.0, 20.2, 41.2))
    p = props_bake.paper('note', rnd); p = tape(p, 1)
    baker.bake(img, p, (16.6 / 100 * W, 34.8 / 100 * H), 7.2 / 100 * W, angle=-2, light=(0.4, 0.75), tint=0.12, blur=0.5, shadow=0.42)
    save(img, rel)
    # 빨래방: 6번 건조기 위 쪽지
    rel = 'laundry/hall.webp'; img = load(rel); W, H = img.size
    img = erase(img, (85.6, 1.5, 91.8, 8.6))
    p = Image.new('RGBA', (620, 400), (240, 237, 226, 255)); props_bake.scrawl(ImageDraw.Draw(p), (40, 40, 580, 370), rnd, (38, 42, 70, 255), 4); p = tape(p.filter(ImageFilter.GaussianBlur(1.4)), 2)
    baker.bake(img, p, (88.7 / 100 * W, 5.1 / 100 * H), 6.4 / 100 * W, angle=3, light=(0.35, 0.75), tint=0.18, blur=0.5, shadow=0.35)
    save(img, rel)
    # 아파트 둑길: 가로등 기둥에 묶인 철거 안내판
    rel = 'apartment/bank.webp'; img = load(rel); W, H = img.size
    n = notice(rnd, title='철거 안내'); d = ImageDraw.Draw(n)
    baker.bake(img, n, ((8.55 + 1.9) / 100 * W, (41.5 + 4.1) / 100 * H), 3.6 / 100 * W, angle=-1.5, light=(0.18, 0.55), tint=0.35, blur=0.6, shadow=0.3)
    save(img, rel)
    tags_bake.bank_states(img)  # → bank-cup.webp(김 남) · bank-cup-cold.webp (+ -960)
    # 아파트 현관: 우편함 위 벽 안내문
    rel = 'apartment/entrance.webp'; img = load(rel); W, H = img.size
    n = tape(notice(rnd, w=760, h=380, head=(64, 84, 120), title='관리 안내'), 2)
    baker.bake(img, n, ((9.6 + 5.6) / 100 * W, (14.4 + 2.7) / 100 * H), 11.6 / 100 * W, angle=0.8, light=(0.35, 0.7), tint=0.2, blur=0.55, shadow=0.35)
    save(img, rel)
    # 301호: 벽에 붙은 평면도
    rel = 'apartment/unit.webp'; img = load(rel); W, H = img.size
    p = tape(plan(rnd), 1)
    baker.bake(img, p, ((46 + 1.7) / 100 * W, (40 + 3.5) / 100 * H), 3.6 / 100 * W, angle=1, light=(0.25, 0.7), tint=0.3, blur=0.55, shadow=0.35)
    save(img, rel)
    tags_bake.unit_states(img)  # → unit-book.webp(상자 위 가계부·바닥 쪽지) · unit-book2.webp(+ 랜턴 옆 2009 가계부) (+ -960)
if __name__ == '__main__': run(); print('story baked')

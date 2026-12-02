"""쿼카 출근룩 만드는 법 릴스 — 무음 영상 렌더 (목소리·음악은 Higgsfield sandbox에서 합침)"""
import subprocess, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H, FPS = 1080, 1920, 30
BG = (15, 21, 38); YEL = (255, 216, 77); BLUE = (47, 91, 255); WHITE = (255, 255, 255)
FB = '/tmp/nexus_fonts/Pretendard-Black.ttf'; FM = '/tmp/nexus_fonts/Pretendard-Bold.ttf'
def F(p, s): return ImageFont.truetype(p, s)

# 목소리 줄별 시작·길이 (vidIQ 결과)
LINES = [
 (0.0, 4.284, ['직급별 쿼카 출근룩', '이거 전부 AI로 만들었다'], ['AI']),
 (4.284, 2.038, ['방법은 딱 3단계다'], ['3단계']),
 (6.322, 4.127, ['첫째, 인턴 쿼카 한 장을', 'GPT 이미지로 뽑는다'], ['GPT 이미지']),
 (10.449, 5.956, ['둘째, 그 사진을 참고 이미지로 넣고', '옷만 바꿔서 5장을 더 만든다'], ['참고 이미지', '옷만']),
 (16.405, 5.878, ['셋째, 사진마다 4초짜리 걷는 영상', '한 개에 4크레딧이다'], ['4크레딧']),
 (22.282, 2.429, ['이어 붙이고 음악만 깔면 끝'], ['끝']),
 (24.712, 4.362, ['댓글에 쿼카라고 남기면', '프롬프트 전부 DM으로 보내준다'], ['쿼카', 'DM']),
]
TOTAL = 30.1
SEG_END = [l[0] + l[1] for l in LINES]; SEG_END[-1] = TOTAL
os.makedirs('seg', exist_ok=True)

def header(d):
    d.rectangle([0, 0, W, 300], fill=BG)
    t1 = 'AI로 쿼카 출근룩'; t2 = '만드는 법'
    f = F(FB, 92)
    for i, (t, c) in enumerate([(t1, WHITE), (t2, YEL)]):
        w = d.textlength(t, font=f); d.text(((W - w) / 2, 70 + i * 110), t, font=f, fill=c)

def draw_sub(d, chunk, keys):
    f = F(FB, 66)
    # 강조 단어 노랑
    w = d.textlength(chunk, font=f); x = (W - w) / 2; y = 1610
    pos = 0; segs = []
    while pos < len(chunk):
        hit = None
        for k in keys:
            if chunk.startswith(k, pos): hit = k; break
        if hit: segs.append((hit, YEL)); pos += len(hit)
        else:
            if segs and segs[-1][1] == WHITE: segs[-1] = (segs[-1][0] + chunk[pos], WHITE)
            else: segs.append((chunk[pos], WHITE))
            pos += 1
    for s, c in segs:
        d.text((x, y), s, font=f, fill=c, stroke_width=6, stroke_fill=(0, 0, 0))
        x += d.textlength(s, font=f)

def sub_pngs(idx):
    """줄을 덩어리로 나눠 글자 수 비율로 시간 배분 → [(png, t0, t1)] (구간 내 상대시간)"""
    st, du, chunks, keys = LINES[idx]
    seg_len = SEG_END[idx] - st
    tot = sum(len(c) for c in chunks); out = []; t = 0
    for j, c in enumerate(chunks):
        dd = du * len(c) / tot
        t1 = t + dd if j < len(chunks) - 1 else seg_len
        im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
        draw_sub(d, c.replace('.', ''), keys)
        p = f'seg/sub{idx}_{j}.png'; im.save(p); out.append((p, t, t1)); t = t1
    return out

def base(name, draw_fn=None, transparent_mid=False):
    im = Image.new('RGBA', (W, H), BG + (255,))
    if transparent_mid:
        im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im); header(d)
    if draw_fn: draw_fn(im, d)
    im.save(name); return name

def run(args):
    subprocess.run(['ffmpeg', '-v', 'error', '-y'] + args, check=True)

def finish(idx, inputs, fc, last):
    """inputs: ffmpeg input args list, fc: filter_complex ending in [v0]; adds subtitles"""
    subs = sub_pngs(idx); dur = SEG_END[idx] - LINES[idx][0]
    n = inputs.count('-i'); cur = last
    for k, (p, a, b) in enumerate(subs):
        inputs += ['-loop', '1', '-t', f'{dur:.3f}', '-i', p]
        fc += f';[{cur}][{n + k}:v]overlay=0:0:enable=\'between(t,{a:.3f},{b:.3f})\'[s{k}]'
        cur = f's{k}'
    run(inputs + ['-filter_complex', fc + f';[{cur}]fps={FPS},format=yuv420p[out]', '-map', '[out]', '-t', f'{dur:.3f}',
                  '-an', '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', f'seg/s{idx}.mp4'])

# S0 훅: 직급별 컷 몽타주(풀스크린) + 위 제목
def s0():
    dur = SEG_END[0]; per = dur / 6
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    d.rectangle([0, 0, W, 300], fill=BG + (235,)); header(d)
    ov.save('seg/h0.png')
    inputs = []; fc = ''
    for i in range(6):
        inputs += ['-ss', '0.4', '-t', f'{per:.3f}', '-i', f'c{i+1}.mp4']
        fc += f'[{i}:v]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},fps={FPS},setsar=1[c{i}];'
    fc += ''.join(f'[c{i}]' for i in range(6)) + 'concat=n=6:v=1:a=0[m]'
    inputs += ['-loop', '1', '-t', f'{dur:.3f}', '-i', 'seg/h0.png']
    fc += ';[m][6:v]overlay=0:0[v0]'
    finish(0, inputs, fc, 'v0')

# S1: 3단계 목차
def s1():
    def dr(im, d):
        f = F(FB, 84); fs = F(FM, 46)
        items = [('1', '이미지 1장 뽑기'), ('2', '옷만 바꿔 5장 더'), ('3', '4초 걷는 영상')]
        for i, (n, t) in enumerate(items):
            y = 520 + i * 300
            d.rounded_rectangle([110, y, 970, y + 220], radius=36, fill=(28, 38, 70))
            d.ellipse([150, y + 50, 270, y + 170], fill=BLUE)
            w = d.textlength(n, font=f); d.text((210 - w / 2, y + 52), n, font=f, fill=WHITE)
            d.text((310, y + 66), t, font=F(FB, 70), fill=WHITE)
    base('seg/b1.png', dr)
    dur = SEG_END[1] - LINES[1][0]
    finish(1, ['-loop', '1', '-t', f'{dur:.3f}', '-i', 'seg/b1.png'], '[0:v]format=rgba[v0]', 'v0')

def paste_img(im, path, box, radius=28):
    x, y, w, h = box
    src = Image.open(path).convert('RGB').resize((w, h), Image.LANCZOS)
    mask = Image.new('L', (w, h), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, w, h], radius=radius, fill=255)
    im.paste(src, (x, y), mask)

# S2: 인턴 이미지 + 프롬프트 카드
def s2():
    def dr(im, d):
        paste_img(im, 'r1.png', (300, 330, 480, 853))
        d.rounded_rectangle([300, 345, 560, 405], radius=14, fill=BLUE)
        d.text((318, 352), 'GPT Image 2.6', font=F(FB, 38), fill=WHITE)
        d.rounded_rectangle([80, 1215, 1000, 1540], radius=24, fill=(8, 12, 24))
        d.text((110, 1235), '프롬프트', font=F(FB, 36), fill=YEL)
        mono = F(FM, 34)
        txt = ['Photorealistic full-body shot of a cute', 'anthropomorphic quokka walking on a', 'fashion-week catwalk… oversized black', 'long padded parka, four iced americanos…']
        for i, t in enumerate(txt): d.text((110, 1290 + i * 58), t, font=mono, fill=(220, 228, 255))
    base('seg/b2.png', dr)
    dur = SEG_END[2] - LINES[2][0]
    finish(2, ['-loop', '1', '-t', f'{dur:.3f}', '-i', 'seg/b2.png'], '[0:v]format=rgba[v0]', 'v0')

# S3: 참고 이미지 → 6장 격자 (한 장씩 등장)
def s3():
    dur = SEG_END[3] - LINES[3][0]
    gw, gh = 300, 533; xs = [75, 390, 705]; ys = [400, 960]
    frames = []
    for k in range(7):
        def dr(im, d, k=k):
            d.rounded_rectangle([200, 318, 880, 378], radius=14, fill=BLUE)
            t = '참고 이미지 넣고 옷만 바꾸기'; f = F(FB, 40); w = d.textlength(t, font=f)
            d.text((540 - w / 2, 326), t, font=f, fill=WHITE)
            order = [1, 2, 3, 4, 5, 6]
            for i in range(min(k, 6)):
                r = order[i]; x = xs[i % 3]; y = ys[i // 3]
                paste_img(im, f'r{r}.png', (x, y, gw, gh), 20)
                if i == 0:
                    d.rounded_rectangle([x, y, x + gw, y + gh], radius=20, outline=YEL, width=8)
        p = f'seg/b3_{k}.png'; base(p, dr); frames.append(p)
    # 시간표: 0.3초에 1장(참고), 이후 0.85초마다 1장
    times = [0, 0.3] + [0.3 + 0.85 * i for i in range(1, 6)]
    inputs = []; fc = ''
    for k, p in enumerate(frames[1:], 1):
        inputs += ['-loop', '1', '-t', f'{dur:.3f}', '-i', p]
    # 첫 장(빈 격자)을 바탕으로 깔고 차례로 덮기
    inputs = ['-loop', '1', '-t', f'{dur:.3f}', '-i', frames[0]] + inputs
    cur = '0:v'
    for k in range(1, 7):
        fc += f'[{cur}][{k}:v]overlay=0:0:enable=\'gte(t,{times[k]:.2f})\'[g{k}];'
        cur = f'g{k}'
    fc = fc.rstrip(';')
    finish(3, inputs, fc, cur)

# S4: 6개 클립 동시 재생 격자
def s4():
    dur = SEG_END[4] - LINES[4][0]
    def dr(im, d):
        d.rounded_rectangle([170, 318, 910, 378], radius=14, fill=BLUE)
        t = 'Grok Video 1.5 Lite · 4초'; f = F(FB, 40); w = d.textlength(t, font=f)
        d.text((540 - w / 2, 326), t, font=f, fill=WHITE)
        d.rounded_rectangle([330, 1500, 750, 1570], radius=18, fill=YEL)
        t = '1개 = 4크레딧'; f = F(FB, 44); w = d.textlength(t, font=f)
        d.text((540 - w / 2, 1508), t, font=f, fill=BG)
    base('seg/b4.png', dr)
    gw, gh = 300, 533; xs = [75, 390, 705]; ys = [400, 950]
    inputs = ['-loop', '1', '-t', f'{dur:.3f}', '-i', 'seg/b4.png']; fc = ''
    for i in range(6):
        inputs += ['-stream_loop', '-1', '-t', f'{dur:.3f}', '-i', f'c{i+1}.mp4']
        fc += f'[{i+1}:v]scale={gw}:{gh}:force_original_aspect_ratio=increase,crop={gw}:{gh},fps={FPS},setsar=1[k{i}];'
    cur = '0:v'
    for i in range(6):
        fc += f'[{cur}][k{i}]overlay={xs[i%3]}:{ys[i//3]}:shortest=0[q{i}];'; cur = f'q{i}'
    finish(4, inputs, fc.rstrip(';'), cur)

# S5: 완성본 마지막 컷 (상무님 줌)
def s5():
    dur = SEG_END[5] - LINES[5][0]
    def dr(im, d):
        d.rounded_rectangle([390, 318, 690, 378], radius=14, fill=YEL)
        t = '완성'; f = F(FB, 42); w = d.textlength(t, font=f); d.text((540 - w / 2, 324), t, font=f, fill=BG)
    base('seg/b5.png', dr)
    inputs = ['-loop', '1', '-t', f'{dur:.3f}', '-i', 'seg/b5.png', '-ss', '1.2', '-t', f'{dur:.3f}', '-i', 'final6.mp4']
    fc = '[1:v]scale=640:1138,fps=30,setsar=1[f];[0:v][f]overlay=220:400[v0]'
    finish(5, inputs, fc, 'v0')

# S6: 댓글 CTA (가이드 페이지 미리보기 + 댓글창 '쿼카' 입력)
def s6():
    dur = SEG_END[6] - LINES[6][0]
    def mk(typed, sent, name):
        def dr(im, d):
            paste_img(im, 'guide.png', (250, 340, 580, 1031) if False else (290, 330, 500, 1083), 26)
            d.rounded_rectangle([290, 330, 790, 1413], radius=26, outline=(60, 75, 120), width=4)
            # 댓글창
            d.rounded_rectangle([90, 1440, 990, 1560], radius=60, fill=(255, 255, 255))
            f = F(FM, 46)
            if typed: d.text((150, 1470), typed, font=F(FB, 48), fill=(20, 20, 20))
            else: d.text((150, 1472), '댓글 달기...', font=f, fill=(150, 150, 160))
            d.ellipse([880, 1455, 970, 1545], fill=BLUE if sent else (200, 205, 215))
            d.polygon([(905, 1475), (950, 1500), (905, 1525), (915, 1500)], fill=WHITE)
        base(name, dr)
    mk('', False, 'seg/b6_0.png'); mk('쿼', False, 'seg/b6_1.png'); mk('쿼카', False, 'seg/b6_2.png'); mk('쿼카', True, 'seg/b6_3.png')
    times = [0, 0.9, 1.25, 1.9]
    inputs = [];
    for k in range(4): inputs += ['-loop', '1', '-t', f'{dur:.3f}', '-i', f'seg/b6_{k}.png']
    fc = ''; cur = '0:v'
    for k in range(1, 4):
        fc += f'[{cur}][{k}:v]overlay=0:0:enable=\'gte(t,{times[k]})\'[t{k}];'; cur = f't{k}'
    finish(6, inputs, fc.rstrip(';'), cur)

for fn in (s0, s1, s2, s3, s4, s5, s6): fn(); print('ok', fn.__name__)
with open('seg/list.txt', 'w') as f:
    for i in range(7): f.write(f'file s{i}.mp4\n')
run(['-f', 'concat', '-safe', '0', '-i', 'seg/list.txt', '-c', 'copy', 'silent.mp4'])
print(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', 'silent.mp4'], capture_output=True, text=True).stdout)

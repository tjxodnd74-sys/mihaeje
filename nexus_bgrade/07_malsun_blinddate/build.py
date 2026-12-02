"""말순 할매 랜덤 소개팅 — 랜덤 필터 오버레이를 프레임 PNG로 만들어 영상에 합성
사용: python3 build.py raw.mp4 out.mp4 lock1 lock2 lock3 lock4 sub1s sub1e ... (초)"""
import sys, os, json, random, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H, FPS = 1080, 1920, 30
FB = '/tmp/nexus_fonts/Pretendard-Black.ttf'; FM = '/tmp/nexus_fonts/Pretendard-Bold.ttf'
cfg = json.load(open(sys.argv[1]))
DUR = cfg['dur']
ROWS = [
  ('상대 나이', ['31살', '45살', '67살', '19살', '52살', '38살', '74살'], '23살'),
  ('직업', ['의사', '변호사', '회계사', '공무원', '셰프', '파일럿', '교수'], '유튜버'),
  ('키', ['175cm', '168cm', '182cm', '190cm', '171cm', '185cm'], '2m 30cm'),
  ('특기', ['요리', '운동', '노래', '춤', '낚시', '골프'], '산타'),
]
LOCK = cfg['lock']            # 각 줄이 멈추는 시각
START = cfg['start']          # 각 줄이 돌기 시작하는 시각
SUBS = cfg['subs']            # [(text, t0, t1)]
f_title = ImageFont.truetype(FB, 64); f_lab = ImageFont.truetype(FM, 50); f_val = ImageFont.truetype(FB, 60)
f_sub = ImageFont.truetype(FB, 70)
random.seed(7)
os.makedirs('ov', exist_ok=True)

PX, PY, PW, RH = 150, 1040, 780, 104

def frame(t):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    # 제목
    tt = 'POV: 말순 할매 랜덤 소개팅'
    tw = d.textlength(tt, font=f_title)
    d.rounded_rectangle([(W - tw) / 2 - 30, 150, (W + tw) / 2 + 30, 250], radius=24, fill=(0, 0, 0, 150))
    d.text(((W - tw) / 2, 163), tt, font=f_title, fill=(255, 255, 255))
    # 패널
    d.rounded_rectangle([PX - 20, PY - 20, PX + PW + 20, PY + RH * 4 + 4], radius=30, fill=(255, 255, 255, 215))
    for i, (lab, pool, final) in enumerate(ROWS):
        y = PY + i * RH
        active = START[i] <= t < LOCK[i]
        locked = t >= LOCK[i]
        if active:
            d.rounded_rectangle([PX - 6, y + 4, PX + PW + 6, y + RH - 6], radius=20, fill=(255, 216, 77, 255))
        elif locked and t < LOCK[i] + 0.35:
            d.rounded_rectangle([PX - 6, y + 4, PX + PW + 6, y + RH - 6], radius=20, fill=(255, 120, 120, 255))
        d.text((PX + 24, y + 24), lab, font=f_lab, fill=(70, 70, 80))
        if locked: val = final; col = (220, 30, 30)
        elif active: val = pool[int(t * 14) % len(pool)]; col = (20, 20, 30)
        else: val = '???'; col = (150, 150, 160)
        vw = d.textlength(val, font=f_val)
        d.text((PX + PW - 24 - vw, y + 18), val, font=f_val, fill=col)
    # 스캔 줄
    for i in range(4):
        if START[i] <= t < LOCK[i]:
            y = PY + i * RH + RH - 4
            d.rectangle([0, y - 3, W, y + 3], fill=(255, 255, 255, 230))
    # 할매 대사 자막
    for txt, a, b in SUBS:
        if a <= t < b:
            sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ds = ImageDraw.Draw(sh)
            w = ds.textlength(txt, font=f_sub); x = (W - w) / 2; y = 1560
            ds.text((x + 4, y + 5), txt, font=f_sub, fill=(0, 0, 0, 230))
            sh = sh.filter(ImageFilter.GaussianBlur(6)); im.alpha_composite(sh); d = ImageDraw.Draw(im)
            d.text((x, y), txt, font=f_sub, fill=(255, 255, 255), stroke_width=4, stroke_fill=(0, 0, 0))
    return im

n = int(DUR * FPS)
prev = None
for k in range(n):
    frame(k / FPS).save(f'ov/{k:05d}.png')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', cfg['raw'], '-framerate', str(FPS), '-i', 'ov/%05d.png',
  '-filter_complex', f'[0:v]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},fps={FPS},setsar=1[b];[b][1:v]overlay=0:0:shortest=1[v]',
  '-map', '[v]', '-map', '0:a?', '-t', f'{DUR:.3f}', '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', cfg['out']], check=True)
print('done')

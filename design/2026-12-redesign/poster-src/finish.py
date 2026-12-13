# 3단계: webp 1080·720·360 저장 + 5x2 포스터 시트
import json, os
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'img', 'p3')
os.makedirs(OUT, exist_ok=True)
lst = json.load(open(os.path.join(HERE, 'build.json')))
ims = []
for p in lst:
    im = Image.open(os.path.join(HERE, 'out-' + p['id'] + '.png')).convert('RGB')
    im.save(os.path.join(OUT, p['id'] + '-1080.webp'), quality=88, method=6)
    for w in (720, 360):
        im.resize((w, w * 3 // 2), Image.LANCZOS).save(os.path.join(OUT, f"{p['id']}-{w}.webp"), quality=90, method=6)
    ims.append(im)
pw, ph, g = 360, 540, 24
sheet = Image.new('RGB', (5 * pw + 6 * g, 2 * ph + 3 * g), (26, 25, 23))
for i, im in enumerate(ims):
    sheet.paste(im.resize((pw, ph), Image.LANCZOS), (g + (i % 5) * (pw + g), g + (i // 5) * (ph + g)))
sheet.save(os.path.join(HERE, '..', 'posters-sheet.png'))
print('ok', sheet.size)

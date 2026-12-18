# ตัดขอบ + จัดวางภาพจาก render.cjs ให้ทุกภาพวางบนพื้นระดับเดียวกัน แล้วบันทึกเป็น webp/avif ขนาด 480 และ 800
# ใช้: python3 scripts/product-shots/export.py  (อ่านจาก /tmp/product-shots หรือ $OUT)
import os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.environ.get('OUT', '/tmp/product-shots')
DST = os.path.join(ROOT, 'public', 'images', 'product')
os.makedirs(DST, exist_ok=True)
names = {'box1': 'box-1', 'box2': 'box-2', 'box3': 'box-3', 'blister': 'blister', 'softgel': 'softgel', 'pouch': 'pouch'}
import sys
for src, dst in names.items():
    if len(sys.argv) > 1 and src not in sys.argv[1:]: continue
    im = Image.open(os.path.join(SRC, f'raw-{src}.png')).convert('RGBA')
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox())
    S = 1200
    k = min(S * .94 / im.width, S * .86 / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    c = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    c.paste(im, ((S - im.width) // 2, round(S * .93) - im.height), im)  # พื้นอยู่ที่ 93% ของความสูงทุกภาพ
    for w in (800, 480):
        r = c.resize((w, w), Image.LANCZOS)
        r.save(os.path.join(DST, f'{dst}-{w}.webp'), quality=82, method=6)
        r.save(os.path.join(DST, f'{dst}-{w}.avif'), quality=60)
    print(dst)

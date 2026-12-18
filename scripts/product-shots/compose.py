# ภาพหลักหน้าสินค้า (แกลเลอรี): วางภาพเรนเดอร์ (export.py) บนองค์ประกอบส่วนผสมจริงของสินค้า
# (ดอกคาโนลา มะกอก รวงข้าว น้ำมัน จาก public/images/design/oils) + เม็ดซอฟต์เจลด้านหน้า พื้นหลังโปร่งใส
# ใช้: python3 scripts/product-shots/compose.py → public/images/product/{box-1,box-2,box-3,pouch,blister,softgel}-hero-{480,800,1000}.{webp,avif}
import os
from PIL import Image, ImageFilter
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
IMG = os.path.join(ROOT, 'public', 'images')
DST = os.path.join(IMG, 'product')
def L(p): return Image.open(os.path.join(IMG, p)).convert('RGBA')
def fit(im, w): return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
def rot(im, r): return im.rotate(r, expand=True, resample=Image.BICUBIC)
def shadow(im, blur=9, op=.3, dy=10):
    s = Image.new('RGBA', im.size, (70, 40, 10, 0)); s.putalpha(im.getchannel('A').point(lambda v: int(v * op)))
    pad = Image.new('RGBA', (im.width + 80, im.height + 80), (0, 0, 0, 0)); pad.alpha_composite(s, (40, 40 + dy))
    return pad.filter(ImageFilter.GaussianBlur(blur))
CAN = L('design/oils/canola-oil@3x.webp'); OLI = L('design/oils/olive-oil@3x.webp'); RIC = L('design/oils/rice-bran-oil@3x.webp'); GEL = L('design/unbox/gel@3x.webp')
def compose(name, scale=1.0, back=True, gels=True, lift=0, gel_at=((640, 830, -14, 150), (780, 800, 20, 120)), splash=False):
    c = Image.new('RGBA', (1000, 1000), (0, 0, 0, 0))
    put = lambda im, x, y: c.alpha_composite(im, (int(x), int(y)))
    if splash:  # น้ำมันกระจายด้านหลังเม็ด
        sp = fit(L('design/unbox/oil-splash@3x.webp'), 760); put(sp, 120, 90)
    p = fit(L(f'product/{name}-800.webp'), round(800 * scale))
    a = p.getchannel('A').point(lambda v: 255 if v > 200 else 0).getbbox()  # ตัวสินค้า (ไม่รวมเงา)
    py = 930 - a[3]; px = 500 - (a[0] + a[2]) / 2
    if back:
        dy = py + a[1] - 420 - lift  # องค์ประกอบด้านหลังอยู่เหนือขอบบนสินค้าเสมอ
        put(rot(fit(CAN, 390), 8), 40, 90 + dy); put(rot(fit(OLI, 390), -6), 560, 70 + dy); put(rot(fit(RIC, 330), -20), 330, 10 + dy)
    put(p, px, py)
    if gels:
        for x, y, r, w in gel_at:
            g = rot(fit(GEL, w), r); put(shadow(g), x - 40, y - 40); put(g, x, y)
    return c
# ชุดหลายกล่อง (4/8/15/24) จาก render.cjs '["box4","box8","box15","box24"]' (ไฟล์ /tmp/product-shots/raw-boxN.png)
# วางให้เต็มกรอบ นับจำนวนกล่องได้ชัด ไม่ใส่ส่วนผสมด้านหลัง มีเม็ดซอฟต์เจลด้านหน้า 2 เม็ด
RAW = os.environ.get('OUT', '/tmp/product-shots')
def pack(n):
    im = Image.open(os.path.join(RAW, f'raw-box{n}.png')).convert('RGBA')
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox())
    # สูงไม่เกิน 56% ภาพครอปบนมือถือยังเห็นครบทุกกล่อง
    k = min(940 / im.width, 560 / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    c = Image.new('RGBA', (1000, 1000), (0, 0, 0, 0)); c.alpha_composite(im, ((1000 - im.width) // 2 + 10, 900 - im.height))
    for x, y, r, w in ((690, 850, -14, 130), (810, 830, 20, 105)):
        g = rot(fit(GEL, w), r); c.alpha_composite(shadow(g), (x - 40, y - 40)); c.alpha_composite(g, (x, y))
    return c
shots = {
    'box-1': compose('box-1'),
    'box-2': compose('box-2', 1.06, lift=40),
    'box-3': compose('box-3', 1.1, lift=40),
    'pouch': compose('pouch', .98, lift=-250, gel_at=((660, 840, -14, 140),)),
    'blister': compose('blister', 1.0, back=False, gels=False),
    'softgel': compose('softgel', .78, back=False, gels=False, splash=True),
}
for n in (4, 8, 15, 24):
    if os.path.exists(os.path.join(RAW, f'raw-box{n}.png')): shots[f'pack-{n}'] = pack(n)
import sys
for n, c in shots.items():
    if len(sys.argv) > 1 and n not in sys.argv[1:]: continue
    for w in (1000, 800, 480):
        r = c if w == 1000 else c.resize((w, w), Image.LANCZOS)
        r.save(os.path.join(DST, f'{n}-hero-{w}.webp'), quality=84, method=6)
        r.save(os.path.join(DST, f'{n}-hero-{w}.avif'), quality=62)
    print(n)

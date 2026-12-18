# สร้างโมเดล 3D กล่อง และ ซอง (หน้าสินค้า: ปุ่ม กล่อง / ซอง) จากไฟล์พิมพ์จริงของกล่อง ไม่ใช้รูปถ่าย
# ใช้: python3 scripts/build_box_sachet.py && npm run model -- /tmp/betaoil-raw/box.glb box && npm run model -- /tmp/betaoil-raw/pouch.glb pouch
# ต้นฉบับ (อยู่ในเว็บแล้ว):
#   public/images/design/box3d/{front,back}-1654.webp, left/right/top/bottom.webp   ลายพิมพ์กล่องทุกด้าน (ทีมดีไซน์)
#   public/images/design/unbox/box-back-zoom.webp   หลังกล่องล็อต BT0094 (ใช้เลขล็อต/วันที่ แปะทับหลังกล่อง ให้ตรงกับรูปที่ใช้ทั้งเว็บ)
# กล่อง: 6 ด้านใช้ลายจริงทั้งหมด (เดิมด้านหลังใช้ลายด้านหน้าซ้ำ สันข้างเป็นรูปถ่ายเบลอ บน/ล่างเป็นสีเหลืองเปล่า)
#   ด้านหน้ามีผิวนูน/เงาเฉพาะจุด (front-n / front-r) เหมือนฉากแกะกล่องหน้าแรก
# ซอง: ลายหน้าซองประกอบจากชิ้นลายพิมพ์จริงของกล่อง (ใบมะกอก ดอกคาโนลา รวงข้าว หยดน้ำมัน ตัวอักษร BETA OIL ฯลฯ) จัดวางตามรูปถ่ายซองจริง
#   = คมเท่าไฟล์พิมพ์ (เดิมใช้รูปถ่ายซองที่มีแสงสะท้อนติดมา และด้านหลังเป็นภาพหน้าซองกลับด้านแล้วเบลอ)
#   ทรงซองหมอนพองนิดๆ ขอบซีลบน/ล่างเป็นรอยหยักฟันเลื่อย มีลายรีดร้อนเป็นเส้น ผิวฟิล์มเคลือบเงา
#   ด้านหลังซอง: ข้อมูลฉลากจากหลังกล่อง (ยังไม่มีรูปหลังซองจริง ถ้าได้รูปมา เปลี่ยนที่ฟังก์ชัน sachet_back)
import math, os, sys
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'scripts'))
D3 = os.path.join(ROOT, 'public', 'images', 'design', 'box3d')
# ใช้ตัวเขียนไฟล์ .glb ตัวเดียวกับ build_models.py (ไม่รันส่วนสร้างโมเดลของไฟล์นั้น)
_argv = sys.argv; sys.argv = ['x', '', '', '__none__']
_src = open(os.path.join(ROOT, 'scripts', 'build_models.py'), encoding='utf-8').read().rsplit('# ใส่ชื่อท้ายคำสั่ง', 1)[0]
exec(compile(_src, 'build_models.py', 'exec'))
sys.argv = _argv
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/betaoil-raw'
os.makedirs(OUT, exist_ok=True)

def load(name): return Image.open(os.path.join(D3, name)).convert('RGB')

# ---------- หลังกล่อง: ใช้เลขล็อต BT0094 ให้ตรงกับรูปหลังกล่องที่ใช้ในเว็บ ----------
def box_back():
    b = np.asarray(load('back-1654.webp')).astype(np.float32)
    z = Image.open(os.path.join(ROOT, 'public', 'images', 'design', 'unbox', 'box-back-zoom.webp')).convert('RGB')
    # ล้างตัวพิมพ์อิงก์เจ็ตเดิม (BT0133 …) ด้วยสีพื้นกรอบขาว
    x0, y0, x1, y1 = 1405, 1022, 1590, 1122
    white = np.median(b[1130:1140, 1400:1580].reshape(-1, 3), 0)
    b[y0:y1, x0:x1] = white
    # ตัวพิมพ์ BT0094 จากรูปซูม (สเกล 1654/1100) วางแบบ multiply ให้เนียนกับพื้นขาว
    s = 1654 / 1100
    st = z.crop((952, 683, 1056, 742))
    st = np.asarray(st.resize((round(st.width * s), round(st.height * s)), Image.LANCZOS)).astype(np.float32)
    zw = np.median(np.asarray(z.crop((960, 745, 1040, 752))).reshape(-1, 3).astype(np.float32), 0)
    k = np.clip(st / zw, 0, 1)
    h, w, _ = k.shape
    ox, oy = 1418, 1028
    b[oy:oy + h, ox:ox + w] = b[oy:oy + h, ox:ox + w] * k
    return Image.fromarray(np.clip(b, 0, 255).astype(np.uint8))

# ---------- พื้นครีมไล่สีของกล่อง (ฟิตพหุนามจากหน้ากล่อง) ใช้ดึงชิ้นลายออกมาวางบนซอง ----------
FRONT = np.asarray(load('front-1654.webp')).astype(np.float32)
FH, FW = 990, FRONT.shape[1]
def _basis(X, Y): return np.stack([np.ones_like(X), X, Y, X * X, X * Y, Y * Y, X ** 3, X * X * Y, X * Y * Y, Y ** 3], -1)
def _fit():
    c = FRONT[:FH]
    sat = c.max(-1) - c.min(-1)
    med = np.median(c[sat < 60].reshape(-1, 3), 0)
    m = np.sqrt(((c - med) ** 2).sum(-1)) < 35
    lum = Image.fromarray(c.mean(-1).astype(np.uint8))
    edge = np.asarray(lum.filter(ImageFilter.FIND_EDGES)).astype(np.float32)
    m &= np.asarray(Image.fromarray((edge > 3).astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(9))) == 0
    ys, xs = np.nonzero(m)
    sel = np.random.default_rng(0).choice(len(xs), min(200000, len(xs)), replace=False)
    return np.linalg.lstsq(_basis(xs[sel] / FW, ys[sel] / FH), c[ys[sel], xs[sel]], rcond=None)[0]
COEF = _fit()
def bg_at(xs, ys): return _basis(xs / FW, ys / FH) @ COEF

def piece(box, soft=(6, 26)):
    """ตัดชิ้นลายจากหน้ากล่อง คืน (สี, alpha) โดย alpha = ส่วนที่ต่างจากพื้นครีม"""
    x0, y0, x1, y1 = box
    im = FRONT[y0:y1, x0:x1]
    ys, xs = np.mgrid[y0:y1, x0:x1].astype(np.float32)
    bg = bg_at(xs, ys)
    d = np.sqrt(((im - bg) ** 2).sum(-1))
    a = np.clip((d - soft[0]) / (soft[1] - soft[0]), 0, 1)
    a = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))).astype(np.float32) / 255
    # ขอบชิ้นค่อยๆ จางลง กันรอยต่อ
    f = 18
    ramp = lambda n: np.minimum(np.minimum(np.arange(n), np.arange(n)[::-1]) / f, 1)
    a *= ramp(y1 - y0)[:, None] * ramp(x1 - x0)[None, :]
    # ถอดสีพื้นออก (un-premultiply) ให้ขอบไม่เป็นวงสีครีมเดิม
    col = np.where(a[..., None] > 0.02, (im - bg * (1 - a[..., None])) / np.maximum(a[..., None], 0.02), im)
    return np.clip(col, 0, 255), a

def paste(canvas, col, a, x, y, scale=1.0):
    if scale != 1.0:
        h, w = a.shape; nw, nh = round(w * scale), round(h * scale)
        col = np.asarray(Image.fromarray(col.astype(np.uint8)).resize((nw, nh), Image.LANCZOS)).astype(np.float32)
        a = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize((nw, nh), Image.LANCZOS)).astype(np.float32) / 255
    h, w = a.shape
    H, W, _ = canvas.shape
    cx0, cy0 = max(0, x), max(0, y); cx1, cy1 = min(W, x + w), min(H, y + h)
    sa = a[cy0 - y:cy1 - y, cx0 - x:cx1 - x, None]; sc = col[cy0 - y:cy1 - y, cx0 - x:cx1 - x]
    canvas[cy0:cy1, cx0:cx1] = canvas[cy0:cy1, cx0:cx1] * (1 - sa) + sc * sa

def paste_rect(canvas, img, x, y, scale=1.0, feather=0):
    im = img.resize((round(img.width * scale), round(img.height * scale)), Image.LANCZOS) if scale != 1 else img
    col = np.asarray(im.convert('RGB')).astype(np.float32)
    a = np.ones(col.shape[:2], np.float32)
    if feather:
        r = lambda n: np.minimum(np.minimum(np.arange(n), np.arange(n)[::-1]) / feather, 1)
        a *= r(a.shape[0])[:, None] * r(a.shape[1])[None, :]
    paste(canvas, col, a, x, y)

# ---------- ลายซอง ----------
SW, SH = 1200, 1900           # พิกเซลลายซอง (ซองกว้าง 0.632 ของความสูง ตามรูปถ่ายซองจริง)
TOP, BOT = 210, 1560          # แถบเหลืองบน 0..TOP · พื้นครีม · แถบเหลืองล่าง BOT..SH
SEAL = 86                     # ขอบซีลรีดร้อนบน/ล่าง (px ในลาย)
YELLOW = np.median(FRONT[1040:1060, 1300:1600].reshape(-1, 3), 0)

def sachet_base():
    ys, xs = np.mgrid[0:SH, 0:SW].astype(np.float32)
    # พื้นครีม: ใช้สีไล่ของกล่อง ยืดตามสัดส่วนซอง (ด้านขวาบนสว่างรอบหยดน้ำมัน ซ้ายล่างเข้มขึ้นนิด)
    bx = np.clip(xs * (FW - 1) / (SW - 1), 0, FW - 1)
    by = np.clip((ys - TOP) * (FH - 1) / (BOT - TOP), 0, FH - 1)
    c = bg_at(bx, by)
    band = (ys < TOP) | (ys >= BOT)
    c[band] = YELLOW
    # เงาบางๆ ใต้แถบเหลืองบน/เหนือแถบล่าง เหมือนงานพิมพ์จริง
    return c

def sachet_front():
    c = sachet_base()
    # ช่อพฤกษา + หยดน้ำมัน (ครึ่งขวาของหน้ากล่อง)
    col, a = piece((690, 0, 1654, 985), soft=(5, 22))
    a[575:, :1025 - 690] = 0           # ตัด RICE BRAN OIL… และตัว L ของ OIL ที่ติดมาในกรอบ (วางแยกเองด้านล่าง)
    paste(c, col, a, 236, TOP - 10)
    # DIETARY SUPPLEMENT PRODUCT / ผลิตภัณฑ์เสริมอาหาร
    col, a = piece((50, 25, 580, 140)); paste(c, col, a, 46, 725, 0.98)
    # HOPEFUL
    col, a = piece((50, 245, 310, 325)); paste(c, col, a, 46, 850)
    # BETA
    col, a = piece((45, 385, 610, 560)); paste(c, col, a, 40, 940, 0.96)
    # OIL + RICE BRAN OIL …
    col, a = piece((45, 580, 990, 920)); paste(c, col, a, 40, 1150, 1.0)
    # ฮาลาล + เลข อย. (จากหลังกล่อง)
    back = Image.open(os.path.join(D3, 'back-1654.webp')).convert('RGB')
    paste_rect(c, back.crop((515, 1050, 702, 1172)), 1010, 1210, 0.78, feather=4)
    paste_rect(c, back.crop((62, 1086, 470, 1150)), 760, 1478, 0.82, feather=4)
    # แถบล่าง: 10 CAPSULES x 800 mg | TISTR (ชิ้นจากหน้ากล่อง) + ตัวอักษร BETAOIL จากสันกล่อง
    band = Image.fromarray(FRONT[1010:1181, 20:760].astype(np.uint8))
    paste_rect(c, band, 40, BOT + 58, 0.92, feather=10)
    side = Image.open(os.path.join(D3, 'right.webp')).convert('RGB').rotate(90, expand=True)   # ตัวอักษรแนวนอน
    sw = np.asarray(side).astype(np.float32)
    d = np.sqrt(((sw - YELLOW) ** 2).sum(-1)); cols = np.nonzero((d > 40).any(0))[0]; rows = np.nonzero((d > 40).any(1))[0]
    logo = side.crop((cols.min() - 8, rows.min() - 8, cols.max() + 8, rows.max() + 8))
    s = 70 / logo.height
    paste_rect(c, logo, SW - 70 - round(logo.width * s), BOT + 128, s, feather=3)
    return Image.fromarray(np.clip(c, 0, 255).astype(np.uint8))

def sachet_back(back_img):
    c = sachet_base()
    # ฉลากข้อมูลจากหลังกล่อง (ส่วนประกอบ วิธีรับประทาน ผู้ผลิต คำเตือน ล็อต) ย่อให้พอดีความกว้างซอง
    s = (SW - 80) / back_img.width
    h = round(back_img.height * s)
    paste_rect(c, back_img, 40, TOP + (BOT - TOP - h) // 2, s, feather=8)
    return Image.fromarray(np.clip(c, 0, 255).astype(np.uint8))

def seal_details(img):
    """ขอบซีลบน/ล่าง: ฟิล์มรีดร้อนสีจางลงนิด (ไม่ใส่ตัวลาย)"""
    a = np.asarray(img).astype(np.float32)
    for y0, y1 in ((0, SEAL), (SH - SEAL, SH)):
        a[y0:y1] = a[y0:y1] * 0.9 + 255 * 0.1
    return Image.fromarray(a.astype(np.uint8))

def sachet_normal(w=512):
    """normal map: เส้นรีดร้อนแนวตั้งบนขอบซีล + รอยยับฟิล์มจางๆ ทั้งซอง"""
    h = round(w * SH / SW)
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    seal = SEAL * h / SH
    H = np.zeros((h, w), np.float32)
    inseal = (ys < seal) | (ys > h - seal)
    H += inseal * (0.5 + 0.5 * np.cos(xs * 2 * np.pi / 4.0)) * 1.4
    # เส้นขอบใน (รอยกดตัดซีล)
    for yy in (seal, h - seal):
        H += np.exp(-((ys - yy) / 1.2) ** 2) * -1.2
    rng = np.random.default_rng(3)
    n = Image.fromarray((rng.random((h // 8, w // 8)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC).filter(ImageFilter.GaussianBlur(3))
    H += (np.asarray(n).astype(np.float32) / 255 - 0.5) * 2.5
    gy, gx = np.gradient(H)
    nx, ny, nz = -gx, gy, np.ones_like(H)
    ln = np.sqrt(nx * nx + ny * ny + nz * nz)
    return Image.fromarray(((np.stack([nx / ln, ny / ln, nz / ln], -1) * 0.5 + 0.5) * 255).round().astype(np.uint8))

def add_normal(g, m, tex, scale=1.0):
    g.g['materials'][m]['normalTexture'] = {'index': tex, 'scale': scale}

# ---------- 1. กล่อง ----------
def box(back_img):
    g = GLB()
    W, Hh, Dd = 1.0, 1181 / 1654, 190 / 1654
    x, y, z = W / 2, Hh / 2, Dd / 2
    front = load('front-1654.webp').resize((1280, 914), Image.LANCZOS)
    tf = g.tex(front, q=90); tb = g.tex(back_img, q=90)
    tl = g.tex(load('left.webp'), q=90); tr = g.tex(load('right.webp'), q=90)
    tt = g.tex(load('top.webp'), q=90); tbt = g.tex(load('bottom.webp'), q=90)
    nrm = g.tex(Image.open(os.path.join(D3, 'front-n.webp')).convert('RGB'), q=92)
    rgh = Image.open(os.path.join(D3, 'front-r.webp')).convert('L')
    rgh = g.tex(Image.merge('RGB', (rgh, rgh, rgh)), q=90)
    mf = g.mat(tex=tf, rough=1.0, clearcoat=0.12)
    g.g['materials'][mf]['pbrMetallicRoughness']['metallicRoughnessTexture'] = {'index': rgh}
    add_normal(g, mf, nrm, 0.6)
    mk = lambda t: g.mat(tex=t, rough=0.6, clearcoat=0.12)
    mb, ml, mr, mt, mbt = mk(tb), mk(tl), mk(tr), mk(tt), mk(tbt)
    # ทิศลายแต่ละด้านเหมือน BoxGeometry ของ three.js (ใช้ไฟล์ชุดเดียวกับฉากแกะกล่องหน้าแรก)
    # quad(p0 ล่างซ้าย, p1 ล่างขวา, p2 บนขวา, p3 บนซ้าย) เมื่อมองจากนอกกล่อง
    faces = [
        (quad((-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z), (0, 0, 1)), mf),          # หน้า
        (quad((x, -y, -z), (-x, -y, -z), (-x, y, -z), (x, y, -z), (0, 0, -1)), mb),     # หลัง
        (quad((x, -y, z), (x, -y, -z), (x, y, -z), (x, y, z), (1, 0, 0)), mr),          # สันขวา
        (quad((-x, -y, -z), (-x, -y, z), (-x, y, z), (-x, y, -z), (-1, 0, 0)), ml),     # สันซ้าย
        (quad((-x, y, z), (x, y, z), (x, y, -z), (-x, y, -z), (0, 1, 0)), mt),          # ฝาบน (ขอบบนของลาย = ด้านหลังกล่อง)
        (quad((-x, -y, -z), (x, -y, -z), (x, -y, z), (-x, -y, z), (0, -1, 0)), mbt),    # ก้นกล่อง (ขอบบนของลาย = ด้านหน้า)
    ]
    g.mesh([(*q[0:3], q[3], m) for q, m in faces], 'box')
    g.save(f'{OUT}/box.glb')

# ---------- 2. ซอง ----------
def pouch(back_img):
    g = GLB()
    fr = seal_details(sachet_front()); bk = seal_details(sachet_back(back_img))
    fr.save(f'{OUT}/sachet-front.png'); bk.save(f'{OUT}/sachet-back.png')
    size = (1024, round(1024 * SH / SW))
    tf = g.tex(fr.resize(size, Image.LANCZOS), q=90); tb = g.tex(bk.resize(size, Image.LANCZOS), q=90)
    tn = g.tex(sachet_normal(), q=92)
    film = dict(rough=0.36, metal=0.05, clearcoat=0.45)
    mf = g.mat(tex=tf, **film); mb = g.mat(tex=tb, **film)
    add_normal(g, mf, tn, 0.5); add_normal(g, mb, tn, 0.5)

    W, H = SW / SH, 1.0
    nx, ny = 48, 72
    seal_v = SEAL / SH; seal_u = 0.022
    T = 0.024                            # ความพองสูงสุดต่อด้าน (ซองใส่แผงยา จึงพองนิดเดียว)
    tooth = 0.010                        # ฟันเลื่อยขอบบน/ล่าง สูง 1% ของซอง
    teeth = 46
    def ss(t): t = min(max(t, 0.0), 1.0); return t * t * (3 - 2 * t)
    def zf(u, v):
        du = min(u, 1 - u) * W; dv = min(v, 1 - v) * H
        a = ss((du - seal_u * W) / 0.16); b = ss((dv - seal_v) / 0.2)
        base = T * math.sin(a * math.pi / 2) * math.sin(b * math.pi / 2)
        # ฟิล์มย่นเป็นคลื่นตรงช่วงที่ซองพองแล้วถูกบีบเข้าซีล (เห็นได้ในซองจริง)
        wv = math.sin(b * math.pi) ** 2
        wu = math.sin(a * math.pi) ** 2
        wr = 0.0045 * wv * math.sin(u * 2 * math.pi * 7.5 + (0.7 if v > 0.5 else 2.1)) * (0.6 + 0.4 * math.sin(u * 23.0))
        wr += 0.0025 * wu * math.sin(v * 2 * math.pi * 5.0 + (0.4 if u > 0.5 else 1.9))
        return base + wr * (base / T)
    Z0 = 0.0007                          # ครึ่งความหนาขอบซีล (กันผิวหน้า-หลังซ้อนกัน)
    def surf(sign):
        P, N, U, I = [], [], [], []
        def vert(u, v, z, n):
            P.append(((u - .5) * W, (v - .5) * H, sign * z)); N.append((n[0], n[1], sign * n[2]))
            U.append((u if sign > 0 else 1 - u, 1 - v)); return len(P) - 1
        # ผิวซอง (ระหว่างฐานฟันเลื่อยบน-ล่าง)
        for j in range(ny + 1):
            for i in range(nx + 1):
                u, v = i / nx, tooth + (1 - 2 * tooth) * j / ny
                e = 1e-3
                dzx = (zf(min(u + e, 1), v) - zf(max(u - e, 0), v)) / (2 * e * W)
                dzy = (zf(u, min(v + e, 1)) - zf(u, max(v - e, 0))) / (2 * e * H)
                n = np.array([-dzx, -dzy, 1.0]); n /= np.linalg.norm(n)
                vert(u, v, zf(u, v) + Z0, n)
        for j in range(ny):
            for i in range(nx):
                a = j * (nx + 1) + i; b = a + nx + 1
                I += [a, a + 1, b + 1, a, b + 1, b] if sign > 0 else [a, b + 1, a + 1, a, b, b + 1]
        # ฟันเลื่อย (แบนอยู่ในขอบซีล)
        for top in (True, False):
            vb, vt = (1 - tooth, 1.0) if top else (tooth, 0.0)
            base = [vert(k / teeth, vb, Z0, (0, 0, 1)) for k in range(teeth + 1)]
            tips = [vert((k + .5) / teeth, vt, Z0, (0, 0, 1)) for k in range(teeth)]
            for k in range(teeth):
                tri = [base[k], base[k + 1], tips[k]] if top else [base[k], tips[k], base[k + 1]]
                I += tri if sign > 0 else tri[::-1]
        return P, N, U, I
    f, b = surf(1), surf(-1)
    g.mesh([(*f[0:3], f[3], mf), (*b[0:3], b[3], mb)], 'pouch')
    g.save(f'{OUT}/pouch.glb')

if __name__ == '__main__':
    bi = box_back(); bi.save(f'{OUT}/box-back-bt0094.png')
    which = sys.argv[2:] or ['box', 'pouch']
    if 'box' in which: box(bi)
    if 'pouch' in which: pouch(bi)

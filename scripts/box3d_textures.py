# สร้างภาพผิวกล่อง 3D (ฉาก "แกะดูข้างใน") จากไฟล์พิมพ์ของทีมดีไซน์
# ใช้: python3 scripts/box3d_textures.py
# ต้นฉบับ: design-reference/packaging-3d/box-faces/*.webp (ลายพิมพ์เต็มขนาด 1654×1181 จากไฟล์ BETA-OIL-3d-web.zip)
# ผลลัพธ์: public/images/design/box3d/
#   front/back-1654.webp  ลายพิมพ์ขนาดเต็ม (คอม)     front/back-1024.webp  ย่อสำหรับมือถือ (ประหยัดหน่วยความจำการ์ดจอ)
#   left/right/top/bottom.webp  สันกล่อง (ไฟล์เล็กอยู่แล้ว)
#   front-n.webp  ผิวนูน: ตัวอักษร BETA OIL ชื่อน้ำมัน และหยดน้ำมันนูนขึ้นเล็กน้อย + ลายเนื้อกระดาษละเอียด (normal map)
#   front-r.webp  ความเงา: ช่องเขียว = ความด้าน (ตัวนูนเคลือบเงาจุด spot UV เงากว่าพื้น)
import os
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'design-reference', 'packaging-3d', 'box-faces')
OUT = os.path.join(ROOT, 'public', 'images', 'design', 'box3d')
os.makedirs(OUT, exist_ok=True)


def save(im, name, q=86):
    im.save(os.path.join(OUT, name), 'WEBP', quality=q, method=6)


# ลายพิมพ์
for n in ('front', 'back'):
    im = Image.open(os.path.join(SRC, f'{n}.webp')).convert('RGB')
    save(im, f'{n}-1654.webp', 88)
    save(im.resize((1024, round(1024 * im.height / im.width)), Image.LANCZOS), f'{n}-1024.webp', 86)
for n in ('left', 'right', 'top', 'bottom'):
    save(Image.open(os.path.join(SRC, f'{n}.webp')).convert('RGB'), f'{n}.webp', 88)

# หน้ากากส่วนที่นูน/เงา (หาจากสีที่ต่างจากพื้นครีมในบริเวณตัวอักษร และสีทองของหยดน้ำมัน)
im = np.asarray(Image.open(os.path.join(SRC, 'front.webp')).convert('RGB')).astype(np.float32)
h, w, _ = im.shape
bg = np.array([211, 198, 166], np.float32)
d = np.sqrt(((im - bg) ** 2).sum(-1))
lum = im.mean(-1)
m = np.zeros((h, w), np.float32)
r = (slice(370, 960), slice(20, 655))          # BETA / OIL
m[r] = np.clip((d[r] - 20) / 25, 0, 1)
t = (slice(590, 800), slice(640, 1000))         # RICE BRAN OIL … OLIVE OIL
m[t] = np.maximum(m[t], np.clip((lum[t] - 225) / 20, 0, 1))
sat = im.max(-1) - im.min(-1)
dr = (slice(640, 960), slice(1050, 1350))       # หยดน้ำมัน
m[dr] = np.maximum(m[dr], np.clip((sat[dr] - 90) / 40, 0, 1))

S = 1024                                         # ภาพผิว 1024 พอ (รายละเอียดเล็กกว่านี้มองไม่เห็นบนจอ)
sh = round(S * h / w)
mk = Image.fromarray((m * 255).astype(np.uint8)).resize((S, sh), Image.LANCZOS)
mask = np.asarray(mk).astype(np.float32) / 255
height = np.asarray(mk.filter(ImageFilter.GaussianBlur(1.4))).astype(np.float32) / 255

# เนื้อกระดาษ: noise ละเอียด + เส้นใยแนวนอนจางๆ (เห็นแค่ตอนแสงเฉียง)
rng = np.random.default_rng(7)
grain = Image.fromarray((rng.random((sh, S)) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))
grain = np.asarray(grain).astype(np.float32) / 255 - 0.5
fib = Image.fromarray((rng.random((sh // 6, S // 2)) * 255).astype(np.uint8)).resize((S, sh), Image.BICUBIC)
fib = np.asarray(fib.filter(ImageFilter.GaussianBlur(1))).astype(np.float32) / 255 - 0.5

H = height * 2.2 + grain * 0.10 + fib * 0.06
gy, gx = np.gradient(H)
nx, ny, nz = -gx, gy, np.ones_like(H)          # แกน y ของ normal map ใน three.js ชี้ขึ้น (ภาพกลับหัวแกน y)
ln = np.sqrt(nx * nx + ny * ny + nz * nz)
nrm = np.stack([nx / ln, ny / ln, nz / ln], -1) * 0.5 + 0.5
save(Image.fromarray((nrm * 255).round().astype(np.uint8)), 'front-n.webp', 90)

rough = 0.46 + grain * 0.06 - mask * 0.32      # พื้นกระดาษเคลือบด้านกึ่งเงา ตัวนูนเงาขึ้น
rg = np.clip(rough, 0, 1) * 255
save(Image.fromarray(np.stack([rg, rg, rg], -1).astype(np.uint8)), 'front-r.webp', 88)
print('ok', sorted(os.listdir(OUT)))

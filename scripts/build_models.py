# Builds BetaOil product models (.glb) from reference photos: box, pouch, blister pack, softgel.
# หมายเหตุ: กล่อง และ ซอง ใช้ scripts/build_box_sachet.py แล้ว (ลายพิมพ์จริง) ไฟล์นี้ใช้สร้าง แผง กับ เม็ด เท่านั้น อย่ารัน box/pouch ทับ
import io, json, math, struct, sys
import numpy as np
from PIL import Image, ImageFilter
REF, OUT = sys.argv[1], sys.argv[2]

class GLB:
    def __init__(s):
        s.bin = bytearray(); s.g = {"asset": {"version": "2.0", "generator": "betaoil build_models.py"}, "scene": 0,
            "scenes": [{"nodes": []}], "nodes": [], "meshes": [], "materials": [], "accessors": [], "bufferViews": [],
            "images": [], "textures": [], "samplers": [{"magFilter": 9729, "minFilter": 9987, "wrapS": 33071, "wrapT": 33071}], "buffers": []}
    def view(s, data, target=None):
        while len(s.bin) % 4: s.bin.append(0)
        v = {"buffer": 0, "byteOffset": len(s.bin), "byteLength": len(data)}
        if target: v["target"] = target
        s.bin += data; s.g["bufferViews"].append(v); return len(s.g["bufferViews"]) - 1
    def acc(s, arr, typ, comp, target):
        a = {"bufferView": s.view(arr.tobytes(), target), "componentType": comp, "count": len(arr), "type": typ}
        if typ == "VEC3": a["min"] = arr.min(0).tolist(); a["max"] = arr.max(0).tolist()
        s.g["accessors"].append(a); return len(s.g["accessors"]) - 1
    def tex(s, img, fmt="JPEG", q=82):
        b = io.BytesIO(); img.save(b, fmt, quality=q, optimize=True)
        s.g["images"].append({"bufferView": s.view(b.getvalue()), "mimeType": "image/jpeg" if fmt == "JPEG" else "image/png"})
        s.g["textures"].append({"sampler": 0, "source": len(s.g["images"]) - 1}); return len(s.g["textures"]) - 1
    def mat(s, color=(1, 1, 1, 1), rough=0.5, metal=0.0, tex=None, alpha=None, double=False, clearcoat=None):
        m = {"pbrMetallicRoughness": {"baseColorFactor": list(color), "roughnessFactor": rough, "metallicFactor": metal}}
        if tex is not None: m["pbrMetallicRoughness"]["baseColorTexture"] = {"index": tex}
        if alpha: m["alphaMode"] = alpha
        if alpha == "MASK": m["alphaCutoff"] = 0.5
        if double: m["doubleSided"] = True
        if clearcoat is not None:
            m["extensions"] = {"KHR_materials_clearcoat": {"clearcoatFactor": clearcoat, "clearcoatRoughnessFactor": 0.05}}
            s.g.setdefault("extensionsUsed", []).count("KHR_materials_clearcoat") or s.g.setdefault("extensionsUsed", []).append("KHR_materials_clearcoat")
        s.g["materials"].append(m); return len(s.g["materials"]) - 1
    def mesh(s, prims, name, t=(0, 0, 0)):
        ps = []
        for pos, nor, uv, idx, mat in prims:
            at = {"POSITION": s.acc(np.asarray(pos, np.float32), "VEC3", 5126, 34962), "NORMAL": s.acc(np.asarray(nor, np.float32), "VEC3", 5126, 34962)}
            if uv is not None: at["TEXCOORD_0"] = s.acc(np.asarray(uv, np.float32), "VEC2", 5126, 34962)
            ps.append({"attributes": at, "indices": s.acc(np.asarray(idx, np.uint32), "SCALAR", 5125, 34963), "material": mat})
        s.g["meshes"].append({"name": name, "primitives": ps})
        s.g["nodes"].append({"name": name, "mesh": len(s.g["meshes"]) - 1, "translation": list(t)})
        s.g["scenes"][0]["nodes"].append(len(s.g["nodes"]) - 1)
    def save(s, path):
        while len(s.bin) % 4: s.bin.append(0)
        s.g["buffers"] = [{"byteLength": len(s.bin)}]
        if not s.g["images"]: [s.g.pop(k) for k in ("images", "textures", "samplers")]
        js = json.dumps(s.g, separators=(",", ":")).encode()
        while len(js) % 4: js += b" "
        out = struct.pack("<III", 0x46546C67, 2, 28 + len(js) + len(s.bin)) + struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(s.bin), 0x004E4942) + s.bin
        open(path, "wb").write(out); print(path, len(out) // 1024, "KB")

def quad(p0, p1, p2, p3, n, uvs=((0, 1), (1, 1), (1, 0), (0, 0))):
    # p0 bottom-left, p1 bottom-right, p2 top-right, p3 top-left (counter-clockwise seen from normal)
    return [p0, p1, p2, p3], [n] * 4, list(uvs), [0, 1, 2, 0, 2, 3]

def warp(img, q, size):
    # q = TL, TR, BR, BL in source pixels -> rectangular image
    (x0, y0), (x1, y1), (x2, y2), (x3, y3) = q
    return img.transform(size, Image.QUAD, (x0, y0, x3, y3, x2, y2, x1, y1), Image.BICUBIC)

def merge(prims):
    P, N, U, I = [], [], [], []
    for p, n, u, i in prims:
        o = len(P); P += p; N += n; U += u; I += [k + o for k in i]
    return P, N, U, I

def ellipsoid(rx, ry, rz, seg=32, ring=20, c=(0, 0, 0)):
    P, N, I = [], [], []
    for r in range(ring + 1):
        th = math.pi * r / ring
        for s_ in range(seg + 1):
            ph = 2 * math.pi * s_ / seg
            x, y, z = math.sin(th) * math.cos(ph), math.cos(th), math.sin(th) * math.sin(ph)
            P.append((c[0] + rx * x, c[1] + ry * y, c[2] + rz * z))
            n = np.array([x / rx, y / ry, z / rz]); n /= np.linalg.norm(n) or 1; N.append(tuple(n))
    for r in range(ring):
        for s_ in range(seg):
            a = r * (seg + 1) + s_; b = a + seg + 1
            I += [a, a + 1, b, b, a + 1, b + 1]
    return P, N, I

GEL = (230 / 255, 182 / 255, 58 / 255, 1)
def srgb2lin(c): return tuple(((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c[:3]) + (c[3],)

# ---------- 1. Box ----------
def box():
    g = GLB(); im = Image.open(f"{REF}/box.jpg").convert("RGB")
    front = warp(im, [(181, 134), (1222, 146), (1222, 962), (181, 938)], (1024, 800))
    side = warp(im, [(1226, 147), (1268, 128), (1268, 938), (1226, 962)], (64, 800))
    W, H, D = 1.0, 0.78, 0.17; x, y, z = W / 2, H / 2, D / 2
    tf, ts = g.tex(front), g.tex(side)
    mf = g.mat(tex=tf, rough=0.45); ms = g.mat(tex=ts, rough=0.45); my = g.mat(srgb2lin((242 / 255, 214 / 255, 30 / 255, 1)), rough=0.45)
    g.mesh([
        (*quad((-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z), (0, 0, 1))[0:3], [0, 1, 2, 0, 2, 3], mf),
        (*quad((x, -y, -z), (-x, -y, -z), (-x, y, -z), (x, y, -z), (0, 0, -1))[0:3], [0, 1, 2, 0, 2, 3], mf),  # back: same art until back artwork arrives
        (*quad((x, -y, z), (x, -y, -z), (x, y, -z), (x, y, z), (1, 0, 0))[0:3], [0, 1, 2, 0, 2, 3], ms),
        (*quad((-x, -y, -z), (-x, -y, z), (-x, y, z), (-x, y, -z), (-1, 0, 0), ((1, 1), (0, 1), (0, 0), (1, 0)))[0:3], [0, 1, 2, 0, 2, 3], ms),
        (*merge([quad((-x, y, z), (x, y, z), (x, y, -z), (-x, y, -z), (0, 1, 0)), quad((-x, -y, -z), (x, -y, -z), (x, -y, z), (-x, -y, z), (0, -1, 0))])[0:3],
         merge([quad((-x, y, z), (x, y, z), (x, y, -z), (-x, y, -z), (0, 1, 0)), quad((-x, -y, -z), (x, -y, -z), (x, -y, z), (-x, -y, z), (0, -1, 0))])[3], my),
    ], "box")
    g.save(f"{OUT}/betaoil-box.glb")

# ---------- 2. Pouch (puffy pillow) ----------
def pouch():
    g = GLB(); im = Image.open(f"{REF}/pouch.jpg").convert("RGB")
    crop = im.crop((120, 28, 965, 1425)).resize((620, 1024), Image.LANCZOS)
    t = g.tex(crop); m = g.mat(tex=t, rough=0.3, metal=0.15, clearcoat=0.6)
    back = crop.transpose(Image.FLIP_LEFT_RIGHT).filter(ImageFilter.GaussianBlur(18))
    mb = g.mat(tex=g.tex(back, q=60), rough=0.3, metal=0.15)
    W, H = 0.62, 1.0; nx, ny = 24, 36; seal = 0.07; bulge = 0.06
    def surf(sign):
        P, N, U, I = [], [], [], []
        def zf(u, v):
            du = min(u, 1 - u) * W; dv = min(v, 1 - v) * H
            a = max(0, min(1, (du - seal * 0.6) / 0.18)); b = max(0, min(1, (dv - seal) / 0.25))
            return bulge * math.sin(a * math.pi / 2) * math.sin(b * math.pi / 2)
        for j in range(ny + 1):
            for i in range(nx + 1):
                u, v = i / nx, j / ny; z = zf(u, v)
                e = 1e-3; dzx = (zf(min(u + e, 1), v) - zf(max(u - e, 0), v)) / (2 * e * W); dzy = (zf(u, min(v + e, 1)) - zf(u, max(v - e, 0))) / (2 * e * H)
                n = np.array([-dzx, -dzy, 1.0]); n /= np.linalg.norm(n)
                x = (u - .5) * W
                P.append((x, (v - .5) * H, sign * (z + 0.002))); N.append((n[0], n[1], sign * n[2]))
                U.append((u if sign > 0 else 1 - u, 1 - v))
        for j in range(ny):
            for i in range(nx):
                a = j * (nx + 1) + i; b = a + nx + 1
                I += [a, a + 1, b + 1, a, b + 1, b] if sign > 0 else [a, b + 1, a + 1, a, b, b + 1]
        return P, N, U, I
    g.mesh([(*surf(1)[0:3], surf(1)[3], m), (*surf(-1)[0:3], surf(-1)[3], mb)], "pouch")
    g.save(f"{OUT}/betaoil-pouch.glb")

# ---------- 3. Softgel ----------
def softgel_prims(g, scale=1.0, c=(0, 0, 0), mat=None):
    P, N, I = ellipsoid(0.5 * scale, 0.3 * scale, 0.32 * scale, c=c)
    return (P, N, None, I, mat)

def softgel():
    # ตามโมเดลเม็ดของทีมดีไซน์ (beta-oil-capsule-3d ที่วัดจากรูปเม็ดจริง): ยาว 14.4 กว้าง 9.9 หนา 9.1 มม. ทรงรีเรียบ
    # สีเหลืองไข่แดงนวลๆ ผิวเจลเงา มีตะเข็บเส้นเล็กรอบเม็ด (ระนาบที่แบ่งความหนา) · ไม่มีรูป ไฟล์เล็ก
    L, Wd, T = 14.4, 9.9, 9.1
    rx, ry, rz = 0.5, 0.5 * T / L, 0.5 * Wd / L          # x = ยาว, y = หนา (แนวตั้งตอนวางนอน), z = กว้าง
    g = GLB(); m = g.mat(srgb2lin((0.80, 0.62, 0.27, 1)), rough=0.22, clearcoat=1.0)
    seam = g.mat(srgb2lin((0.66, 0.50, 0.23, 1)), rough=0.25, clearcoat=1.0)
    P, N, I = ellipsoid(rx, ry, rz, seg=56, ring=36)
    R, RN, RI = [], [], []; seg = 112
    for k in range(seg + 1):
        a = 2 * math.pi * k / seg
        n = np.array([math.cos(a) / rx, 0, math.sin(a) / rz]); n /= np.linalg.norm(n)
        for d in (-0.0035, 0.0035):
            R.append((rx * 1.004 * math.cos(a), d, rz * 1.004 * math.sin(a))); RN.append(tuple(n))
    for k in range(seg):
        a = 2 * k; RI += [a, a + 2, a + 1, a + 1, a + 2, a + 3]
    g.mesh([(P, N, None, I, m), (R, RN, None, RI, seam)], "softgel")
    g.save(f"{OUT}/betaoil-softgel.glb")

# ---------- 4. Blister pack ----------
def blister():
    g = GLB(); im = Image.open(f"{REF}/blister.jpg").convert("RGB")
    fr = im.crop((101, 46, 701, 1082)); bk = im.crop((725, 46, 1302, 1082)).resize(fr.size)
    mf = g.mat(tex=g.tex(fr.resize((512, 884), Image.LANCZOS)), rough=0.35, metal=0.6)
    mb = g.mat(tex=g.tex(bk.resize((512, 884), Image.LANCZOS)), rough=0.35, metal=0.6)
    W = 0.58; H = W * 1036 / 600; x, y = W / 2, H / 2; t = 0.004; r = 0.035
    def rrect(z, nz, flip):
        pts = []
        for cx, cy, a0 in ((x - r, y - r, 0), (-x + r, y - r, 90), (-x + r, -y + r, 180), (x - r, -y + r, 270)):
            for k in range(7):
                a = math.radians(a0 + 15 * k); pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
        P = [(0, 0, z)] + [(px, py, z) for px, py in pts]
        U = [((px / W + .5) if not flip else (.5 - px / W), .5 - py / H) for px, py, _ in P]
        n = len(pts); I = []
        for k in range(n):
            a, b = 1 + k, 1 + (k + 1) % n
            I += [0, a, b] if nz > 0 else [0, b, a]
        return P, [(0, 0, nz)] * len(P), U, I
    front = rrect(t, 1, False); backq = rrect(-t, -1, True)
    prims = [(*front[0:3], front[3], mf), (*backq[0:3], backq[3], mb)]
    # 3D softgels + clear domes at the capsule positions measured on the photo
    gel = g.mat(srgb2lin(GEL), rough=0.18, clearcoat=1.0)
    dome = g.mat((0.92, 0.95, 1, 0.22), rough=0.05, alpha="BLEND", double=True)
    GP, GN, GI, DP, DN, DI = [], [], [], [], [], []
    for cy in (213, 402, 583, 766, 951):
        for cx in (268, 515):
            px = ((cx - 101) / 600 - .5) * W; py = (.5 - (cy - 46) / 1036) * H
            P, N, I = ellipsoid(0.072, 0.048, 0.042, seg=20, ring=12, c=(px, py, t + 0.046))
            o = len(GP); GP += P; GN += N; GI += [k + o for k in I]
            P, N, I = ellipsoid(0.084, 0.058, 0.1, seg=20, ring=12, c=(px, py, t))
            P = [(p[0], p[1], max(p[2], t)) for p in P]
            o = len(DP); DP += P; DN += N; DI += [k + o for k in I]
    prims += [(GP, GN, None, GI, gel), (DP, DN, None, DI, dome)]
    g.mesh(prims, "blister")
    g.save(f"{OUT}/betaoil-blister.glb")

# ใส่ชื่อท้ายคำสั่งเพื่อสร้างเฉพาะบางชิ้น เช่น  python3 scripts/build_models.py <ref> public/models softgel
for f in (sys.argv[3:] or ['box', 'pouch', 'softgel', 'blister']): globals()[f]()

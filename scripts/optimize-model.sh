#!/bin/bash
# บีบไฟล์โมเดล 3D ก่อนขึ้นเว็บ
# ใช้: npm run model -- <ไฟล์ต้นฉบับ.glb> <ชื่อ>     เช่น  npm run model -- ~/Downloads/box_final.glb box
# ผลลัพธ์: public/models/betaoil-<ชื่อ>.glb
#   - เท็กซ์เจอร์ย่อเหลือไม่เกิน 2048 px และแปลงเป็น WebP (เบราว์เซอร์อ่านได้เลย ไม่ต้องโหลดตัวถอดรหัสเพิ่ม)
#   - จุดยอดถูกบีบแบบ quantize (ไม่ต้องใช้ตัวถอดรหัส Draco/Meshopt จากเว็บอื่น)
#   - ลบของที่ไม่ใช้ รวม mesh ที่รวมได้ เก็บ animation ไว้ (ใช้กับฉากแกะกล่องตามการเลื่อน)
set -euo pipefail
in="${1:?ใส่ไฟล์ .glb ต้นฉบับ}"; name="${2:?ใส่ชื่อ เช่น box}"
size="${TEXTURE_SIZE:-2048}"
out="public/models/betaoil-${name}.glb"
npx gltf-transform optimize "$in" "$out" \
  --compress quantize --texture-compress webp --texture-size "$size" \
  --simplify false --instance false
before=$(du -k "$in" | cut -f1); after=$(du -k "$out" | cut -f1)
echo "✓ $out  ${before} KB → ${after} KB"
[ "$after" -gt 2048 ] && echo "⚠ ใหญ่กว่า 2 MB: ลองลดเท็กซ์เจอร์ TEXTURE_SIZE=1024 npm run model -- $in $name" || true
npx gltf-transform inspect "$out" --format md 2>/dev/null | grep -iE "animation|textures|vertices" | head -6 || true

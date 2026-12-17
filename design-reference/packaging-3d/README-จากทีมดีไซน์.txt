BETA OIL 3D — วิธีขึ้นเว็บ
================================

มี 4 แบบ แยกโฟลเดอร์ แต่ละโฟลเดอร์มี index.html ไฟล์เดียวจบ (ภาพ/ลายฝังในไฟล์แล้ว)

  beta-oil-box-3d/       กล่อง BETA OIL  (~0.8 MB) ลากหมุนได้รอบทิศ ไม่ต้องโหลดอะไรเพิ่ม
  beta-oil-box-blister-3d/  กล่อง + แผง ในฉากเดียว (~2 MB) มีบับเบิลสารสกัด + ปุ่ม ด้านหน้า / ด้านหลัง / หมุนเอง
                         ใช้ three.js จาก cdn.jsdelivr.net (ผู้ชมต้องต่อเน็ต)
  beta-oil-blister-3d/   แผง 10 เม็ด    (~1.3 MB) มีปุ่ม หน้าแผง / หลังแผง / หมุนเอง
                         ใช้ three.js จาก cdn.jsdelivr.net (ผู้ชมต้องต่อเน็ต)
  beta-oil-capsule-3d/   เม็ดเดี่ยว      (~7 KB) มีปุ่ม ด้านข้าง / ด้านบน / หมุนเอง
                         ใช้ three.js จาก cdn.jsdelivr.net (ผู้ชมต้องต่อเน็ต)

1) อัปโหลดโฟลเดอร์ที่จะใช้ขึ้นเว็บ เช่น
     https://โดเมน/beta-oil-box-blister-3d/
     https://โดเมน/beta-oil-box-3d/
     https://โดเมน/beta-oil-blister-3d/
     https://โดเมน/beta-oil-capsule-3d/

2) ฝังในหน้าเว็บด้วย iframe:

   <iframe src="/beta-oil-box-blister-3d/" title="BETA OIL กล่อง + แผง 3D"
           style="width:100%;aspect-ratio:16/10;border:0;border-radius:16px"
           loading="lazy" allowfullscreen></iframe>

   <iframe src="/beta-oil-box-3d/" title="BETA OIL กล่อง 3D"
           style="width:100%;max-width:620px;aspect-ratio:1/1;border:0;border-radius:16px"
           loading="lazy"></iframe>

   <iframe src="/beta-oil-blister-3d/" title="BETA OIL แผง 3D"
           style="width:100%;max-width:520px;aspect-ratio:3/4;border:0;border-radius:16px"
           loading="lazy" allowfullscreen></iframe>

   <iframe src="/beta-oil-capsule-3d/" title="BETA OIL เม็ด 3D"
           style="width:100%;max-width:520px;aspect-ratio:1/1;border:0;border-radius:16px"
           loading="lazy" allowfullscreen></iframe>

- แนะนำให้เปิดผ่านเว็บ (http/https) ไฟล์แผง/กล่อง+แผง ถ้าดับเบิลคลิกเปิดจากเครื่องตรงๆ บางเบราว์เซอร์จะไม่ขึ้น
- ใช้ได้บนมือถือ (ลากนิ้วหมุน)

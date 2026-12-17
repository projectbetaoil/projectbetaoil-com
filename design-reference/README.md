# ไฟล์ต้นแบบจากทีมดีไซน์

โฟลเดอร์นี้เก็บงานต้นฉบับของทีมดีไซน์ไว้ครบทุกไฟล์ **ห้ามแก้** ใช้เป็นต้นแบบเทียบ และเป็นต้นทางของรูปบนเว็บ
เว็บจริงไม่ได้โหลดไฟล์จากที่นี่ (โฟลเดอร์นี้ไม่อยู่ใน `public/` จึงไม่ขึ้นเว็บ)

- `scroll-prototype/index.html` หน้าเว็บต้นแบบ "BETA OIL — แกะดูข้างใน" (HTML + CSS + JS ไฟล์เดียว) เปิดดูได้โดยดับเบิลคลิก
- รูปและวิดีโอทั้งหมดอยู่ข้างกันในโฟลเดอร์เดียว (ต้นแบบอ้างชื่อไฟล์ตรงๆ จึงไม่ย้ายเข้าโฟลเดอร์ย่อย)

## ต้นแบบ → คอมโพเนนต์บนเว็บ

ทุกฉากแปลงเป็นคอมโพเนนต์ Astro ใน `src/components/sections/design/` ข้อความอยู่ที่ `src/data/design.ts` ดูรวมทุกฉากได้ที่ `/lab/design/`

| ส่วนในต้นแบบ | คอมโพเนนต์ | หมายเหตุ |
|---|---|---|
| `section.scroll` แกะกล่อง → แผง → เม็ดแตก → น้ำมัน 3 ชนิด | `UnboxScene.astro` | ใช้ GSAP ScrollTrigger แทนการคำนวณเอง · วาดเฉพาะตอนอยู่บนจอ |
| `section.tour` เรื่องเล่า 4 บท | `StoryTour.astro` + `Laurel.astro` (ช่อใบมะกอกรอบเหรียญ) | |
| `section.nine` วงล้อ 9 สารสกัด | `IngredientWheel.astro` | วงล้อวาดตอน build ไม่ต้องรอ JS |
| `section.flow` เส้นเลือด + เม็ดเลือด | `BloodFlow.astro` | |
| `.marq` แถบตัวหนังสือวิ่ง | `Marquee.astro` | |
| `section.real` ระวังสินค้าปลอม 7 จุด | `GenuineSteps.astro` | ตัดกล่อง 3D หมุนออก ใช้รูปหลังกล่องพร้อมกรอบชี้เลข อย. แทน |
| ส่วนประกอบ / วิธีทาน / ข้อควรระวัง (`details`) | มีอยู่แล้ว: หน้า `/ingredients/`, `Dosage.astro`, `Disclaimer.astro` | ไม่ได้ทำซ้ำ |
| เลือกชุด 1/4/8/15/24 กล่อง | มีอยู่แล้ว: `Shop.astro` + `src/data/site.ts` | ราคาชุดในต้นแบบ 1,790 / 3,290 / 5,690 / 8,290 ยังไม่ได้ใส่ รอทีมยืนยัน |

## รูป → หมวดบนเว็บ

แปลงด้วย `npm run design-assets` (สคริปต์ `scripts/design-assets.mjs` รายการรูปทั้งหมดอยู่ในตัวแปร `ASSETS`)
ผลลัพธ์อยู่ที่ `public/images/design/<หมวด>/` เป็น AVIF + WebP 2 ขนาด

| หมวด | รูปต้นฉบับ |
|---|---|
| `unbox` | front, back, left, right, top, bottom (ผิวกล่อง 6 ด้าน), blister, blister-empty, capsule-hi, half-l, half-r, oil-splash |
| `oils` | canola-oil, olive-oil, rice-bran-oil |
| `ingredients` | w-* (ภาพในวงล้อ 9 ชนิด), x-canola, x-olive, x-rice-bran, x-blackrice (พื้นโปร่งใส สำหรับหน้าส่วนผสม) |
| `genuine` | fake1–fake6 (รูปเทียบของปลอม/ของแท้), parcel |
| `story` | black-rice, rice-field |
| `flow` | vessel-empty, cell |

ยังไม่ได้ใช้ (เก็บไว้เผื่อใช้): blister-front, blister-back, box-hero, capsule, capsule-single (ซ้ำกับ capsule), capsule-float, capsule-burst,
lay-capl, lay-capr, lay-oil1–3, swirl-a/b/c, pour, pour-closed, oil-splash-v1, vessel-clean, vessel-plaque, x-vitc, x-vite, x-arg, x-orn, x-phyto,
วิดีโอ vortex.mp4 / vortex-slow.mp4 / vortex-loop.mp4 + vortex-poster.webp (560×752 ไฟล์ละ 2–2.6 MB ต้องบีบเหลือ ~0.5 MB ก่อนขึ้นเว็บ)

## ⚠ ข้อความที่อาจติดกฎโฆษณา อย.

คงไว้ตามดีไซน์ตามที่เจ้าของงานสั่ง แต่ให้ทีมตรวจก่อนเปิดเว็บจริง (ทำเครื่องหมาย `⚠ อย.` ไว้ใน `src/data/design.ts`)
- วงล้อ 9 สารสกัด: "ดูแลหัวใจ", "ดูแลคอเลสเตอรอลและหลอดเลือด", "ดูแลระดับไขมันในเลือด", "ดูแลความดันและไขมันชนิดไม่ดี", "เสริมภูมิต้านทาน", "เลือดไหลเวียนดี หลอดเลือดยืดหยุ่น", "ช่วยให้เลือดไปเลี้ยงร่างกายดีขึ้น", "ดูแลเรื่องคอเลสเตอรอล"
- ฉากเส้นเลือด (ผูกสินค้ากับหลอดเลือด) และรูป vessel-plaque / vessel-clean (แบบก่อน/หลัง)
- "เหมาะกับใคร: คนที่ใส่ใจเรื่องไขมัน", "น้ำมันดี 3 ชนิด"
- "เปปไทด์จากข้าวสีนิล" / "น้ำมันรำข้าว (ข้าวสีนิล)" ฉลากเขียน "สารสกัดจากข้าว" และ "น้ำมันรำข้าวธรรมชาติ"
- ชื่อ วว. และรางวัล 3 เวที ต้องมีหลักฐาน

## โมเดลบรรจุภัณฑ์ 3D (`packaging-3d/`, 17 ธ.ค. 2569)

จากไฟล์ `BETA-OIL-3d-web.zip` ของทีมดีไซน์ เปิด `index.html` แต่ละโฟลเดอร์ดูได้เลย (แผง/เม็ด/กล่อง+แผง ต้องต่อเน็ต โหลด three.js จาก CDN)

- `beta-oil-box-3d/` กล่องหมุนได้ · `beta-oil-box-blister-3d/` กล่อง + แผง + ฟองส่วนผสม · `beta-oil-blister-3d/` แผง 10 เม็ด (มีลายนูน/ฟอยล์) · `beta-oil-capsule-3d/` เม็ดเดี่ยว
- `box-faces/` ลายพิมพ์กล่อง 6 ด้านขนาดเต็ม (ดึงออกมาจากไฟล์ด้านบน) เป็นต้นทางของกล่อง 3D ในฉากแกะกล่อง
  สร้างภาพผิวขึ้นเว็บใหม่: `python3 scripts/box3d_textures.py` → `public/images/design/box3d/` (โค้ดกล่อง: `src/components/three/heroBox.ts`)

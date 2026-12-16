// ส่วนประกอบต่อ 1 แคปซูล (800 มก.) ตามฉลากหลังกล่อง (ล็อต BT0096)
// หน้าเว็บเขียนได้แค่ "ส่วนประกอบ/แหล่งที่มา" ห้ามเขียนผลต่อร่างกาย (กฎโฆษณาอาหาร อย. 2569)
export const ingredients = [
  { slug: 'canola-oil', name: 'น้ำมันคาโนลาธรรมชาติ', en: 'Natural Canola Oil', mg: 200,
    summary: 'น้ำมันที่บีบจากเมล็ดของต้นคาโนลา (พืชดอกสีเหลือง) มีไขมันชนิดที่แข็งตัวง่ายน้อย' },
  { slug: 'olive-oil', name: 'น้ำมันมะกอกธรรมชาติ', en: 'Ordinary Virgin Olive Oil', mg: 200,
    summary: 'น้ำมันที่บีบจากผลมะกอก ไม่ใช้สารเคมี' },
  { slug: 'rice-bran-oil', name: 'น้ำมันรำข้าวธรรมชาติ', en: 'Natural Rice Bran Oil', mg: 109,
    summary: 'น้ำมันที่ได้จากรำข้าว ซึ่งก็คือเปลือกชั้นในของเมล็ดข้าว' },
  { slug: 'rice-extract', name: 'สารสกัดจากข้าว', en: 'Rice Extract', mg: 10,
    summary: 'สารที่สกัดออกมาจากข้าว' },
];

// ส่วนประกอบสำคัญอื่นตามฉลาก (ไม่มีหน้าแยก)
export const others = [
  { name: 'กรดแอสคอร์บิก (100%)', en: 'Ascorbic Acid', mg: 30, plain: 'วิตามินซี' },
  { name: 'ดี แอล-แอลฟา-โทโคเฟอริลแอซีเทต (50%)', en: 'DL-Alpha-Tocopheryl Acetate', mg: 5, plain: 'วิตามินอี' },
  { name: 'แอล-อาร์จีนีน ไฮโดรคลอไรด์', en: 'L-Arginine Hydrochloride', mg: 5, plain: 'กรดอะมิโน (หน่วยย่อยของโปรตีน)' },
  { name: 'แอล-ออร์นิทีน ไฮโดรคลอไรด์', en: 'L-Ornithine Hydrochloride', mg: 5, plain: 'กรดอะมิโน (หน่วยย่อยของโปรตีน)' },
  { name: 'ไฟโตสเตอรอล', en: 'Phytosterol', mg: 2, plain: 'สารที่มีตามธรรมชาติในพืช' },
];

// ส่วนประกอบที่ไม่สำคัญ (เปลือกซอฟต์เจล)
export const inactive = [
  { name: 'เจลาติน', en: 'Edible Gelatin', mg: 100, plain: 'เนื้อเปลือกแคปซูล' },
  { name: 'กลีเซอรีน', en: 'Glycerin', mg: 100, plain: 'ทำให้เปลือกแคปซูลนิ่ม' },
  { name: 'น้ำบริสุทธิ์', en: 'Purified Water', mg: 34, plain: 'ส่วนหนึ่งของเปลือกแคปซูล' },
];

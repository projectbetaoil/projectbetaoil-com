// ส่วนประกอบต่อ 1 แคปซูล (800 มก.) ตามฉลากหลังกล่อง (ล็อต BT0096)
// หน้าเว็บเขียนได้แค่ "ส่วนประกอบ/แหล่งที่มา" ห้ามเขียนผลต่อร่างกาย (กฎโฆษณาอาหาร อย. 2569)
// facts = ข้อเท็จจริงของ "วัตถุดิบ" (องค์ประกอบ วิธีผลิต) จากแหล่งอ้างอิง ไม่ใช่ผลของสินค้า
//   ห้ามใส่คำว่า ลด/ดูแล/บำรุง/ป้องกัน/รักษา หรือชื่อโรค อวัยวะ ไขมันในเลือด ความดัน
//   ถ้าจะบอกหน้าที่ต่อร่างกาย ต้องเป็นข้อความที่ได้เลข ฆอ. แล้วเท่านั้น
// src = เลขแหล่งอ้างอิงใน sources ด้านล่าง (แสดงท้ายหน้า /ingredients/)
export const sources = [
  { title: 'Nutritional comparison of edible oils (Table 6)', publisher: 'Statistics Canada', url: 'https://www150.statcan.gc.ca/n1/pub/96-325-x/2007000/t/10778t6-eng.htm' },
  { title: 'Canola oil fat chart', publisher: 'Canola Council of Canada', url: 'https://www.canolacouncil.org/media/514518/canolainfo_fat_chart_2016.pdf' },
  { title: 'Rice bran oil', publisher: 'Wikipedia (อ้างอิง Bailey\'s Industrial Oil and Fat Products)', url: 'https://en.wikipedia.org/wiki/Rice_bran_oil' },
  { title: 'Vitamin C: Fact Sheet for Consumers', publisher: 'NIH Office of Dietary Supplements', url: 'https://ods.od.nih.gov/factsheets/VitaminC-Consumer/' },
  { title: 'Vitamin E: Fact Sheet for Consumers', publisher: 'NIH Office of Dietary Supplements', url: 'https://ods.od.nih.gov/factsheets/VitaminE-Consumer/' },
];

export const ingredients = [
  { slug: 'canola-oil', name: 'น้ำมันคาโนลาธรรมชาติ', short: 'น้ำมันคาโนลา', en: 'Natural Canola Oil', mg: 200,
    summary: 'น้ำมันที่บีบจากเมล็ดของต้นคาโนลา (พืชดอกสีเหลือง) มีไขมันชนิดที่แข็งตัวง่ายน้อย',
    from: 'เมล็ดคาโนลา', tag: 'ไขมันอิ่มตัวน้อย',
    facts: [
      { t: 'มีไขมันอิ่มตัว (ชนิดที่แข็งตัวง่าย) ราว 7%', note: 'น้อยกว่าน้ำมันพืชที่ใช้ทำอาหารทั่วไป', src: [0] },
      { t: 'มีโอเมก้า 3 ราว 9%', note: 'ร่างกายสร้างโอเมก้า 3 เองไม่ได้ ต้องได้จากอาหาร', src: [1] },
    ] },
  { slug: 'olive-oil', name: 'น้ำมันมะกอกธรรมชาติ', short: 'น้ำมันมะกอก', en: 'Ordinary Virgin Olive Oil', mg: 200,
    summary: 'น้ำมันที่บีบจากผลมะกอก ไม่ใช้สารเคมี',
    from: 'ผลมะกอก', tag: 'บีบจากผล ไม่ใช้สารเคมี',
    facts: [
      { t: 'มีไขมันไม่อิ่มตัวเชิงเดี่ยวราว 74%', note: 'เป็นไขมันชนิดหลักของน้ำมันมะกอก', src: [0] },
      { t: 'เกรด Virgin คือบีบจากผลมะกอกด้วยแรงกด', note: 'ไม่ผ่านการสกัดด้วยสารเคมี', src: [] },
    ] },
  { slug: 'rice-bran-oil', name: 'น้ำมันรำข้าวธรรมชาติ', short: 'น้ำมันรำข้าว', en: 'Natural Rice Bran Oil', mg: 109,
    summary: 'น้ำมันที่ได้จากรำข้าว ซึ่งก็คือเปลือกชั้นในของเมล็ดข้าว',
    from: 'รำข้าว (เยื่อหุ้มเมล็ดข้าว)', tag: 'มีแกมมาออริซานอล',
    facts: [
      { t: 'มี “แกมมาออริซานอล” ราว 1.5–2%', note: 'สารที่พบตามธรรมชาติในรำข้าว ไม่ค่อยพบในน้ำมันชนิดอื่น', src: [2] },
      { t: 'มีไขมันทั้ง 3 แบบในสัดส่วนใกล้เคียงกัน', note: 'อิ่มตัว ไม่อิ่มตัวเชิงเดี่ยว และเชิงซ้อน', src: [2] },
    ] },
  { slug: 'rice-extract', name: 'สารสกัดจากข้าว', short: 'สารสกัดจากข้าว', en: 'Rice Extract', mg: 10,
    summary: 'สารที่สกัดออกมาจากข้าว',
    from: 'โปรตีนในรำข้าวสีนิล', tag: 'งานวิจัย วว. · รางวัลนวัตกรรม',
    // ที่มาตามเอกสารของผู้จัดจำหน่าย (src/data/design.ts → tour) ต้องมีหนังสือถ่ายทอดเทคโนโลยี/ใบรางวัลเป็นหลักฐาน
    facts: [
      { t: 'ย่อยโปรตีนในรำข้าวสีนิลให้เป็นชิ้นเล็กๆ ที่เรียกว่า “เปปไทด์”', note: 'เปปไทด์คือโปรตีนสายสั้นๆ', src: [] },
      { t: 'ต่อยอดจากงานวิจัยของ วว.', note: 'สถาบันวิจัยวิทยาศาสตร์และเทคโนโลยีแห่งประเทศไทย ถ่ายทอดเทคโนโลยีการผลิต และงานวิจัยได้รางวัลนวัตกรรมจากเวทีนานาชาติ', src: [] },
    ] },
];

// ส่วนประกอบสำคัญอื่นตามฉลาก (ไม่มีหน้าแยก) · img = รูปใน public/images/design/ingredients/ · fact = ข้อเท็จจริงทั่วไปของสารนั้น
export const others = [
  { name: 'กรดแอสคอร์บิก (100%)', en: 'Ascorbic Acid', title: 'วิตามินซี', mg: 30, plain: 'วิตามินซี', img: 'wheel-vitamin-c', fact: 'ละลายในน้ำ ร่างกายสร้างเองไม่ได้ ต้องได้จากอาหาร', src: [3] },
  { name: 'ดี แอล-แอลฟา-โทโคเฟอริลแอซีเทต (50%)', en: 'DL-Alpha-Tocopheryl Acetate', title: 'วิตามินอี', mg: 5, plain: 'วิตามินอี', img: 'wheel-vitamin-e', fact: 'ละลายในไขมัน พบมากในน้ำมันพืช ถั่ว และเมล็ดพืช', src: [4] },
  { name: 'แอล-อาร์จีนีน ไฮโดรคลอไรด์', en: 'L-Arginine Hydrochloride', title: 'แอล-อาร์จีนีน', mg: 5, plain: 'กรดอะมิโน (หน่วยย่อยของโปรตีน)', img: 'wheel-l-arginine', fact: 'กรดอะมิโน (หน่วยย่อยของโปรตีน) พบในอาหารโปรตีน เช่น ถั่ว เนื้อสัตว์', src: [] },
  { name: 'แอล-ออร์นิทีน ไฮโดรคลอไรด์', en: 'L-Ornithine Hydrochloride', title: 'แอล-ออร์นิทีน', mg: 5, plain: 'กรดอะมิโน (หน่วยย่อยของโปรตีน)', img: 'wheel-l-ornithine', fact: 'กรดอะมิโน (หน่วยย่อยของโปรตีน) อีกชนิดหนึ่ง', src: [] },
  { name: 'ไฟโตสเตอรอล', en: 'Phytosterol', title: 'ไฟโตสเตอรอล', mg: 2, plain: 'สารที่มีตามธรรมชาติในพืช', img: 'wheel-phytosterol', fact: 'พบในน้ำมันพืช ถั่ว และเมล็ดพืช', src: [] },
];

// ส่วนประกอบที่ไม่สำคัญ (เปลือกซอฟต์เจล)
export const inactive = [
  { name: 'เจลาติน', en: 'Edible Gelatin', mg: 100, plain: 'เนื้อเปลือกแคปซูล' },
  { name: 'กลีเซอรีน', en: 'Glycerin', mg: 100, plain: 'ทำให้เปลือกแคปซูลนิ่ม' },
  { name: 'น้ำบริสุทธิ์', en: 'Purified Water', mg: 34, plain: 'ส่วนหนึ่งของเปลือกแคปซูล' },
];

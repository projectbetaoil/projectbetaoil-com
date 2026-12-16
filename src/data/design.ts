// ข้อความของฉากจากทีมดีไซน์ (ต้นแบบ: design-reference/scroll-prototype/index.html)
// คอมโพเนนต์อยู่ที่ src/components/sections/design/ · รูปอยู่ที่ public/images/design/<หมวด>/
// ข้อความคงไว้ตามดีไซน์ตามที่เจ้าของงานสั่ง (16 ธ.ค. 2569)
// ⚠ บรรทัดที่มี "⚠ อย." คือข้อความที่อาจติดกฎโฆษณาอาหาร อย. (ดู README หัวข้อกฎเนื้อหา) ให้ทีมตรวจก่อนเปิดเว็บจริง

export const designImg = (dir: string, name: string) => `/images/design/${dir}/${name}`;

// ฉากแกะกล่อง (UnboxScene): หัวข้อที่ขึ้นทีละช่วงของการเลื่อน
export const unboxHeads = [
  { title: 'BETA OIL', sub: 'เลื่อนเพื่อแกะดูข้างใน' },
  { title: '10 แคปซูล', sub: '1 กล่อง · แผงฟอยล์ปั๊มวันหมดอายุ' },
  { title: 'ซอฟเจลสีทอง', sub: 'แกะออกมาจากแผง' },
  { title: '3 น้ำมันหลัก', sub: 'ในแคปซูลเดียว' },
  { title: 'BETA OIL', sub: '1 กล่อง 10 แคปซูล · 3 น้ำมันหลัก' },
];
// น้ำมันที่พุ่งออกจากเม็ด (ลำดับตามดีไซน์: รำข้าว มะกอก คาโนล่า)
export const unboxOils = [
  { img: 'rice-bran-oil', name: 'น้ำมันรำข้าว', mg: 109 },
  { img: 'olive-oil', name: 'น้ำมันมะกอก', mg: 200 },
  { img: 'canola-oil', name: 'น้ำมันคาโนล่า', mg: 200 },
];

// เรื่องเล่า 4 บท (StoryTour)
export const awards = [
  { tone: 'gold', medal: 'เหรียญทอง', event: ['All American', 'DAVINCI'], year: 2023 },
  { tone: 'silver', medal: 'เหรียญเงิน', event: ['Geneva', 'Inventions'], year: 2023 },
  { tone: 'silver', medal: 'เหรียญเงิน', event: ['Silicon Valley', 'Inventions'], year: 2025 },
] as const;
export const tour = {
  peptide: {
    bg: '#1c0f22', kicker: 'หัวใจของสูตร', title: 'เปปไทด์', em: 'จากข้าวสีนิล',
    text: 'ตอนสีข้าว เยื่อบาง ๆ ที่หุ้มเมล็ดจะหลุดออกมาเป็นรำ นำโปรตีนในรำมาย่อยให้เป็นชิ้นเล็ก ๆ ที่เรียกว่า “เปปไทด์”',
  },
  research: {
    bg: '#10203a', kicker: 'ที่มาของสูตร', title: 'ต่อยอดจาก', em: 'งานวิจัย วว.',
    // ต้องมีหนังสือถ่ายทอดเทคโนโลยี/ใบรางวัลเป็นหลักฐาน
    text: 'สถาบันวิจัยวิทยาศาสตร์และเทคโนโลยีแห่งประเทศไทย (วว.) ถ่ายทอดเทคโนโลยีการผลิตให้บริษัท โฮปฟูล จำกัด เมื่อ 28 พฤศจิกายน 2565 และงานวิจัยได้รับรางวัลจาก 3 เวทีนานาชาติ',
  },
  oils: {
    bg: '#f4c61c', kicker: 'ในซอฟเจล 1 เม็ด', title: 'น้ำมันดี', em: '3 ชนิด', total: 509, // ⚠ อย. "น้ำมันดี"
    list: ['น้ำมันคาโนลา 200 มก.', 'น้ำมันมะกอก 200 มก.', 'น้ำมันรำข้าว (ข้าวสีนิล) 109 มก.'],
    text: 'แหล่งไขมันไม่อิ่มตัวจากพืช พร้อมไฟโตสเตอรอล วิตามินซี และวิตามินอี',
  },
  who: {
    bg: '#f6ecd0', kicker: 'เหมาะกับใคร', title: 'คนที่ใส่ใจ', em: 'เรื่องไขมัน', // ⚠ อย. ผูกสินค้ากับเรื่องไขมัน
    list: ['ชอบของมัน ของทอด', 'ไม่ค่อยได้ออกกำลังกาย', 'ตรวจสุขภาพแล้วอยากเริ่มดูแลตัวเอง', 'ผู้ใหญ่ที่อยากเสริมน้ำมันดีในแต่ละวัน'],
    text: 'กินหลังอาหาร ควบคู่กับการคุมอาหารและคำแนะนำของแพทย์',
  },
};

// วงล้อ 9 สารสกัด (IngredientWheel) · group: 0 น้ำมัน, 1 สารสกัด/วิตามิน, 2 กรดอะมิโน/สารจากพืช
export const wheelColors = ['#d9a21b', '#e07b2b', '#7f9a4a'];
export const wheel = [
  { name: 'น้ำมันคาโนลา', group: 0, note: 'ไขมันดี โอเมก้า 3 และ 6 ดูแลหัวใจ', img: 'wheel-canola-oil' }, // ⚠ อย.
  { name: 'น้ำมันมะกอก', group: 0, note: 'ไขมันดี ดูแลคอเลสเตอรอลและหลอดเลือด', img: 'wheel-olive-oil' }, // ⚠ อย.
  { name: 'น้ำมันรำข้าว', group: 0, note: 'ดูแลระดับไขมันในเลือด', img: 'wheel-rice-bran-oil' }, // ⚠ อย.
  { name: 'สารสกัดจากข้าว', group: 1, note: 'ดูแลความดันและไขมันชนิดไม่ดี', img: 'wheel-rice-extract' }, // ⚠ อย.
  { name: 'วิตามินซี', group: 1, note: 'ปกป้องเซลล์ เสริมภูมิต้านทาน', img: 'wheel-vitamin-c' }, // ⚠ อย.
  { name: 'วิตามินอี', group: 1, note: 'ปกป้องเซลล์จากอนุมูลอิสระ', img: 'wheel-vitamin-e' }, // ⚠ อย.
  { name: 'แอล-อาร์จีนีน', group: 2, note: 'เลือดไหลเวียนดี หลอดเลือดยืดหยุ่น', img: 'wheel-l-arginine' }, // ⚠ อย.
  { name: 'แอล-ออร์นิทีน', group: 2, note: 'ช่วยให้เลือดไปเลี้ยงร่างกายดีขึ้น', img: 'wheel-l-ornithine' }, // ⚠ อย.
  { name: 'ไฟโตสเตอรอล', group: 2, note: 'สารจากพืช ดูแลเรื่องคอเลสเตอรอล', img: 'wheel-phytosterol' }, // ⚠ อย.
];

// ฉากเส้นเลือด (BloodFlow) ⚠ อย. ทั้งฉาก: ผูกสินค้ากับหลอดเลือด
export const flow = {
  kicker: 'เรื่องของไขมัน',
  title: 'ไขมันก็มีชนิดที่',
  em: 'ควรเลือก',
  notes: ['ภาพจำลองการไหลของเลือด ไม่ใช่ผลลัพธ์ของผลิตภัณฑ์', 'ผลิตภัณฑ์เสริมอาหาร ไม่มีผลในการป้องกันหรือรักษาโรค'],
  next: 'น้ำมันในครัวมีไขมันแบบไหน ดูต่อด้านล่าง',
  hint: 'แตะในภาพเพื่อดูรายละเอียด',
  hintMouse: 'ชี้หรือคลิกในภาพเพื่อดูรายละเอียด', // คอมที่ใช้เมาส์
};

// ของในเลือด (BloodFlow ฉาก 3D) · แตะแถบด้านล่างภาพ หรือแตะอนุภาคในฉาก แล้วการ์ดอธิบายจะเปลี่ยน
// ข้อความสรุปจากบทความในเว็บ (src/content/articles/) เป็นความรู้ทั่วไป ไม่พูดถึงสินค้า (ห้ามโยงว่าสินค้าลด LDL/ไตรกลีเซอไรด์ ตามกฎ อย.)
// ภาพประกอบ (fig) วาดเป็น SVG ใน BloodFlow.astro · color = สีอนุภาคในฉาก (ใช้กับไอคอนบนแถบด้วย)
// ข้อความเขียนให้อ่านง่าย (ประโยคสั้น ภาษาพูด) ตรวจข้อเท็จจริงกับแหล่งที่เชื่อถือได้ และใส่ลิงก์ที่มาไว้ในการ์ดทุกใบ
// goal = เกณฑ์ทั่วไปของผู้ใหญ่ หน่วย มก./ดล. (ตรงกับบทความในเว็บ) · legend = คำอธิบายภาพประกอบ · src = ที่มา
const MSD_LIPID = { name: 'MSD Manual', url: 'https://www.msdmanuals.com/home/multimedia/table/desirable-lipid-levels-in-adults' };
const CDC_LIPID = { name: 'CDC', url: 'https://www.cdc.gov/cholesterol/about/ldl-and-hdl-cholesterol-and-triglycerides.html' };
export const bloodInfo = [
  { key: 'rbc', tab: 'เม็ดเลือดแดง', title: 'เม็ดเลือดแดง', color: '#c4161c',
    text: 'ขนออกซิเจนจากปอดไปส่งทั่วร่างกาย แล้วพาคาร์บอนไดออกไซด์กลับมาที่ปอด สีแดงของเลือดมาจากโปรตีนชื่อฮีโมโกลบิน',
    goal: 'เม็ดเลือดแดงมีประมาณ 40% ของปริมาณเลือดทั้งหมด',
    legend: 'ซ้าย: มองด้านหน้า · ขวา: มองด้านข้าง ตรงกลางบางกว่าขอบ จึงบิดตัวผ่านเส้นเลือดเล็กๆ ได้',
    src: [{ name: 'MSD Manual', url: 'https://www.msdmanuals.com/home/blood-disorders/biology-of-blood/components-of-blood' }, { name: 'OpenStax', url: 'https://openstax.org/books/biology/pages/40-2-components-of-the-blood' }] },
  { key: 'ldl', tab: 'LDL', title: 'LDL “ไขมันเลว”', color: '#e39a2d',
    text: 'ตัวขนคอเลสเตอรอลไปส่งให้เซลล์ต่างๆ ถ้าในเลือดมี LDL มากเกินไป คอเลสเตอรอลจะไปสะสมเป็นคราบที่ผนังเส้นเลือด ทางเดินเลือดจึงแคบลง',
    goal: 'ค่าที่ดี: ต่ำกว่า 100 มก./ดล.',
    legend: 'ตรงกลาง = คอเลสเตอรอล · แถบสีฟ้า = โปรตีนที่ช่วยพาไปส่ง · ในภาพ: คราบไขมันพอกที่ผนัง ช่องเลือดแคบลง',
    href: '/articles/ldl-vs-hdl/', link: 'LDL กับ HDL ต่างกันยังไง',
    src: [CDC_LIPID, MSD_LIPID] },
  { key: 'hdl', tab: 'HDL', title: 'HDL “ไขมันดี”', color: '#f3e3a6',
    text: 'ตัวเก็บคอเลสเตอรอลส่วนเกินในเลือด แล้วพากลับไปที่ตับ ให้ตับกำจัดออกจากร่างกาย จึงถูกเรียกว่าไขมันดี',
    goal: 'ค่าที่ดี: 60 มก./ดล. ขึ้นไป (ชายต่ำกว่า 40, หญิงต่ำกว่า 50 ถือว่าต่ำ)',
    legend: 'เส้นประ = ขนาดของ LDL ไว้เทียบ · HDL ตัวเล็กกว่าและแน่นกว่า',
    href: '/articles/ldl-vs-hdl/', link: 'อ่านเรื่อง HDL',
    src: [CDC_LIPID, { name: 'MedlinePlus', url: 'https://medlineplus.gov/lab-tests/cholesterol-levels/' }] },
  { key: 'tg', tab: 'ไตรกลีเซอไรด์', title: 'ไตรกลีเซอไรด์', color: '#f5c542',
    text: 'ไขมันในเลือดที่ร่างกายใช้เป็นพลังงาน เวลากินเกินกว่าที่ใช้ ร่างกายจะเปลี่ยนส่วนที่เกินเป็นไตรกลีเซอไรด์ แล้วเก็บไว้ในเซลล์ไขมัน',
    goal: 'ค่าที่ดี: ต่ำกว่า 150 มก./ดล. (ตรวจตอนงดอาหาร)',
    legend: 'แท่งสีทอง = กลีเซอรอล · เส้นซิกแซก 3 เส้น = กรดไขมัน 3 สาย',
    href: '/articles/triglycerides/', link: 'ไตรกลีเซอไรด์คืออะไร',
    src: [{ name: 'Mayo Clinic', url: 'https://www.mayoclinic.org/diseases-conditions/high-blood-cholesterol/in-depth/triglycerides/art-20048186' }, MSD_LIPID] },
] as const;
/** ใต้ค่าตัวเลขของ LDL / HDL / ไตรกลีเซอไรด์ */
export const bloodGoalNote = 'เกณฑ์ทั่วไปของผู้ใหญ่ หมออาจตั้งเป้าต่างไปตามความเสี่ยงของแต่ละคน';
export const bloodIntro = { title: 'ในเลือดมีอะไรไหลอยู่บ้าง', text: 'แตะปุ่มด้านล่าง หรือแตะสิ่งที่ลอยอยู่ในภาพ เพื่อดูว่าแต่ละอย่างคืออะไร', scale: 'ภาพจำลอง ขนาดไม่ตามสัดส่วนจริง' };

// แถบตัววิ่ง (Marquee)
export const marquee = ['ข้าวสีนิล', 'งานวิจัย วว.', 'น้ำมันดี 3 ชนิด', 'อย.', 'ฮาลาล'];

// เช็กของแท้ทีละจุด (GenuineSteps) · img = รูปเทียบของปลอม/ของแท้ใน public/images/design/genuine/
// fda: true = ขั้นนี้แสดงเลข อย. พร้อมลิงก์ตรวจ แทนรูป
export const genuineSteps = [
  { short: 'สีกล่อง', img: 'box-color', title: 'กล่องของแท้', em: 'สีอ่อนกว่า', sub: 'ของปลอมสีเหลืองเข้มกว่า', ring: [51, 26, 47, 62], sides: [[3, 28, 46, 58], [51, 26, 47, 60]] },
  { short: 'ตัวอักษร', img: 'box-back-text', title: 'พลิกหลังกล่อง ของปลอมพิมพ์', em: '“ร่า” แทน “รำ”', sub: 'ดูบรรทัดน้ำมันรำข้าว', ring: [63, 48, 16, 28], sides: [[0, 15, 49, 80], [51, 15, 49, 80]] },
  { short: 'เลข อย.', fda: true, title: 'เลข อย.', em: '13-1-01566-5-0001', sub: 'นำเลขไปตรวจกับ อย. ได้เอง' },
  { short: 'ซองใน', img: 'inner-pouch', title: 'ซองด้านในของแท้', em: 'สีเข้มกว่า', sub: 'สังเกตสีเหลืองและตัวหนังสือ OIL', ring: [54, 46, 20, 34], sides: [[2, 4, 46, 94], [52, 4, 46, 94]] },
  { short: 'ซองกันชื้น', img: 'desiccant', title: 'ซองกันชื้นของแท้', em: 'เป็นซองใส', sub: 'ของปลอมเป็นซองขาวตัวหนังสือเขียว', ring: [48, 17, 27, 79], sides: [[26, 16, 22, 82], [48, 15, 27, 82]] },
  { short: 'แผงยา', img: 'blister-emboss', title: 'แผงของแท้', em: 'ปั๊มนูนวันหมดอายุ', sub: 'ลูบแล้วรู้สึกได้', ring: [58, 78, 36, 15], sides: [[0, 0, 47, 100], [51, 0, 49, 100]] },
  { short: 'กล่องส่ง', img: 'parcel-compare', title: 'ของแท้ส่งด้วย', em: 'กล่อง HOPEFUL', sub: 'ได้ซองไปรษณีย์ธรรมดา ให้เช็กกับผู้ขายทันที', after: 'เท่านั้น', ring: [51, 20, 44, 58], sides: [[0, 0, 49, 100], [51, 0, 49, 100]] },
] as { short: string; img?: string; fda?: boolean; title: string; em: string; sub: string; after?: string; ring?: [number, number, number, number]; sides?: [number, number, number, number][] }[];
// ring = กรอบชี้จุดที่ต่างบนฝั่งของแท้ [ซ้าย, บน, กว้าง, สูง] เป็น % ของรูป
// sides = กรอบของชิ้นฝั่งของปลอม / ของแท้ ในรูป (ปุ่ม ของปลอม/ของแท้ ในหน้าซูมจะซูมให้พอดีกรอบนี้)
// ขั้นตรวจเลข อย. ด้วยตัวเอง (ช่องทางจากเว็บ อย.: oryor.com, แอป ORYOR Smart, LINE @FDAthai, สายด่วน 1556)
export const fdaVerify = {
  steps: ['เปิดหน้าตรวจเลขผลิตภัณฑ์ของ อย.', 'วางเลข อย. ที่คัดลอกไว้ แล้วกดค้นหา', 'ดูว่าชื่อสินค้าและผู้ผลิตตรงกับบนกล่อง'],
  other: 'หรือแอดไลน์ @FDAthai · โทรสายด่วน อย. 1556',
};
export const oryorCheckUrl = 'https://oryor.com/check-product-serial';

// เทียบไขมันในน้ำมันที่ใช้ทำอาหาร (FatCompare) · เลื่อนจอแล้วกราฟเปลี่ยนเอง แตะชื่อน้ำมันเพื่อข้ามไปได้
// ตัวเลข = กรัมต่อน้ำมัน 100 กรัม จาก USDA FoodData Central (SR Legacy) · sat = ไขมันอิ่มตัว, mono = ไม่อิ่มตัวเชิงเดี่ยว, poly = ไม่อิ่มตัวเชิงซ้อน
// in: true = มีในแคปซูล BetaOil · ห้ามเขียนผลต่อร่างกาย (กฎ อย.) เขียนได้แค่ข้อเท็จจริงของส่วนประกอบ
export const fatOils = [
  { key: 'lard', name: 'น้ำมันหมู', short: 'หมู', sat: 39.2, mono: 45.1, poly: 11.2, note: 'ไขมันจากสัตว์ ที่ใช้ทอดผัดกันมานาน' },
  { key: 'palm', name: 'น้ำมันปาล์ม', short: 'ปาล์ม', sat: 49.3, mono: 37.0, poly: 9.3, note: 'น้ำมันที่ใช้ทอดกันมากที่สุดในครัวไทย' },
  { key: 'coconut', name: 'น้ำมันมะพร้าว', short: 'มะพร้าว', sat: 82.5, mono: 6.3, poly: 1.7, note: 'ไขมันอิ่มตัวสูงที่สุดในกลุ่มนี้' },
  { key: 'ricebran', name: 'น้ำมันรำข้าว', short: 'รำข้าว', sat: 19.7, mono: 39.3, poly: 35.0, note: 'ได้จากรำ เปลือกชั้นในของเมล็ดข้าว', in: true },
  { key: 'olive', name: 'น้ำมันมะกอก', short: 'มะกอก', sat: 13.8, mono: 73.0, poly: 10.5, note: 'บีบจากผลมะกอก ไม่ใช้สารเคมี', in: true },
  { key: 'canola', name: 'น้ำมันคาโนลา', short: 'คาโนลา', sat: 7.4, mono: 63.3, poly: 28.1, note: 'ไขมันอิ่มตัวน้อยที่สุดในกลุ่มนี้', in: true },
] as { key: string; name: string; short: string; sat: number; mono: number; poly: number; note: string; in?: boolean }[];

// ช่องสุดท้าย: น้ำมัน 3 ชนิดในแคปซูล BetaOil เฉลี่ยตามปริมาณบนฉลาก (คาโนลา 200 + มะกอก 200 + รำข้าว 109 มก.)
// เป็นค่าคำนวณจากตัวเลขด้านบน ไม่ใช่ผลแล็บของสินค้า (เขียนบอกไว้ใต้กราฟแล้ว)
export const fatBlend = (() => {
  const mix: [string, number][] = [['canola', 200], ['olive', 200], ['ricebran', 109]];
  const tot = mix.reduce((s, [, mg]) => s + mg, 0);
  const avg = (f: 'sat' | 'mono' | 'poly') => Math.round(mix.reduce((s, [k, mg]) => s + fatOils.find((o) => o.key === k)![f] * mg, 0) / tot * 10) / 10;
  return { key: 'betaoil', name: 'BetaOil', short: 'BetaOil', sat: avg('sat'), mono: avg('mono'), poly: avg('poly'), note: 'รวมคาโนลา มะกอก และรำข้าว ไว้ใน 1 แคปซูล', in: true, mg: tot };
})();

export const fatCopy = {
  kicker: 'แตะเทียบได้เลย',
  title: 'น้ำมันในครัว มีไขมันอิ่มตัว',
  em: 'ต่างกันแค่ไหน',
  hint: 'แตะชื่อน้ำมัน หรือปัดการ์ดซ้ายขวา เพื่อเทียบ',
  cta: 'เลือกชุด BetaOil',
  source: 'ข้อมูล: USDA FoodData Central (กรัมต่อน้ำมัน 100 กรัม) · ค่าของ BetaOil คำนวณจากปริมาณน้ำมันบนฉลาก ไม่ใช่ผลวิเคราะห์ของสินค้า',
};

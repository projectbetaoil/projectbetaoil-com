// ข้อมูลกลางของแบรนด์: แก้ที่นี่ที่เดียว แล้วทุกหน้า + schema จะตรงกัน
// ค่าที่ขึ้นต้นด้วย "รอ" หรือ TODO = ยังไม่ได้ยืนยัน ต้องได้จากทีมก่อนเปิดเว็บจริง

export const SITE_URL = 'https://www.betaoil.com'; // TODO: ยืนยันโดเมนจริง

export const brand = {
  name: 'BetaOil',
  nameTh: 'เบต้าออยล์',
  tagline: 'ซอฟต์เจลน้ำมันพืช 3 ชนิด กับสารสกัดจากข้าว',
  // เว็บนี้เป็นเว็บตัวแทนจำหน่าย ไม่ใช่เว็บเจ้าของแบรนด์: ข้อมูลสินค้า (ส่วนผสม เลข อย.) เป็นของสินค้าจริง ส่วน store คือร้านเรา
  logo: '/brand/logo.svg',
  // TODO: ข้อมูลบริษัทผู้จำหน่าย (เรา) (ชื่อจดทะเบียน เลขนิติบุคคล ที่อยู่ เบอร์)
  company: {
    legalName: 'บริษัท รีไลฟ์ โซลูชั่นส์ จำกัด',
    taxId: 'รอข้อมูล',
    address: 'รอข้อมูล: ที่อยู่บริษัท',
    phone: 'รอข้อมูล',
    email: 'รอข้อมูล',
  },
  line: { id: '@betaoil', url: 'https://line.me/R/ti/p/@betaoil' }, // TODO: LINE OA จริง
  sameAs: [] as string[], // TODO: Facebook, LINE OA, TikTok, Shopee, Lazada
};

// ร้านของเรา (ผู้ขาย) ใช้เป็น Organization ใน schema และเป็น seller ของ Offer
export const store = {
  name: 'Relife Solution',
  role: 'ตัวแทนจำหน่ายผลิตภัณฑ์ BetaOil',
  legalName: 'บริษัท รีไลฟ์ โซลูชั่นส์ จำกัด',
  dealerId: 'VIP0083',
  logo: '/images/d/relife-logo.webp',
  // ลิงก์ตรวจรหัสตัวแทนบนเว็บผู้จัดจำหน่าย (ปุ่ม "ตรวจรหัสกับโฮปฟูล" ในดีไซน์) TODO: ขอลิงก์จริง
  dealerCheckUrl: null as string | null,
  // คลิปยืนยันตัวแทน (การ์ดวิดีโอข้างบัตรตัวแทนบนหน้าแรก) ใส่ลิงก์ YouTube/TikTok เมื่อได้ไฟล์ แล้วรูปจะกดเล่นได้ TODO: รอคลิป
  dealerVideoUrl: null as string | null,
  // ทะเบียนตัวแทนของโฮปฟูล (เจ้าของแบรนด์): ช่องเช็กบนหน้าแรกมีปุ่มเปิดหน้าทะเบียนตามรหัส/ลิงก์ที่ลูกค้าพิมพ์
  // (โฮปฟูลไม่มี API สาธารณะ จึงยังดึงผลมาแสดงในเว็บเราไม่ได้ ถ้าได้ API ค่อยเปลี่ยนเป็นดึงสด)
  hopeful: { agentUrl: 'https://hopeful.co.th/verify-agent/', pageUrl: 'https://hopeful.co.th/verify-page?q=' },
  // ช่องทางทางการของร้านเรา ใช้ตรวจ "ลิงก์เพจที่กำลังคุยอยู่" ในช่องเช็กตัวแทน (match = ลิงก์/ไอดีที่นับว่าตรง ไม่สนตัวพิมพ์ https:// www.)
  // TODO: ใส่ Facebook / TikTok / Shopee ของร้านเมื่อได้ลิงก์จริง และยืนยัน LINE OA
  channels: [
    { kind: 'website', label: 'เว็บไซต์', name: new URL(SITE_URL).host, url: SITE_URL, match: [new URL(SITE_URL).host] },
    { kind: 'line', label: 'LINE OA', name: brand.line.id, url: brand.line.url, match: [brand.line.id, brand.line.url] },
  ] as { kind: string; label: string; name: string; url: string; match: string[] }[],
  // ชื่อผู้ถือบัตร/หนังสือแต่งตั้ง: ในดีไซน์ชื่อไม่ตรงกับรูปบัตรเดิม รอยืนยัน
  appointment: { year: '2569', period: '1 มกราคม – 31 ธันวาคม 2569', holder: null as string | null, letterNo: null as string | null },
  // ประกาศจากผู้จัดจำหน่ายว่าเราเป็นตัวแทนที่ถูกต้อง (มีรูปบุคคลและเบอร์โทร: รอเจ้าของอนุมัติก่อนขึ้นรูป)
  dealerProof: 'มีประกาศยืนยันจากผู้จัดจำหน่ายว่า บริษัท รีไลฟ์ โซลูชั่นส์ จำกัด เป็นตัวแทนจำหน่ายที่ถูกต้อง',
};

// รางวัล: ตรวจจากใบรางวัลต้นฉบับใน Google Drive (18 ธ.ค. 2569) รายละเอียดเต็ม + รูปเหรียญ: src/data/awards.ts
// ห้ามเขียนว่ารางวัลนี้ทำให้สินค้าลดความดัน/ลดไขมัน: บอกแค่ชื่อรางวัลและเวที
export const awards = [
  { name: 'เหรียญทอง', event: 'All American DAVINCI International Innovation and Invention Expo (สหรัฐอเมริกา)', detail: 'รางวัลด้านนวัตกรรม สำหรับผลงานวิจัยของ วว. และโฮปฟูล', year: '2023' as string | null },
  { name: 'เหรียญเงิน', event: 'Geneva International Exhibition of Inventions (สวิตเซอร์แลนด์)', detail: 'รางวัลด้านนวัตกรรม สำหรับงานวิจัยเปปไทด์จากรำข้าว ซึ่งเป็นวัตถุดิบในสูตร', year: '2023' as string | null },
  { name: 'รางวัลพิเศษ', event: 'Association of Polish Inventors and Rationalizers (มอบในงานที่เจนีวา)', detail: 'รางวัลพิเศษด้านนวัตกรรม', year: '2023' as string | null },
  { name: 'เหรียญเงิน', event: 'Silicon Valley International Invention Festival (สหรัฐอเมริกา)', detail: 'รางวัลด้านนวัตกรรม มอบให้บริษัท โฮปฟูล จำกัด', year: '2025' as string | null },
];

// ผลตรวจจากห้องแล็บรัฐ (รายงานฉบับเต็มห้ามทำสำเนาโดยไม่ได้รับอนุญาต จึงสรุปเป็นข้อความ ไม่ขึ้นรูปสแกน)
export const labReport = {
  lab: 'สำนักคุณภาพและความปลอดภัยอาหาร กรมวิทยาศาสตร์การแพทย์',
  accreditation: 'ห้องแล็บได้มาตรฐาน ISO/IEC 17025:2017',
  reportNo: 'R68050700196',
  lot: 'BT0039-02',
  issued: '7 พฤษภาคม 2568',
  results: [
    { item: 'ตะกั่ว', plain: 'โลหะหนัก', result: 'ไม่พบ' },
    { item: 'แคดเมียม', plain: 'โลหะหนัก', result: 'ไม่พบ' },
    { item: 'สารหนู (ทั้งหมด)', plain: 'โลหะหนัก', result: 'ไม่พบ' },
    { item: 'ปรอท (ทั้งหมด)', plain: 'โลหะหนัก', result: 'น้อยกว่า 0.009 มก./กก. (ต่ำกว่าค่าที่เครื่องวัดได้)' },
    { item: 'อี. โคไล (E. coli)', plain: 'เชื้อแบคทีเรีย', result: 'น้อยกว่า 3 MPN/กรัม' },
    { item: 'ซาลโมเนลลา (Salmonella)', plain: 'เชื้อแบคทีเรีย', result: 'ไม่พบ' },
    { item: 'สแตฟิโลค็อกคัส ออเรียส (S. aureus)', plain: 'เชื้อแบคทีเรีย', result: 'ไม่พบ' },
    { item: 'คลอสตริเดียม (Clostridium)', plain: 'เชื้อแบคทีเรีย', result: 'ไม่พบ' },
  ],
};

// ลิงก์ตรวจเลข อย. ด้วยตัวเอง (ปุ่ม "เช็คผ่านเว็บไซต์ด้วยตัวเอง") TODO: ยืนยันลิงก์หน้าค้นหาของ อย.
export const fdaCheckUrl = null as string | null;

// ผลค้นเลข อย. จากหน้าตรวจเลขผลิตภัณฑ์ของ อย. (oryor.com/check-product-serial) คัดลอกตามที่ระบบ อย. แสดง
// รูปหน้าจอผลค้น: public/images/design/fda/oryor-result.* (ไม่รวมแถวที่อยู่/เบอร์โทรผู้ผลิต)
// ตรวจซ้ำเป็นระยะ แล้วแก้ checkedAt + ถ่ายรูปใหม่ ถ้าสถานะเปลี่ยนต้องแก้ทันที
export const fdaRecord = {
  number: '13-1-01566-5-0001',
  status: 'สถานะผลิตภัณฑ์ (คงอยู่) · สถานะสถานที่ (คงอยู่)',
  statusShort: 'คงอยู่',
  type: 'อาหาร (สบ.5/สบ.7)',
  nameTh: 'ผลิตภัณฑ์เสริมอาหาร เบต้า ออยล์',
  nameEn: 'Beta Oil Dietary Supplement Product',
  licensee: 'บริษัท โอดี อินโนวาคอสเม็กซ์ จำกัด',
  checkedAt: '16 ธันวาคม 2569',
  source: 'oryor.com (สำนักงานคณะกรรมการอาหารและยา)',
};

export const product = {
  slug: 'beta-oil',
  name: 'BetaOil ผลิตภัณฑ์เสริมอาหาร เบต้าออยล์',
  shortName: 'BetaOil',
  fdaNumber: '13-1-01566-5-0001',
  adLicense: 'รอข้อมูล: เลขที่ใบอนุญาตโฆษณา (ฆอ.)',
  packSize: '10 แคปซูล x 800 มก. (น้ำหนักสุทธิ 8 กรัม)',
  dosage: 'รับประทานวันละ 1 แคปซูล ดื่มน้ำตามมากๆ',
  storage: 'เก็บในที่แห้ง หลีกเลี่ยงแสงแดดและความชื้น อายุการเก็บ 2 ปีนับจากวันผลิต ที่อุณหภูมิ 25 องศาเซลเซียส',
  gtin13: '8859504697351',
  origin: 'ผลิตในประเทศไทย',
  manufacturer: { name: 'บริษัท โอดี อินโนวาคอสเม็กซ์ จำกัด', en: 'OD INNOVACOSMEX CO., LTD.', address: '11/7 หมู่ที่ 5 ตำบลบึงชำอ้อ อำเภอหนองเสือ จังหวัดปทุมธานี 12170' },
  certifications: [
    { name: 'ฮาลาล', detail: 'กอท.ฮล. 10 5880 001 05 67' },
    { name: 'ISO 9001:2015', detail: 'โรงงานผู้ผลิต' },
    { name: 'HACCP', detail: 'โรงงานผู้ผลิต' },
    { name: 'GHP', detail: 'โรงงานผู้ผลิต' },
  ],
  // ตัวเลือกแพ็ก ใช้ทั้งหน้า ตะกร้า และ Offer schema
  // ⚠ ราคาที่ใช้คิดเงินจริงอยู่ในฐานข้อมูล (Supabase > product_packages) ถ้าแก้ราคา ต้องแก้ทั้ง 2 ที่ให้ตรงกัน
  //   (ถ้าไม่ตรง หน้าชำระเงินจะใช้ราคาจากฐานข้อมูลและแจ้งลูกค้า)
  // ราคาปกติตามฉลาก 1,290 (compareAt) จากไฟล์ดีไซน์
  // sold = ยอดขายจริงของชุดนั้น (ในดีไซน์เป็นตัวอย่าง 7,818 ทุกชุด จึงยังไม่แสดง)
  packs: [
    { id: '1', label: 'ชุดทดลอง 1 กล่อง', boxes: 1, price: 690 as number | null, compareAt: 1290 as number | null, sold: null as number | null, image: null as string | null },
    { id: '4', label: 'ชุดทดลอง 4 กล่อง', boxes: 4, price: 1790 as number | null, compareAt: null as number | null, sold: null as number | null, image: 'pack4' as string | null },
    { id: '8', label: 'ชุดทดลอง 8 กล่อง', boxes: 8, price: 3290 as number | null, compareAt: null as number | null, sold: null as number | null, image: 'pack8' as string | null },
    { id: '15', label: 'ชุดทดลอง 15 กล่อง', boxes: 15, price: 5690 as number | null, compareAt: null as number | null, sold: null as number | null, image: 'pack15' as string | null },
    { id: '24', label: 'ชุดทดลอง 24 กล่อง', boxes: 24, price: 8290 as number | null, compareAt: null as number | null, sold: null as number | null, image: 'pack24' as string | null },
  ],
  // ข้อความบังคับตามประกาศ อย. สำหรับผลิตภัณฑ์เสริมอาหาร
  warnings: [
    'ควรกินอาหารหลากหลาย ครบ 5 หมู่ ในสัดส่วนที่เหมาะสมเป็นประจำ',
    'ไม่มีผลในการป้องกันหรือรักษาโรค',
    'คำเตือน: เด็กและสตรีมีครรภ์ไม่ควรรับประทาน',
    'ผู้มีโรคประจำตัวหรือใช้ยาเป็นประจำ ควรปรึกษาแพทย์หรือเภสัชกรก่อนรับประทาน (คำแนะนำเพิ่มเติมของร้าน ไม่ได้อยู่บนฉลาก)',
  ],
};

export const nav = [
  { href: '/products/beta-oil/', label: 'เลือกสินค้า' },
  { href: '/articles/', label: 'บทความ' },
  { href: '/reviews/', label: 'เสียงจากลูกค้า' },
  { href: '/certifications/', label: 'รางวัลและงานวิจัย' },
  { href: '/faq/', label: 'ช่วยเหลือ' },
  { href: '/about/', label: 'เกี่ยวกับเรา' },
];

// ท้ายเว็บ: ลิงก์แบ่งเป็นกลุ่มมีหัวข้อ (มือถือพับเป็นหัวข้อแตะเปิด คอมกางเป็นคอลัมน์)
export const footerGroups = [
  { title: 'ช่วยเหลือ', links: [
    { href: '/orders/', label: 'ติดตามคำสั่งซื้อ' },
    { href: '/faq/', label: 'คำถามที่พบบ่อย' },
    { href: '/shipping/', label: 'การจัดส่ง' },
    { href: '/returns/', label: 'การคืนสินค้า' },
    { href: '/contact/', label: 'ติดต่อเรา' },
  ] },
  { title: 'เกี่ยวกับร้าน', links: [
    { href: '/about/', label: 'ตรวจสอบตัวแทน' },
    { href: '/certifications/', label: 'รางวัล งานวิจัย และมาตรฐาน' },
    { href: '/ingredients/', label: 'ส่วนผสม' },
    { href: '/editorial-policy/', label: 'นโยบายบรรณาธิการ' },
    { href: '/privacy/', label: 'ความเป็นส่วนตัว (PDPA)' },
  ] },
];

// แชตบอตของทีม (ใส่ค่าเมื่อได้โค้ดฝังจากทีมแชตบอต)
// load: 'click' = โหลดเมื่อกดปุ่ม (เร็วที่สุด) | 'interaction' = โหลดหลังผู้ใช้เริ่มเลื่อน/แตะ และเครื่องว่าง
// ⚠ ความปลอดภัย: ต้องเพิ่มโดเมนของสคริปต์แชตใน security.csp ของ astro.config.mjs (script-src/connect-src/frame-src) ไม่งั้นเบราว์เซอร์จะบล็อก
// ⚠ บอตต้องไม่ตอบว่าสินค้ารักษา/ป้องกันโรค (กฎโฆษณา อย.) ให้ทีมแชตบอตตั้งกติกานี้ไว้
// จุดเข้าแชตบนเว็บ (ทุกจุดเรียก openChat ใน src/lib/chat.ts ตัวเดียวกัน):
//   1) ปุ่มลอยมุมขวาล่าง (ChatSlot) เป็นแคปซูล "รูปผู้ช่วย + ป้าย" ตอนเลื่อนลงหดเหลือวงกลม เลื่อนขึ้นกางออก
//   2) การ์ดทักทายเด้งครั้งเดียวต่อการเข้าเว็บ (หลัง greetAfter วินาที หรือเลื่อนลงไป 1 ใน 3 ของหน้า) มีปุ่มคำถามสำเร็จรูป chips
//      หุบเองหลัง 6 วินาที หรือทันทีที่ลูกค้าเลื่อนอ่านต่อ เหลือจุดแดงบนปุ่ม · กดปิดแล้วไม่เด้งอีก 3 วัน
//   3) ปุ่มซ้ายของแถบซื้อล่างจอ: มีบอตแล้ว = "ถามผู้ช่วย" (แทนปุ่มทัก LINE) · ตอนแถบซื้อโผล่ ปุ่มลอยหลบไป จะได้มีจุดแชตจุดเดียว ไม่รก
//   4) ช่องพิมพ์ถามใต้คำถามที่พบบ่อย (ChatAsk) พิมพ์แล้วส่งเข้าแชตเลย
// ยังไม่มีบอต: ทุกจุดพาไป LINE และใส่คำถามที่ลูกค้าเลือก/พิมพ์ไว้ในช่องข้อความให้ (ลูกค้ากดส่งเอง)
export const chat = {
  scriptUrl: null as string | null, // เช่น 'https://widget.example.com/embed.js'
  attrs: {} as Record<string, string>, // data-* ที่โค้ดฝังต้องการ เช่น { 'data-bot-id': 'xxx' }
  load: 'click' as 'click' | 'interaction',
  // ⚠ หน้าต่างแชตของบอตต้องมีปุ่ม "คุยกับแอดมินทาง LINE" (ลิงก์ brand.line.url) ให้ลูกค้าที่อยากคุยกับคนจริง
  // ฟังก์ชันของวิดเจ็ตที่เปิดหน้าต่างแชต (ชื่อเต็มบน window เช่น 'BetaChat.open') รับคำถามแรกเป็นข้อความ (อาจว่าง)
  // ใส่แล้ว: ปุ่มของเว็บเราเป็นตัวเปิดแชตตลอด ให้ทีมแชตบอตปิดปุ่มลอยของวิดเจ็ตเอง (ไม่ให้มีสองปุ่ม)
  // ไม่ใส่ (null): กดครั้งแรกโหลดวิดเจ็ต แล้วปุ่มของเว็บหายไป ใช้ปุ่มของวิดเจ็ตแทน (คำถามสำเร็จรูปส่งต่อไม่ได้)
  // ทุกครั้งที่เปิดแชต เว็บยิงอีเวนต์ 'betaoil:chat-open' (detail: { question }) ที่ window ด้วย ทีมแชตบอตจะดักฟังแทนก็ได้
  openFn: null as string | null,
  name: 'ผู้ช่วย BetaOil', // ชื่อผู้ช่วยบนการ์ดทักทาย
  label: 'ปรึกษาผู้เชี่ยวชาญฟรี', // ป้ายบนปุ่มลอย (และชื่อปุ่มสำหรับโปรแกรมอ่านจอ)
  barLabel: 'ถามผู้ช่วย', // ปุ่มซ้ายของแถบซื้อ (ใช้เมื่อมีบอตแล้ว)
  status: 'ตอบทันที 24 ชม.', // ใต้ชื่อผู้ช่วย (เมื่อมีบอต)
  greet: 'สวัสดีค่ะ สงสัยเรื่อง BetaOil ถามได้เลย ตอบทันทีค่ะ',
  // ยังไม่มีบอต (พาไป LINE)
  statusLine: 'ทีมงานตอบทาง LINE',
  greetLine: 'สวัสดีค่ะ สงสัยเรื่อง BetaOil ทักถามทีมงานทาง LINE ได้เลยค่ะ',
  // คำถามสำเร็จรูป: ห้ามเป็นเรื่องรักษา/ป้องกันโรค (กฎ อย.)
  chips: ['ทานยังไงดี', 'ชุดไหนคุ้มที่สุด', 'เช็กของแท้ยังไง', 'ส่งกี่วันถึง'],
  // ลิงก์ไปคุยกับคนจริงทาง LINE (ใต้คำถามสำเร็จรูปบนการ์ดทักทาย เมื่อมีบอต) · แถบซื้อไม่มีปุ่ม LINE แล้ว ให้ทีมแชตบอตใส่ปุ่มนี้ในหน้าต่างแชตด้วย
  lineHandoff: 'คุยกับแอดมินทาง LINE',
  greetAfter: 10, // วินาที (0 = ไม่เด้งการ์ดทักทาย)
  askTitle: 'ไม่เจอคำตอบที่หา?',
  askHint: 'พิมพ์คำถามของคุณ',
  askPlaceholder: 'เช่น ทานวันละกี่เม็ด',
  askSend: 'ถาม',
};

// ระบบสั่งซื้อ
// ค่าทั้งหมดในนี้เปิดเผยได้ (อยู่ในหน้าเว็บ) ห้ามใส่ secret key ของ Supabase หรือ payment gateway ที่นี่เด็ดขาด
export const shop = {
  // ระบบรับชำระเงิน/บันทึกออเดอร์ (backend) ยังไม่เปิด: ระหว่างนี้ปุ่มยืนยันจะส่งสรุปออเดอร์เข้า LINE ร้าน
  // ตารางออเดอร์เตรียมไว้แล้วใน Supabase (supabase/migrations/20261217080000_orders.sql)
  ordersLive: false,
  // โค้ดส่วนลด: false = ยังไม่มีระบบตรวจโค้ด ลูกค้ากรอกได้ แล้วร้านตรวจ/หักให้ตอนยืนยันยอดทาง LINE
  // true = ตรวจผ่าน Supabase check_promo (ร่างอยู่ที่ supabase/drafts/promotions.sql) ห้ามใส่รายการโค้ดในหน้าเว็บ
  promoLive: false,
  // ค่าส่ง (แสดงในตะกร้า) null = ยังไม่กำหนด หน้าเว็บจะเขียนว่า "ร้านแจ้งยืนยัน" TODO: รอร้านกำหนด
  // ⚠ เมื่อเปิดระบบออเดอร์ ค่าที่ใช้คิดเงินจริงอยู่ใน Supabase > shop_settings ต้องตรงกัน
  shippingFee: null as number | null,
  freeShippingMin: null as number | null,
  codFee: 0,
  // เวอร์ชันนโยบายความเป็นส่วนตัวที่ลูกค้ากดยอมรับ (เปลี่ยนทุกครั้งที่แก้หน้า /privacy/)
  pdpaVersion: '2026-12-17',
  maxQty: 20,
};

// รางวัลและงานวิจัย: คัดจากเอกสารต้นฉบับในโฟลเดอร์ Google Drive ของเจ้าของ (ใบประกาศ/ประกาศนียบัตร/หนังสือ วว.) ตรวจ 18 ธ.ค. 2569
// ⚠ กฎ อย.: บอกได้แค่ "ชื่อรางวัล ผู้มอบ เวที ปี" ห้ามยกชื่อผลงานบนใบรางวัลมาใส่ (บนใบเขียนว่า "Antihypertension Agent…"
//   / "Anti hypertension and cholesterol agent…" ซึ่งเป็นการอ้างสรรพคุณรักษาโรค) และห้ามสรุปผลทดลองในสัตว์ (ความดัน/ไขมัน) เป็นประโยชน์ของสินค้า
// ⚠ ห้ามใช้รูปใบประกาศที่อ่านชื่อผลงานได้ ใช้แค่รูปเหรียญ (public/images/design/awards/ สร้างด้วย scripts/awards-medals.mjs)
export type Medal = 'gold' | 'silver' | 'special';
export interface Award {
  id: string;
  img: string;          // ชื่อไฟล์ใน /images/design/awards/
  tone: Medal;
  medal: [string, string];       // [ไทย, อังกฤษ]
  event: [string, string];
  short: [string, string];       // ชื่อเวทีแบบสั้นสำหรับป้าย
  by: [string, string];          // ผู้มอบ/ผู้จัด
  place: [string, string];
  date: [string, string];        // ตามที่พิมพ์บนใบรางวัล
  year: number;
  to: [string, string];          // ผู้รับตามใบรางวัล
}

export const awardList: Award[] = [
  {
    id: 'davinci', img: 'davinci', tone: 'gold', year: 2023,
    medal: ['เหรียญทอง', 'Gold Medal'],
    event: ['The 4th All American DAVINCI International Innovation and Invention Expo', 'The 4th All American DAVINCI International Innovation and Invention Expo'],
    short: ['DAVINCI Expo', 'DAVINCI Expo'],
    by: ['คณะกรรมการ DAVINCI Expo ร่วมกับ IAIA', 'DAVINCI Expo jury with IAIA'],
    place: ['สหรัฐอเมริกา', 'USA'],
    date: ['2023', '2023'],
    to: ['วว. และ บริษัท โฮปฟูล จำกัด', 'TISTR and Hopeful Co., Ltd.'],
  },
  {
    id: 'geneva', img: 'geneva', tone: 'silver', year: 2023,
    medal: ['เหรียญเงิน', 'Silver Medal'],
    event: ['Salon International des Inventions de Genève', 'Geneva International Exhibition of Inventions'],
    short: ['Inventions Geneva', 'Inventions Geneva'],
    by: ['คณะกรรมการนานาชาติ งานนิทรรศการสิ่งประดิษฐ์นานาชาติ เจนีวา', 'International Jury, Geneva Inventions'],
    place: ['เจนีวา สวิตเซอร์แลนด์', 'Geneva, Switzerland'],
    date: ['28 เม.ย. 2566', '28 April 2023'],
    to: ['ทีมผู้ประดิษฐ์', 'The inventor team'],
  },
  {
    id: 'spwir', img: 'spwir', tone: 'special', year: 2023,
    medal: ['รางวัลพิเศษ', 'Special Award'],
    event: ['มอบในงาน Geneva International Exhibition of Inventions', 'Presented at the Geneva International Exhibition of Inventions'],
    short: ['Polish Inventors', 'Polish Inventors'],
    by: ['สมาคมนักประดิษฐ์โปแลนด์ (SPWiR)', 'Association of Polish Inventors and Rationalizers'],
    place: ['เจนีวา สวิตเซอร์แลนด์', 'Geneva, Switzerland'],
    date: ['26–30 เม.ย. 2566', '26–30 April 2023'],
    to: ['วว. และ บริษัท โฮปฟูล จำกัด', 'TISTR and Hopeful Co., Ltd.'],
  },
  {
    id: 'sviif', img: 'sviif', tone: 'silver', year: 2025,
    medal: ['เหรียญเงิน', 'Silver Medal'],
    event: ['Silicon Valley International Invention Festival (SVIIF 2025)', 'Silicon Valley International Invention Festival (SVIIF 2025)'],
    short: ['Silicon Valley', 'Silicon Valley'],
    by: ['คณะกรรมการ SVIIF จัดโดย IFIA', 'SVIIF jury, organized by IFIA'],
    place: ['ซานตาคลารา แคลิฟอร์เนีย สหรัฐอเมริกา', 'Santa Clara, California, USA'],
    date: ['9 ส.ค. 2568', '9 August 2025'],
    to: ['บริษัท โฮปฟูล จำกัด', 'Hopeful Co., Ltd.'],
  },
];

// ใบเกียรติบัตร (ไม่ใช่เหรียญ) จาก วช. สำหรับการไปร่วมเวที SVIIF 2025
export const nrct = {
  title: ['ใบเกียรติบัตร (Certificate of Appreciation)', 'Certificate of Appreciation'],
  by: ['กระทรวงการอุดมศึกษา วิทยาศาสตร์ วิจัยและนวัตกรรม โดย สำนักงานการวิจัยแห่งชาติ (วช.)', 'Ministry of Higher Education, Science, Research and Innovation, by the National Research Council of Thailand (NRCT)'],
  for: ['ผลงานของทีมนักวิจัย วว. ที่ร่วมเวที SVIIF 2025', 'The TISTR research team\'s entry at SVIIF 2025'],
  year: 2025,
};

// งานวิจัย: ข้อเท็จจริงจากหนังสือ วว. (28 พ.ย. 2565) และรายงานผลตรวจ กรมวิทยาศาสตร์การแพทย์
// ⚠ ไม่ใส่ชื่อโครงการเต็ม (มีคำว่า "ลดความเสี่ยงโรคหัวใจ…ความดันโลหิตสูง") และไม่ใส่ผลทดลองในหนู
export const research = {
  partner: ['สถาบันวิจัยวิทยาศาสตร์และเทคโนโลยีแห่งประเทศไทย (วว.)', 'Thailand Institute of Scientific and Technological Research (TISTR)'],
  unit: ['ศูนย์เชี่ยวชาญนวัตกรรมผลิตภัณฑ์สมุนไพร วว.', 'TISTR Expert Centre of Innovative Herbal Products'],
  what: ['ถ่ายทอดเทคโนโลยีการผลิตสารสกัดเปปไทด์ไฮโดรไลเซทจากข้าว', 'Transfer of production technology for rice peptide hydrolysate extract'],
  to: ['บริษัท โฮปฟูล จำกัด', 'Hopeful Co., Ltd.'],
  date: ['28 พฤศจิกายน 2565', '28 November 2022'],
  source: ['รำข้าวหอมมะลิ 105 และข้าวสีนิล', 'Bran of Hom Mali 105 rice and Riceberry rice'],
};

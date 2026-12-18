// ลูกโลกรีวิว (ต้นฉบับจากเว็บแยก betaoil-review-globe.vercel.app ย้ายมาอยู่ในเว็บเรา 17 ธ.ค. 2569)
// - รายชื่อ เรื่องเล่า พิกัด อยู่ที่ reviewGlobe.json (1 บรรทัด = 1 คน) รูปอยู่ที่ public/images/reviews/<id>.webp และ pin/<id>.webp
// - เพิ่มคน: เพิ่มบรรทัดใน json + วางรูป 2 ไฟล์ (รูปใหญ่กว้าง ≤ 760px, รูปหมุด 104×104) ชื่อตาม id
// - nophoto: true = ยังไม่มีรูปจริง (ใช้รูปตัวอักษร "รอรูป" ไปก่อน) จะเรียงไว้ท้าย
import cases from './reviewGlobe.json';

export interface ReviewCase {
  id: string; name: string; province: string; lng: number; lat: number;
  condition?: string; group?: string; age?: string; job?: string;
  headline?: string; before?: string; after?: string; quote?: string; tags?: string[];
  ar?: number; pos?: string; nophoto?: boolean; w?: number; h?: number;
}

/**
 * สวิตช์เนื้อหาเรื่องสุขภาพ
 * true  = โชว์ชื่อโรค ปุ่มกรองตามอาการ และเรื่องก่อน-หลังทานแบบเต็ม (ตามที่เจ้าของเว็บเลือก 17 ธ.ค. 2569)
 * false = โชว์แค่รูป ชื่อ จังหวัด อายุ และคำพูด ปุ่มกรองเปลี่ยนเป็นแยกตามภาค (ปลอดภัยกว่าตามกฎโฆษณา อย. ดู README ข้อ "กฎเนื้อหา")
 */
export const SHOW_HEALTH_STORIES = false; // ปิดไว้ก่อน (อนุมัติ 18 ธ.ค. 2569) จนกว่าเนื้อหาสุขภาพจะผ่านการตรวจตามกฎโฆษณา อย.

export const reviewCases = cases as ReviewCase[];

// ชื่อจังหวัดภาษาอังกฤษ ให้ตรงกับ name ใน public/data/globe-th.json (ใช้ระบายสีจังหวัดที่มีรีวิว)
export const provinceEn: Record<string, string> = {
  'นนทบุรี': 'Nonthaburi', 'ปทุมธานี': 'Pathum Thani', 'กรุงเทพฯ': 'Bangkok Metropolis', 'ระยอง': 'Rayong', 'กาญจนบุรี': 'Kanchanaburi',
  'ชลบุรี': 'Chon Buri', 'สุพรรณบุรี': 'Suphan Buri', 'นครราชสีมา': 'Nakhon Ratchasima', 'ขอนแก่น': 'Khon Kaen', 'นครสวรรค์': 'Nakhon Sawan',
  'สระบุรี': 'Saraburi', 'พระนครศรีอยุธยา': 'Phra Nakhon Si Ayutthaya', 'สุโขทัย': 'Sukhothai', 'เพชรบูรณ์': 'Phetchabun', 'ปราจีนบุรี': 'Prachin Buri',
  'สุราษฎร์ธานี': 'Surat Thani', 'ประจวบคีรีขันธ์': 'Prachuap Khiri Khan', 'ราชบุรี': 'Ratchaburi', 'ร้อยเอ็ด': 'Roi Et', 'สกลนคร': 'Sakon Nakhon',
  'กาฬสินธุ์': 'Kalasin', 'เชียงราย': 'Chiang Rai', 'แม่ฮ่องสอน': 'Mae Hong Son', 'เชียงใหม่': 'Chiang Mai', 'สงขลา': 'Songkhla', 'พิจิตร': 'Phichit',
  'อุบลราชธานี': 'Ubon Ratchathani', 'ภูเก็ต': 'Phuket', 'อุดรธานี': 'Udon Thani', 'พัทลุง': 'Phatthalung', 'ตรัง': 'Trang',
};

// ภาค (ใช้เป็นปุ่มกรองเมื่อปิดเรื่องสุขภาพ)
const regionOf: Record<string, string> = {
  'เชียงราย': 'ภาคเหนือ', 'แม่ฮ่องสอน': 'ภาคเหนือ', 'เชียงใหม่': 'ภาคเหนือ', 'สุโขทัย': 'ภาคเหนือ', 'พิจิตร': 'ภาคเหนือ', 'นครสวรรค์': 'ภาคเหนือ', 'เพชรบูรณ์': 'ภาคเหนือ',
  'นครราชสีมา': 'ภาคอีสาน', 'ขอนแก่น': 'ภาคอีสาน', 'ร้อยเอ็ด': 'ภาคอีสาน', 'สกลนคร': 'ภาคอีสาน', 'กาฬสินธุ์': 'ภาคอีสาน', 'อุบลราชธานี': 'ภาคอีสาน', 'อุดรธานี': 'ภาคอีสาน',
  'ระยอง': 'ภาคตะวันออก', 'ชลบุรี': 'ภาคตะวันออก', 'ปราจีนบุรี': 'ภาคตะวันออก',
  'สุราษฎร์ธานี': 'ภาคใต้', 'สงขลา': 'ภาคใต้', 'ภูเก็ต': 'ภาคใต้', 'พัทลุง': 'ภาคใต้', 'ตรัง': 'ภาคใต้',
};
export const regionName = (c: ReviewCase) => regionOf[c.province] || 'ภาคกลาง';
export const regionOrder = ['ภาคเหนือ', 'ภาคอีสาน', 'ภาคกลาง', 'ภาคตะวันออก', 'ภาคใต้'];
export const filterOf = (c: ReviewCase) => (SHOW_HEALTH_STORIES ? c.group || 'อื่นๆ' : regionName(c));

export const ALL = 'ทั้งหมด';
export const reviewFilters = [ALL, ...new Set(reviewCases.map(filterOf))];

export const reviewNote =
  'เนื้อหาเป็นประสบการณ์ส่วนบุคคลตามคำบอกเล่าของผู้ให้สัมภาษณ์ ผลิตภัณฑ์เสริมอาหารไม่มีผลในการป้องกันหรือรักษาโรค ผู้ที่มีโรคประจำตัวควรปรึกษาแพทย์ และไม่ควรหยุดหรือปรับยาเอง';

// ส่วนหัวเหนือลูกโลก (ตามดีไซน์ทีม 18 ธ.ค. 2569): "ดูแลกว่า 2 ล้าน กล่องทั่วโลก"
// ⚠ ตัวเลข "2 ล้าน" มาจากไฟล์ดีไซน์ ต้องมีหลักฐานยอดขายจริงจากบริษัทก่อนเปิดเว็บ (README หัวข้อกฎเนื้อหา)
// ⚠ รูปรวมลูกค้า + พรีเซนเตอร์ (public/images/d/customers.*) ต้องมีหนังสือยินยอม/สิทธิ์ใช้รูปบนเว็บก่อนเปิดเว็บ
export const careHeadline = { lead: 'ดูแลกว่า', num: '2 ล้าน', tail: 'กล่องทั่วโลก', cta: 'รีวิวเคสจริงที่เราดูแล' };

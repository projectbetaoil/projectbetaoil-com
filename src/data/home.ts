// เนื้อหาหน้าแรก แยกตาม 7 ส่วนของ wireframe (ไฟล์ออกแบบ: Wireframe เว็บเบต้าออยล์ มือถือ)
// ข้อความใน [ ] หรือ todo = รอข้อมูลจริง / รอดีไซน์

// ส่วน 1: แกะสินค้า 8 ขั้นตามการเลื่อน (artboard 1.1–1.8)
// โมเดลจริงควรเป็นไฟล์เดียวที่มี animation ยาว 8 ช่วง (หรือ 1 clip ที่แบ่งเวลาเป็น 8 ช่วงเท่ากัน)
// ถ้าไฟล์ไม่มี animation ตัวเล่นจะหมุนกล่องแทน เพื่อให้ทดสอบได้ก่อนโมเดลจริงมา
export const unbox = {
  model: '/models/betaoil-box.glb', // TODO: เปลี่ยนเป็น /models/betaoil-unbox.glb เมื่อได้โมเดลแกะกล่อง
  poster: '/images/poster-box.webp',
  alt: 'กล่อง BetaOil ถูกแกะออกทีละขั้น จนเห็นซอฟต์เจลสีเหลือง',
  skipTo: '#order',
  // วิดีโอเปิดหน้าแรก (คนแกะกล่อง → ดึงแผง → แกะเม็ด → บีบเม็ด → น้ำมันไหลต่อเข้าฉาก "3 น้ำมันพืช")
  // ยังไม่มีไฟล์ = null → หน้าแรกแสดงภาพนิ่งเหมือนเดิม · ได้ไฟล์แล้วให้ใส่ตามตัวอย่างใน heroVideoDemo ด้านล่าง
  // สเปกไฟล์ที่ต้องส่งมา: ดู README หัวข้อ "วิดีโอเปิดหน้าแรก"
  video: null as HeroVideo | null,
  steps: [
    'ถือกล่อง',
    'ซูมเข้ากล่อง',
    'แกะกล่อง',
    'เอาซองออก',
    'ฉีกซอง',
    'ดึงแผงเม็ดออก',
    'แกะเม็ดออก',
    'บีบเม็ด ให้เห็นน้ำมันข้างใน',
  ],
};

export interface HeroVideo {
  desktop: { webm: string; mp4: string; w: number; h: number }; // แนวนอน 16:9
  mobile: { webm: string; mp4: string; w: number; h: number };  // แนวตั้ง 9:16
  stepAt: number[]; // วินาทีที่แต่ละขั้น (8 ขั้นตาม steps) เริ่ม ใช้แสดงจุดบอกขั้นด้านขวา
  scrub: boolean;   // true = เล่นตามการเลื่อนจอ (ตาม wireframe) · false = เล่นเองครั้งเดียว
}

// วิดีโอตัวอย่างชั่วคราว ใช้ทดสอบในหน้า /lab/hero/ เท่านั้น (ลบได้เมื่อได้วิดีโอจริง)
export const heroVideoDemo: HeroVideo = {
  desktop: { webm: '/videos/demo-d.webm', mp4: '/videos/demo-d.mp4', w: 1280, h: 720 },
  mobile: { webm: '/videos/demo-m.webm', mp4: '/videos/demo-m.mp4', w: 720, h: 1280 },
  stepAt: [0, 1, 2, 3, 4, 5, 6, 7],
  scrub: true,
};

// ส่วน 3: ภาพร่างกาย 6 จุด (artboard 3.x)
// ⚠ ใน wireframe มีข้อความ "ลดไขมันเส้นเลือดในสมอง / ป้องกันสโตรก / ลดความเสี่ยงอัมพาต" และวิดีโอ "ไขมันลดลง"
//   ผลิตภัณฑ์เสริมอาหารโฆษณาแบบนี้ไม่ได้ตามกฎ อย. จึงยังไม่ใส่ข้อความใดๆ ในโค้ด
//   ใส่ได้เฉพาะข้อความที่ได้เลข ฆอ. แล้ว และรีวิวต้องไม่พูดถึงผลต่อโรค
export const bodyPoints = [
  { id: 'brain', name: 'สมอง' },
  { id: 'nape', name: 'ท้ายทอย' },
  { id: 'heart', name: 'หัวใจ' },
  { id: 'liver', name: 'ตับ' },
  { id: 'kidney', name: 'ไต' },
  { id: 'hand', name: 'ปลายมือ' },
] as { id: string; name: string; copy?: string; approvedAdNo?: string }[];

// ส่วน 4: ตัวเลขรวม (รอตัวเลขจริง ห้ามใส่ตัวเลขประมาณ)
// headline มาจากไฟล์ดีไซน์ ("ดูแลกว่า 2 ล้าน กล่องทั่วโลก") ⚠ ต้องมีหลักฐานยอดขายจริงก่อนเปิดเว็บ
export const stats = { boxesSold: null as number | null, customers: null as number | null, provinces: null as number | null, headline: '2 ล้าน' as string };

// ส่วน 6: สินค้าอื่น (coming soon)
export const moreProducts: { name: string; image?: string; href?: string }[] = [];

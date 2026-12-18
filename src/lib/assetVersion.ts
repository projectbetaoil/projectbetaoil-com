// ต่อ ?v=<hash> ท้าย URL โมเดล 3D และภาพ poster ให้เบราว์เซอร์โหลดไฟล์ใหม่ทันทีเมื่อไฟล์เปลี่ยน (hash คำนวณใน astro.config.mjs)
declare const __ASSET_V__: string;
export const v = (url: string) => `${url}?v=${__ASSET_V__}`;

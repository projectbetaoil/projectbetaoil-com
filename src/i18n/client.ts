// ตัวช่วยภาษาในสคริปต์ฝั่งเบราว์เซอร์: อ่านภาษาจาก <html lang>
export const isEn = () => document.documentElement.lang === 'en';
export const tx = (th: string, en: string) => (isEn() ? en : th);
/** ลิงก์ภายในเว็บ: บนหน้าอังกฤษเติม /en ข้างหน้า */
export const lp = (path: string) => (isEn() && path.startsWith('/') && !path.startsWith('/en/') ? `/en${path}` : path);

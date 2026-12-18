// โมเดล 3D สินค้า: กล่อง/ซอง สร้างจากไฟล์พิมพ์จริงด้วย scripts/build_box_sachet.py · แผง/เม็ด ด้วย scripts/build_models.py
import { v } from '@/lib/assetVersion';
export const models = [
  { id: 'box', label: 'กล่อง', src: v('/models/betaoil-box.glb'), poster: v('/images/poster-box.webp'), alt: 'กล่อง BetaOil 10 แคปซูล' },
  { id: 'pouch', label: 'ซอง', src: v('/models/betaoil-pouch.glb'), poster: v('/images/poster-pouch.webp'), alt: 'ซอง BetaOil 10 แคปซูล' },
  { id: 'blister', label: 'แผง', src: v('/models/betaoil-blister.glb'), poster: v('/images/poster-blister.webp'), alt: 'แผงซอฟต์เจล BetaOil 10 เม็ด' },
  { id: 'softgel', label: 'เม็ด', src: v('/models/betaoil-softgel.glb'), poster: v('/images/poster-softgel.webp'), alt: 'ซอฟต์เจล BetaOil สีเหลืองนวล ทรงรี มีตะเข็บรอบเม็ด' },
];

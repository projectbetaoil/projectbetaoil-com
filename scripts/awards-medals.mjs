import sharp from 'sharp';
const out = process.argv[2];
for (const k of ['davinci','geneva','spwir','sviif']) {
  const s = sharp(`/home/user/work/medal-${k}.png`);
  for (const [w, suf] of [[360,''],[720,'@2x']]) {
    await s.clone().resize(w).webp({ quality: 82, alphaQuality: 90 }).toFile(`${out}/${k}${suf}.webp`);
    await s.clone().resize(w).avif({ quality: 55 }).toFile(`${out}/${k}${suf}.avif`);
  }
}

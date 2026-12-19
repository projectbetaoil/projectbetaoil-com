// ข้อมูลกลาง (src/data/*.ts) ฉบับภาษาอังกฤษ + ตัวเลือกตามภาษา
// ตัวเลข ราคา เลข อย. รูป ลิงก์ ดึงจากไฟล์ภาษาไทยตัวเดิมเสมอ (แก้ที่เดียว ทั้ง 2 ภาษาตรงกัน) ที่นี่มีแค่ "ข้อความ"
// ⚠ กฎโฆษณาอาหาร อย. ใช้กับภาษาอังกฤษด้วย: บอกได้แค่ส่วนประกอบ แหล่งที่มา ข้อเท็จจริงของวัตถุดิบ
//   ห้ามเขียนว่าลด/ดูแล/บำรุง/ป้องกัน/รักษา หรือพูดถึงโรคและอาการ
import { packLabelEn, type Lang } from '@/i18n';
import * as site from '@/data/site';
import * as faqTh from '@/data/faq';
import * as ingTh from '@/data/ingredients';
import * as design from '@/data/design';

// ---------- site.ts ----------
const enCompany = {
  ...site.brand.company,
  legalName: 'Relife Solutions Co., Ltd.',
  taxId: site.brand.company.taxId.replace('รอข้อมูล', 'Pending'),
  address: site.brand.company.address.replace(/^รอข้อมูล.*/, 'Pending: company address'),
  phone: site.brand.company.phone.replace('รอข้อมูล', 'Pending'),
  email: site.brand.company.email.replace('รอข้อมูล', 'Pending'),
};
const brandEn = { ...site.brand, tagline: 'Softgels with 3 plant oils and rice extract', company: enCompany };
const storeEn = {
  ...site.store,
  role: 'authorized dealer of BetaOil products',
  legalName: 'Relife Solutions Co., Ltd.',
  appointment: { ...site.store.appointment, year: '2026', period: '1 January – 31 December 2026' },
  channels: site.store.channels.map((c) => ({ ...c, label: c.kind === 'website' ? 'Website' : c.label })),
  dealerProof: 'The distributor has published a notice confirming that Relife Solutions Co., Ltd. is an authorized dealer.',
};
const awardsEn = site.awards.map((a, i) => ({
  ...a,
  ...[
    { name: 'Gold medal', event: 'All American DAVINCI International Innovation and Invention Expo (USA)', detail: 'Innovation award for research by TISTR and Hopeful' },
    { name: 'Silver medal', event: 'Geneva International Exhibition of Inventions (Switzerland)', detail: 'Innovation award for research on rice bran peptides, a raw material in the formula' },
    { name: 'Special award', event: 'Association of Polish Inventors and Rationalizers (presented in Geneva)', detail: 'Special innovation award' },
    { name: 'Silver medal', event: 'Silicon Valley International Invention Festival (USA)', detail: 'Innovation award to Hopeful Co., Ltd.' },
  ][i],
}));
const labEn = {
  ...site.labReport,
  lab: 'Bureau of Quality and Safety of Food, Department of Medical Sciences (Thailand)',
  accreditation: 'ISO/IEC 17025:2017 accredited laboratory',
  issued: '7 May 2025',
  results: site.labReport.results.map((r, i) => ({
    ...r,
    ...[
      { item: 'Lead', plain: 'Heavy metal', result: 'Not detected' },
      { item: 'Cadmium', plain: 'Heavy metal', result: 'Not detected' },
      { item: 'Arsenic (total)', plain: 'Heavy metal', result: 'Not detected' },
      { item: 'Mercury (total)', plain: 'Heavy metal', result: 'Less than 0.009 mg/kg (below the detection limit)' },
      { item: 'E. coli', plain: 'Bacteria', result: 'Less than 3 MPN/g' },
      { item: 'Salmonella', plain: 'Bacteria', result: 'Not detected' },
      { item: 'Staphylococcus aureus', plain: 'Bacteria', result: 'Not detected' },
      { item: 'Clostridium', plain: 'Bacteria', result: 'Not detected' },
    ][i],
  })),
};
const fdaEn = {
  ...site.fdaRecord,
  status: 'Product status: active · Premises status: active',
  statusShort: 'Active',
  type: 'Food (Sor Bor 5 / Sor Bor 7)',
  licensee: 'OD Innovacosmex Co., Ltd.',
  checkedAt: '16 December 2026',
  source: 'oryor.com (Thai Food and Drug Administration)',
};
const productEn = {
  ...site.product,
  name: 'BetaOil Dietary Supplement',
  adLicense: site.product.adLicense.startsWith('รอข้อมูล') ? 'Pending: advertising license number' : site.product.adLicense,
  packSize: '10 capsules × 800 mg (net weight 8 g)',
  dosage: 'Take 1 capsule a day with plenty of water.',
  storage: 'Store in a dry place away from sunlight and moisture. Shelf life 2 years from the manufacturing date at 25 °C.',
  origin: 'Made in Thailand',
  manufacturer: { ...site.product.manufacturer, name: 'OD Innovacosmex Co., Ltd.', address: '11/7 Moo 5, Bueng Cham O, Nong Suea, Pathum Thani 12170, Thailand' },
  certifications: site.product.certifications.map((c) => ({
    name: c.name === 'ฮาลาล' ? 'Halal' : c.name,
    detail: c.detail === 'โรงงานผู้ผลิต' ? 'Manufacturing plant' : c.detail.replace('กอท.ฮล.', 'CICOT Halal'),
    plant: c.detail === 'โรงงานผู้ผลิต',
  })),
  packs: site.product.packs.map((p) => ({ ...p, label: packLabelEn(p.boxes) })),
  // ข้อความบังคับตามประกาศ อย. (แปลให้ความหมายตรงกับฉลาก)
  warnings: [
    'Eat a varied diet from all 5 food groups in suitable proportions every day.',
    'This product does not prevent or treat any disease.',
    'Warning: not for children or pregnant women.',
    'If you have a medical condition or take medicine regularly, ask a doctor or pharmacist before use (extra advice from our store, not on the label).',
  ],
};
const productTh = {
  ...site.product,
  certifications: site.product.certifications.map((c) => ({ ...c, plant: c.detail === 'โรงงานผู้ผลิต' })),
};
const navEn = [
  { href: '/products/beta-oil/', label: 'Shop' },
  { href: '/certifications/', label: 'Awards & research' },
  { href: '/reviews/', label: 'Customer stories' },
  { href: '/articles/', label: 'Articles (Thai)' },
  { href: '/faq/', label: 'Help' },
  { href: '/about/', label: 'About us' },
];
const footerEn = [
  { title: 'Help', links: [
    { href: '/orders/', label: 'Track my order' },
    { href: '/faq/', label: 'FAQ' },
    { href: '/shipping/', label: 'Shipping' },
    { href: '/returns/', label: 'Returns' },
    { href: '/contact/', label: 'Contact us' },
  ] },
  { title: 'About the store', links: [
    { href: '/about/', label: 'Verify our dealership' },
    { href: '/certifications/', label: 'Awards, research and standards' },
    { href: '/ingredients/', label: 'Ingredients' },
    { href: '/editorial-policy/', label: 'Editorial policy' },
    { href: '/privacy/', label: 'Privacy (PDPA)' },
  ] },
];

const chatEn = {
  ...site.chat,
  name: 'BetaOil assistant',
  label: 'Free expert advice',
  barLabel: 'Ask us',
  status: 'Replies instantly, 24/7',
  greet: 'Hi! Questions about BetaOil? Ask away, we reply instantly.',
  statusLine: 'Our team replies on LINE',
  greetLine: 'Hi! Questions about BetaOil? Message our team on LINE.',
  chips: ['How do I take it?', 'Which set is best value?', 'How do I spot a fake?', 'How long is delivery?'],
  lineHandoff: 'Talk to our team on LINE',
  askTitle: 'Did not find your answer?',
  askHint: 'Type your question',
  askPlaceholder: 'e.g. how many a day?',
  askSend: 'Ask',
};

export function siteFor(lang: Lang) {
  if (lang === 'en') {
    return { ...site, brand: brandEn, store: storeEn, awards: awardsEn, labReport: labEn, fdaRecord: fdaEn, product: productEn, nav: navEn, footerGroups: footerEn, chat: chatEn };
  }
  return { ...site, product: productTh };
}

// ---------- faq.ts ----------
const faqGroupsEn = [
  {
    group: 'About the product',
    items: [
      { q: 'What is BetaOil?', a: 'BetaOil is a dietary supplement in soft capsules of 800 mg (milligrams) each. Its main ingredients are natural canola oil, natural olive oil, natural rice bran oil and rice extract. Thai FDA food registration number 13-1-01566-5-0001. Made in Thailand.' },
      { q: 'What is in one capsule?', a: 'According to the label, each capsule contains 3 oils (canola 200 mg, olive 200 mg, rice bran 109 mg), vitamin C 30 mg, rice extract 10 mg, vitamin E 5 mg, 2 amino acids at 5 mg each and phytosterol (a plant compound) 2 mg. The rest is the capsule shell. See the full names in the table on the product page.' },
      { q: 'How many capsules are in a box, and how much is it?', a: 'Each box has 10 capsules, net weight 8 g. The label price is 1,290 baht.' },
      { q: 'Where is BetaOil made?', a: 'In Thailand, by OD Innovacosmex Co., Ltd. in Pathum Thani. The factory holds ISO 9001, HACCP and GHP certifications, which are quality and hygiene standards for food production.' },
      { q: 'Is BetaOil halal certified?', a: 'Yes. The label carries the halal mark, number CICOT Halal 10 5880 001 05 67.' },
      { q: 'Where can I check the BetaOil FDA number?', a: 'The Thai FDA number of BetaOil is 13-1-01566-5-0001. You can search for it on the Thai FDA product check website.' },
    ],
  },
  {
    group: 'How to take it',
    items: [
      { q: 'How do I take BetaOil, and how many capsules a day?', a: 'One capsule a day with plenty of water, as written on the label.' },
      { q: 'Who should not take BetaOil?', a: 'The label says it is not for children or pregnant women.' },
      { q: 'Can I take BetaOil with medicine from my doctor?', a: 'Ask your doctor or pharmacist first and tell them you are taking a supplement. Do not stop or reduce prescribed medicine on your own.' },
      { q: 'Does BetaOil lower blood fats?', a: 'BetaOil is a dietary supplement, not a medicine. It does not prevent or treat any disease. If a check-up shows high blood fats, see a doctor, and eat a varied diet from all 5 food groups.' },
    ],
  },
  {
    group: 'Storage',
    items: [
      { q: 'How should I store BetaOil?', a: 'Keep it in a dry place, away from sunlight and moisture.' },
      { q: 'How long does BetaOil keep, and where is the expiry date?', a: 'It keeps for 2 years from the manufacturing date (stored at room temperature, around 25 °C). The expiry date is at the bottom right of the back of the box, on the "Best before" line.' },
    ],
  },
  {
    group: 'Ordering',
    items: [
      { q: 'Who sells on this website?', a: 'Relife Solution is a BetaOil dealer selling through this website.' },
      { q: 'Do I need an account to order?', a: 'No. Add products to the cart, fill in your name, address and phone number, and place your order.' },
      { q: 'Can I pay cash on delivery?', a: 'Yes. Choose "Cash on delivery" at checkout, or pay by bank transfer / PromptPay.' },
      { q: 'How soon will my order arrive?', a: 'Pending: shipping policy from the store' },
    ],
  },
];
// ลำดับและจำนวนข้อต้องตรงกับฉบับไทย (หน้าสินค้าเลือกข้อด้วยตำแหน่ง)
export function faqFor(lang: Lang) {
  if (lang !== 'en') return { faqGroups: faqTh.faqGroups, faq: faqTh.faq };
  return { faqGroups: faqGroupsEn, faq: faqGroupsEn.flatMap((g) => g.items) };
}

// ---------- ingredients.ts ----------
const ingText: Record<string, { name: string; short: string; summary: string; from: string; tag: string; facts: { t: string; note: string }[] }> = {
  'canola-oil': {
    name: 'Natural canola oil', short: 'Canola oil',
    summary: 'Oil pressed from the seeds of the canola plant (a yellow-flowered crop). It is low in the type of fat that solidifies easily.',
    from: 'Canola seeds', tag: 'Low in saturated fat',
    facts: [
      { t: 'About 7% saturated fat (the type that solidifies easily)', note: 'Less than common cooking oils' },
      { t: 'About 9% omega-3', note: 'The body cannot make omega-3, so it must come from food' },
    ],
  },
  'olive-oil': {
    name: 'Natural olive oil', short: 'Olive oil',
    summary: 'Oil pressed from olives, without chemicals.',
    from: 'Olives', tag: 'Pressed, no chemicals',
    facts: [
      { t: 'About 74% monounsaturated fat', note: 'The main type of fat in olive oil' },
      { t: 'Virgin grade means pressed from olives mechanically', note: 'Not extracted with chemical solvents' },
    ],
  },
  'rice-bran-oil': {
    name: 'Natural rice bran oil', short: 'Rice bran oil',
    summary: 'Oil from rice bran, the inner layer around the rice grain.',
    from: 'Rice bran (the layer around the rice grain)', tag: 'Contains gamma-oryzanol',
    facts: [
      { t: 'About 1.5–2% "gamma-oryzanol"', note: 'A compound found naturally in rice bran and rarely in other oils' },
      { t: 'All 3 types of fat in similar proportions', note: 'Saturated, monounsaturated and polyunsaturated' },
    ],
  },
  'rice-extract': {
    name: 'Rice extract', short: 'Rice extract',
    summary: 'A substance extracted from rice.',
    from: 'Protein from Riceberry (black rice) bran', tag: 'TISTR research · innovation awards',
    facts: [
      { t: 'Protein from Riceberry bran is broken down into small pieces called "peptides"', note: 'Peptides are short chains of protein' },
      { t: 'Developed from TISTR research', note: 'The Thailand Institute of Scientific and Technological Research transferred the production technology, and the research won international innovation awards' },
    ],
  },
};
const otherText: Record<string, { title: string; name: string; plain: string; fact: string }> = {
  'วิตามินซี': { title: 'Vitamin C', name: 'Ascorbic acid (100%)', plain: 'Vitamin C', fact: 'Water-soluble. The body cannot make it, so it must come from food.' },
  'วิตามินอี': { title: 'Vitamin E', name: 'DL-alpha-tocopheryl acetate (50%)', plain: 'Vitamin E', fact: 'Fat-soluble. Found in plant oils, nuts and seeds.' },
  'แอล-อาร์จีนีน': { title: 'L-arginine', name: 'L-arginine hydrochloride', plain: 'Amino acid (a building block of protein)', fact: 'An amino acid (a building block of protein) found in protein foods such as beans and meat.' },
  'แอล-ออร์นิทีน': { title: 'L-ornithine', name: 'L-ornithine hydrochloride', plain: 'Amino acid (a building block of protein)', fact: 'Another amino acid (a building block of protein).' },
  'ไฟโตสเตอรอล': { title: 'Phytosterol', name: 'Phytosterol', plain: 'A compound found naturally in plants', fact: 'Found in plant oils, nuts and seeds.' },
};
const inactiveText: Record<string, { name: string; plain: string }> = {
  'เจลาติน': { name: 'Gelatin', plain: 'Capsule shell material' },
  'กลีเซอรีน': { name: 'Glycerin', plain: 'Keeps the shell soft' },
  'น้ำบริสุทธิ์': { name: 'Purified water', plain: 'Part of the capsule shell' },
};
const sourcesEn = ingTh.sources.map((s) => ({ ...s, publisher: s.publisher.replace('(อ้างอิง ', '(citing ') }));

/** key = ชื่อไทยเดิม (title) ใช้หา "สารอื่น" ได้ทั้ง 2 ภาษา */
export function ingredientsFor(lang: Lang) {
  if (lang !== 'en') return { ...ingTh, others: ingTh.others.map((o) => ({ ...o, key: o.title })) };
  return {
    sources: sourcesEn,
    ingredients: ingTh.ingredients.map((i) => {
      const x = ingText[i.slug];
      return { ...i, ...x, facts: i.facts.map((f, k) => ({ ...f, ...x.facts[k] })) };
    }),
    others: ingTh.others.map((o) => ({ ...o, ...otherText[o.title], key: o.title })),
    inactive: ingTh.inactive.map((o) => ({ ...o, ...inactiveText[o.name] })),
  };
}

// ---------- design.ts ----------
const tourEn = {
  peptide: { ...design.tour.peptide, kicker: 'The heart of the formula', title: 'Peptides', em: 'from Riceberry rice', text: 'When rice is milled, the thin layer around each grain comes off as bran. The protein in that bran is broken down into small pieces called "peptides".' },
  research: { ...design.tour.research, kicker: 'Where the formula comes from', title: 'Built on', em: 'TISTR research', text: 'The Thailand Institute of Scientific and Technological Research (TISTR) transferred the production technology to Hopeful Co., Ltd. on 28 November 2022, and the research won awards at 3 international events.' },
  oils: { ...design.tour.oils, kicker: 'In one softgel', title: 'Plant oils', em: '3 kinds', list: ['Canola oil 200 mg', 'Olive oil 200 mg', 'Rice bran oil (Riceberry) 109 mg'], text: 'Plant sources of unsaturated fat, with phytosterol, vitamin C and vitamin E.' },
  who: { ...design.tour.who, kicker: 'Who it is for', title: 'Adults who want', em: 'to add plant oils', list: ['People who enjoy rich or fried food', 'People who do not exercise much', 'People who have had a check-up and want to start looking after themselves', 'Adults who want plant oils in their daily routine'], text: 'Take 1 capsule before bed, alongside a balanced diet and your doctor\'s advice.' },
};
const wheelEn: Record<string, { name: string; note: string }> = {
  'น้ำมันคาโนลา': { name: 'Canola oil', note: 'Pressed from canola seeds, a yellow-flowered crop. Contains omega-3 naturally.' },
  'น้ำมันมะกอก': { name: 'Olive oil', note: 'Pressed from olives mechanically, not extracted with chemicals.' },
  'น้ำมันรำข้าว': { name: 'Rice bran oil', note: 'From rice bran (the layer around the grain). Contains gamma-oryzanol naturally.' },
  'สารสกัดจากข้าว': { name: 'Rice extract', note: 'Peptides from Riceberry bran protein, developed from TISTR research.' },
  'วิตามินซี': { name: 'Vitamin C', note: 'A water-soluble vitamin. The body cannot make it, so it must come from food.' },
  'วิตามินอี': { name: 'Vitamin E', note: 'A fat-soluble vitamin, found in plant oils, nuts and seeds.' },
  'แอล-อาร์จีนีน': { name: 'L-arginine', note: 'An amino acid (a building block of protein) found in beans and meat.' },
  'แอล-ออร์นิทีน': { name: 'L-ornithine', note: 'Another amino acid, which the body can make from arginine.' },
  'ไฟโตสเตอรอล': { name: 'Phytosterol', note: 'A compound found naturally in plants: plant oils, nuts and seeds.' },
};
const bloodEn: Record<string, { tab: string; title: string; text: string; goal: string; legend: string; link?: string }> = {
  rbc: { tab: 'Red blood cells', title: 'Red blood cells', text: 'They carry oxygen from the lungs to the whole body and bring carbon dioxide back to the lungs. Blood gets its red colour from a protein called haemoglobin.', goal: 'Red blood cells make up about 40% of blood volume.', legend: 'Left: front view · Right: side view. The centre is thinner than the rim, so the cells can bend through tiny vessels.' },
  ldl: { tab: 'LDL', title: 'LDL, "bad cholesterol"', text: 'LDL carries cholesterol to cells around the body. When there is too much LDL in the blood, cholesterol can build up as plaque on artery walls, narrowing the path for blood.', goal: 'Desirable: below 100 mg/dL', legend: 'Centre = cholesterol · Blue band = the protein that carries it · In the scene: plaque on the wall narrows the channel', link: 'LDL vs HDL (Thai)' },
  tg: { tab: 'Triglycerides', title: 'Triglycerides', text: 'A blood fat the body uses for energy. When you eat more than you use, the body turns the extra into triglycerides and stores them in fat cells.', goal: 'Desirable: below 150 mg/dL (fasting test)', legend: 'Gold bar = glycerol · 3 zigzag lines = 3 fatty acid chains', link: 'What are triglycerides? (Thai)' },
  hdl: { tab: 'HDL', title: 'HDL, "good cholesterol"', text: 'HDL picks up extra cholesterol in the blood and takes it back to the liver, which removes it from the body. That is why it is called good cholesterol.', goal: 'Desirable: 60 mg/dL or higher (below 40 for men or below 50 for women is low)', legend: 'Dashed line = size of LDL for comparison · HDL is smaller and denser', link: 'Read about HDL (Thai)' },
};
const genuineEn = [
  { short: 'Box colour', title: 'The genuine box', em: 'is lighter', sub: 'Fakes are a deeper yellow' },
  { short: 'Lettering', title: 'On the back, fakes print', em: '"ร่า" instead of "รำ"', sub: 'Check the rice bran oil line' },
  { short: 'FDA number', title: 'FDA number', em: '13-1-01566-5-0001', sub: 'Check the number with the Thai FDA yourself' },
  { short: 'Inner pouch', title: 'The genuine inner pouch', em: 'is darker', sub: 'Look at the yellow and the word OIL' },
  { short: 'Desiccant', title: 'The genuine desiccant', em: 'is a clear sachet', sub: 'Fakes use a white sachet with green text' },
  { short: 'Blister', title: 'The genuine blister', em: 'has an embossed expiry date', sub: 'You can feel it with your finger' },
  { short: 'Shipping box', title: 'Genuine orders ship', em: 'in a HOPEFUL box', sub: 'If you get a plain mailing bag, check with the seller right away', after: 'only' },
];

export function designFor(lang: Lang) {
  if (lang !== 'en') return design;
  return {
    ...design,
    unboxHeads: [
      { title: 'BETA OIL', sub: 'Scroll to look inside' },
      { title: '10 capsules', sub: '1 box · foil blister with stamped expiry date' },
      { title: 'Golden softgels', sub: 'Popped out of the blister' },
      { title: '3 main oils', sub: 'in one capsule' },
      { title: 'BETA OIL', sub: '1 box, 10 capsules · 3 main oils' },
    ],
    unboxOils: design.unboxOils.map((o) => ({ ...o, name: { 'rice-bran-oil': 'Rice bran oil', 'olive-oil': 'Olive oil', 'canola-oil': 'Canola oil' }[o.img] ?? o.name })),
    awards: design.awards.map((a) => ({ ...a, medal: a.tone === 'gold' ? 'Gold medal' : 'Silver medal' })),
    tour: tourEn,
    wheelGroups: ['Plant oils', 'Extract · vitamins', 'Amino acids · plant compounds'],
    wheel: design.wheel.map((w) => ({ ...w, ...wheelEn[w.name] })),
    flow: {
      ...design.flow,
      kicker: 'About fats',
      title: 'Some fats are',
      em: 'better choices',
      notes: ['Simulated blood flow, not a result of the product', 'Dietary supplement. It does not prevent or treat any disease.'],
      hint: 'Tap a particle in the scene or a button below to see each one',
      hintMouse: 'Click a particle in the scene or a button below to see each one',
    },
    bloodInfo: design.bloodInfo.map((b) => ({ ...b, ...bloodEn[b.key] })),
    bloodGoalNote: 'General guidelines for adults. Your doctor may set different targets based on your own risk.',
    bloodIntro: { title: 'What flows in your blood?', text: 'Tap a button below, or anything floating in the scene, to see what it is', scale: 'Illustration, not to scale' },
    marquee: ['Riceberry rice', 'TISTR research', '3 plant oils', 'Thai FDA', 'Halal'],
    genuineSteps: design.genuineSteps.map((s, i) => ({ ...s, ...genuineEn[i] })),
    fdaVerify: {
      steps: ['Open the Thai FDA product number check page', 'Paste the FDA number you copied and press search', 'Check that the product name and manufacturer match the box'],
      other: 'Or add LINE @FDAthai · Thai FDA hotline 1556',
    },
  } as unknown as typeof design;
}

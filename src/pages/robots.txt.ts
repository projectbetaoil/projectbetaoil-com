import type { APIRoute } from 'astro';
// เปิดให้ bot ค้นหา และ AI search ทุกตัวเข้าอ่านได้ (เพื่อให้ ChatGPT / Perplexity / Gemini / Claude / Copilot ยกเว็บเราไปตอบ)
// ปิดเฉพาะหน้าซื้อของและหน้าทดลอง
const ai = [
  'Googlebot', 'Google-Extended', 'Bingbot',
  'OAI-SearchBot', 'ChatGPT-User', 'GPTBot',
  'PerplexityBot', 'Perplexity-User',
  'ClaudeBot', 'Claude-SearchBot', 'Claude-User',
  'Applebot', 'Applebot-Extended', 'CCBot', 'DuckAssistBot', 'meta-externalagent',
];
const block = `Allow: /
Disallow: /cart/
Disallow: /checkout/
Disallow: /account/
Disallow: /lab/`;
export const GET: APIRoute = ({ site }) => new Response(
`User-agent: *
${block}

# AI search / answer engines: อนุญาตชัดเจน
${ai.map((b) => `User-agent: ${b}`).join('\n')}
${block}

Sitemap: ${new URL('sitemap-index.xml', site).href}
`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });

#!/usr/bin/env node
/**
 * Round 2 acceptance: every requirement from the "HUXENTECH Website Revision · Round 2" document that can be
 * checked mechanically, asserted against the ORIGINAL HTML and the served NEXT.JS pages.
 *   node tests/structure/zh-round2-acceptance.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const NEXT = process.env.NEXT_URL || 'http://127.0.0.1:3100';
const routesSrc = fs.readFileSync(path.join(SRC, 'nextjs/lib/routes.generated.ts'), 'utf8');
const ROUTES = JSON.parse(routesSrc.slice(routesSrc.indexOf('= [') + 2, routesSrc.lastIndexOf(']') + 1));
const ZH = ROUTES.filter((r) => r.lang === 'zh-Hans');
const text = (h) => h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');

const HOME = {
  'R3 2.6 Willdou title': 'AI 驱动的数字营销增长平台',
  'R3 2.6 Willdou body': 'Willdou AI 正在整合 SEO、GEO 与数字营销工作流程，帮助企业提升营销效率，实现更系统化的增长管理。',
  '4.5 button': '了解Willdou AI',
  'R3 2.6 demo disclaimer': '以下内容为功能演示数据，仅用于展示平台能力。',
  'R3 2.1 headline': '让企业在全球市场持续增长', 'R3 2.1 text': '从品牌官网建设到 Google SEO、社交媒体营销与 AI 搜索优化，HUXENTECH 帮助企业提升海外品牌曝光，获取更多优质客户。', 'R3 2.1 CTA1': '预约免费咨询', 'R3 2.1 CTA2': '查看我们的服务',
  'R3 2.2 web': '打造专业、高转化的企业官网', 'R3 2.2 seo': '提升搜索排名，获取持续自然流量', 'R3 2.2 geo': '提升品牌在 AI 搜索与问答平台中的可见度', 'R3 2.2 social': '通过持续内容运营扩大品牌影响力', 'R3 2.2 ads': '精准触达目标客户，提升获客效率',
  'R3 2.7 CTA headline': '准备好拓展海外市场了吗？', 'R3 2.7 footer': 'HUXENTECH 专注于海外网站建设、Google SEO、GEO 优化及数字营销服务，帮助企业建立海外品牌影响力并持续获取客户。', 'R3 §3 月均搜索量': '月均搜索量', 'R3 §3 关键词排名': '关键词排名', 'R3 §3 外链': '外链',
  '4.6 markets title': '面向全球市场，制定本地化增长策略。',
  '4.6 not an office': '不代表HUXENTECH在当地设有办公室',
  '4.7 cases title': '真实项目，',
  'R3 2.5 step 01': '需求沟通', 'R3 2.5 step 02': '策略规划', 'R3 2.5 step 03': '项目执行',
  'R3 2.5 step 04': '数据复盘', 'R3 2.5 step 05': '持续优化',
  'R3 2.4 基础合作': '适合希望建立海外线上基础的企业。', 'R3 2.4 增长合作': '适合希望持续提升流量与询盘的企业。', 'R3 2.4 全球增长': '适合有多市场布局和长期增长目标的企业。', 'R3 2.4 note': '具体服务范围、执行周期及费用将根据企业目标和实际需求定制。',
  '4.11 FAQ1': 'HUXENTECH提供哪些服务？', '4.11 FAQ2': '你们服务海外华人企业吗？', '4.11 FAQ3': '网站建设费用如何确定？', '4.11 FAQ4': 'SEO多久能看到效果？',
  '4.11 FAQ5': 'SEO与GEO有什么区别？', '4.11 FAQ6': '是否支持中文和多语言网站？', '4.11 FAQ7': '如何确定关键词目标和月度交付？', '4.11 FAQ8': '如何开始合作？',
  '4.11 no fixed ranking': '不承诺固定排名',
  '§7 总览': '总览', '§7 AI对话': 'AI对话', '§7 SEO工作台': 'SEO工作台', '§7 社媒工作台': '社媒工作台', '§7 内容条目': '内容条目', '§7 待审核': '待审核',
  '§7 SEO健康度': 'SEO健康度', '§7 搜索可见度': '搜索可见度', '§7 抓取与索引情况': '抓取与索引情况', '§7 页面优化与内容': '页面优化与内容', '§7 外链': '外链',
  '§7 网站速度与移动端体验': '网站速度与移动端体验', '§7 结构化数据': '结构化数据', '§7 优先处理以下问题': '优先处理以下问题', '§7 关键词机会': '关键词机会',
  '§7 目标市场': '目标市场', '§7 排名': '排名', '§7 向Willdou提问': '向Willdou提问', '§7 demo buttons labelled': '（演示）',
};
const HOME_FORBIDDEN = ['基金会', '友情链接', '关键词体积', '关键词职位', '能见度', '收购', '发射', '元广告', '非盟', 'KK 木材最大', '状态蜂巢', '卢米娜绽放', '伏桥汽车', '威尔杜', 'Be Found Globally'];
// every §3 'avoid' term of the Round 3 guide + machine-translation residue found in review
const SITE_FORBIDDEN = ['huxentech.com/en/', '威尔杜', '扫描我们的二维码', '获得免费的网站审核', '感言', '生长结果', '吃水', '关键词体积', '关键词职位', '能见度 + 收购', '元广告', '友情链接', '成绩或者排名', '<span class="av">瓦</span>', '基金会'];

const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok, detail });

async function both(route, file) {
  const orig = fs.readFileSync(path.join(SRC, file), 'utf8');
  const res = await fetch(NEXT + route);
  return { orig, next: await res.text(), status: res.status };
}

// homepage copy (§4, §7)
{
  const { orig, next } = await both('/zh/', 'zh/index.html');
  for (const [k, v] of Object.entries(HOME)) check(`home ${k}`, (text(orig).includes(v) || orig.includes(v)) && (text(next).includes(v) || next.includes(v)));
  for (const bad of HOME_FORBIDDEN) check(`home has no "${bad}"`, !orig.includes(bad) && !text(next).includes(bad));
  check('home price-free plans', !/[¥$€£]\s?\d/.test(text(orig).slice(text(orig).indexOf('合作方式'), text(orig).indexOf('常见问题'))));
}

// every Chinese page: §8/§9
const titles = new Map();
for (const r of ZH) {
  const { orig, next, status } = await both(r.route, r.file);
  check(`${r.route} 200`, status === 200, String(status));
  for (const bad of SITE_FORBIDDEN) if (orig.includes(bad) || next.includes(bad)) check(`${r.route} no "${bad}"`, false);
  const h1 = (next.match(/<h1[\s>]/g) || []).length;
  check(`${r.route} one H1`, h1 === 1, String(h1));
  const canon = next.match(/<link rel="canonical" href="([^"]+)"/);
  check(`${r.route} canonical self`, !!canon && canon[1].endsWith(r.route), canon && canon[1]);
  const en = next.match(/<link rel="alternate" hrefLang="en" href="https?:\/\/[^/"]+(\/[^"]*)"/i);
  check(`${r.route} hreflang en`, !!en);
  if (en) {
    const enPage = await (await fetch(NEXT + en[1])).text();
    const back = enPage.match(/<link rel="alternate" hrefLang="zh-Hans" href="https?:\/\/[^/"]+(\/zh\/[^"]*)"/i);
    check(`${r.route} hreflang return`, !!back && back[1] === r.route, back && back[1]);
    const sw = next.match(/<a href="([^"]+)" hrefLang="en" lang="en"|<a href="([^"]+)" lang="en"/);
    if (sw) check(`${r.route} language switch keeps topic`, (sw[1] || sw[2]) === en[1], sw[1] || sw[2]);
  }
  const logo = next.match(/<a href="([^"]+)" class="(?:inner-)?logo"/);
  if (logo) check(`${r.route} logo → zh home`, ['/zh/', '#top'].includes(logo[1]), logo[1]);
  const t = (next.match(/<title>([^<]*)<\/title>/) || [])[1];
  titles.set(t, (titles.get(t) || 0) + 1);
  if (/robots" content="index/.test(next)) check(`${r.route} staging noindex`, false);
}
check('unique zh titles', [...titles.values()].every((n) => n === 1));

// §10 free audit form
{
  const { next } = await both('/zh/free-website-audit/', 'zh/free-website-audit/index.html');
  for (const [k, re] of Object.entries({ website: /name="website"[^>]*required|required[^>]*name="website"/, market: /name="market"[^>]*multiple|multiple[^>]*name="market"/, industry: /name="industry"/, name: /name="name"/, email: /name="email"[^>]*type="email"|type="email"[^>]*name="email"/, phone: /name="phone"/, message: /name="message"/, consent: /name="consent"/, privacyLink: /href="\/zh\/privacy-policy\/"/ }))
    check(`audit form ${k}`, re.test(next));
}
// Round 3 §5: Chinese contact form fields, labels and button
{
  const { orig, next } = await both('/zh/contact/', 'zh/contact/index.html');
  for (const [k, v] of Object.entries({ name: '姓名（必填）', company: '公司名称（选填）', email: '工作邮箱（必填）', market: '目标市场（选填）', services: '需要的服务（必填，可多选）', message: '项目需求（选填）', button: '提交需求' }))
    check(`R3 contact ${k}`, orig.includes(v) && next.includes(v));
  check('R3 contact honeypot', /name="hp"/.test(next));
  check('R3 contact no mailto form', !/打开邮件应用/.test(next));
}
// Round 3 §6: no unverified company figures or sample testimonials, EN and ZH
for (const r of ROUTES) {
  const html = fs.readFileSync(path.join(SRC, r.file), 'utf8');
  if (/>12\+<|>500\+<|China offices|Sample testimonial/.test(html)) check(`R3 facts ${r.route}`, false);
}
// Round 3 §8: Open Graph on every Chinese page (static source)
for (const r of ZH) check(`R3 og ${r.route}`, /property="og:title"/.test(fs.readFileSync(path.join(SRC, r.file), 'utf8')));
// §5 inner pages: unique copy present
for (const [route, needle] of [['/zh/industries/law-firms/', '律所获客的常见难点'], ['/zh/markets/germany/', 'Impressum'], ['/zh/services/geo/', 'AI搜索优化（GEO）：让AI准确理解'], ['/zh/work/statehive/', '经客户授权后发布']]) {
  const html = await (await fetch(NEXT + route)).text();
  check(`§5 ${route}`, html.includes(needle));
}

const fails = results.filter((r) => !r.ok);
for (const f of fails) console.log('FAIL', f.name, f.detail || '');
console.log(`\nRound 2 acceptance: ${results.length - fails.length}/${results.length} checks pass`);
fs.writeFileSync(path.join(SRC, 'nextjs/docs/zh-round2-acceptance.json'), JSON.stringify({ generated: new Date().toISOString(), total: results.length, pass: results.length - fails.length, fails }, null, 1));
process.exit(fails.length ? 1 : 0);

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
  '4.5 Willdou title': '不止于营销服务，更以自研AI技术提升执行效率。',
  '4.5 Willdou body': 'HUXENTECH将专业营销服务与Willdou AI技术结合，覆盖SEO研究、网站诊断、内容策划及社交媒体工作流等场景。',
  '4.5 button': '了解Willdou AI',
  '4.5 demo label': '演示界面 / 示例数据',
  '4.6 markets title': '面向全球市场，制定本地化增长策略。',
  '4.6 not an office': '不代表HUXENTECH在当地设有办公室',
  '4.7 cases title': '真实项目，',
  '4.9 step 01': '需求沟通与现状诊断', '4.9 step 02': '市场研究与策略制定', '4.9 step 03': '网站、内容与营销执行',
  '4.9 step 04': '上线、投放与持续优化', '4.9 step 05': '效果复盘与增长迭代',
  '4.10 基础建设': '基础建设', '4.10 持续增长': '持续增长', '4.10 全球拓展': '全球拓展', '4.10 fees per contract': '费用以定制方案和合同为准',
  '4.11 FAQ1': 'HUXENTECH提供哪些服务？', '4.11 FAQ2': '你们服务海外华人企业吗？', '4.11 FAQ3': '网站建设费用如何确定？', '4.11 FAQ4': 'SEO多久能看到效果？',
  '4.11 FAQ5': 'SEO与GEO有什么区别？', '4.11 FAQ6': '是否支持中文和多语言网站？', '4.11 FAQ7': '如何确定关键词目标和月度交付？', '4.11 FAQ8': '如何开始合作？',
  '4.11 no fixed ranking': '不承诺固定排名',
  '§7 总览': '总览', '§7 AI对话': 'AI对话', '§7 SEO工作台': 'SEO工作台', '§7 社媒工作台': '社媒工作台', '§7 内容条目': '内容条目', '§7 待审核': '待审核',
  '§7 SEO健康度': 'SEO健康度', '§7 搜索可见度': '搜索可见度', '§7 抓取与索引情况': '抓取与索引情况', '§7 页面优化与内容': '页面优化与内容', '§7 链接情况': '链接情况',
  '§7 网站速度与移动端体验': '网站速度与移动端体验', '§7 结构化数据': '结构化数据', '§7 优先处理以下问题': '优先处理以下问题', '§7 关键词机会': '关键词机会',
  '§7 目标市场': '目标市场', '§7 排名': '排名', '§7 向Willdou提问': '向Willdou提问', '§7 demo buttons labelled': '（演示）',
};
const HOME_FORBIDDEN = ['基金会', '友情链接', '非盟', 'KK 木材最大', '状态蜂巢', '卢米娜绽放', '伏桥汽车', '威尔杜', 'Be Found Globally'];
const SITE_FORBIDDEN = ['huxentech.com/en/', '威尔杜', '扫描我们的二维码', '获得免费的网站审核', '感言', '生长结果'];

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

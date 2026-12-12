# Round 2 — Chinese content, links and SEO: change log

All edits are made by [`build/zh-round2.py`](../build/zh-round2.py). Every replacement asserts its expected match count, so nothing changes silently. Follow-up edits are recorded below. The Next.js app (`nextjs/`) is regenerated from the updated HTML, and it is verified DOM-identical on all 132 routes.

Status key: ✅ done · ⚠️ needs owner input · 🔜 next phase

## §4 Chinese homepage (`zh/index.html`)

| Section | Change |
|---|---|
| Hero | Rewritten lead ("海外营销型网站建设、Google SEO、AI搜索优化（GEO）…"), eyebrow, CTA "免费网站诊断", trust row (国际化 / 中英双语 / AI赋能 / 数据驱动) ✅ |
| 4.5 Willdou AI | Title "不止于营销服务，更以自研AI技术提升执行效率。", body as specified, button "了解Willdou AI"; demo labelled "演示界面 / 示例数据" in three places, and the demo buttons are marked (演示) ✅ |
| §7 Willdou UI | 总览 · AI对话 · SEO工作台 · 社媒工作台 · 内容条目 · 待审核 · SEO健康度 · 搜索可见度 · 抓取与索引情况 · 页面优化与内容 · 链接情况 (no longer "友情链接") · 网站速度与移动端体验 · 结构化数据 · 优先处理以下问题 · 关键词机会 · 目标市场 · 排名 · 趋势 · 向Willdou提问 · 自动执行模式 (flagged as a demo feature). "Volume" is shown as 搜索量 with the note 示例数据, not 月搜索量, because the figures are illustrative. Market codes are fixed: AU was translated as "非盟" (African Union) and is now 澳大利亚. The chat prompts were in English and are now in Chinese ✅ |
| 4.6 Markets | Title "面向全球市场，制定本地化增长策略。" with the specified body, including the "不代表HUXENTECH在当地设有办公室" statement ✅ |
| 4.7 Cases | "真实项目，持续增长。"; brand names that had been translated literally are restored (KK TimberMax, StateHive, Lumina Blooms, VoltBridge Auto, KK Global Constructions) ✅ |
| 4.8 Industries | Rewritten cards; the industry names follow the glossary (制造业与出口, 医疗健康, 移民服务, 跨境电商 …) ✅ |
| 4.9 Process | 5 steps as specified, each stating what the client provides and what HUXENTECH delivers ✅ |
| 4.10 Engagement | 基础建设 / 持续增长 / 全球拓展; no prices; scope, timeline and fees are "以定制方案和合同为准" ✅ |
| 4.11 FAQ | All 8 questions and answers as specified ✅ |
| SEO | Chinese title, description and OG tags (previously in English) ✅ |

## §6 / §8 Site-wide (all 66 Chinese pages)
- ✅ Chrome and glossary: nav, mega menu, footer, CTAs (免费网站诊断 / 免费诊断), 客户评价 (was 感言), willdou.ai (was 威尔杜.ai), and the logo aria-label 首页.
- ✅ **Old-domain links removed site-wide, EN and ZH (266 → 0):**
  - WeChat links now go to the matching-language contact page;
  - case-study links go to the new `/work/<slug>/` and `/zh/work/<slug>/` pages;
  - "View original project page" buttons now link to contact and to all case studies.
- ✅ Every Chinese page has a self-referencing canonical. Hreflang return links were verified for all 66 pairs.
- ✅ Titles are normalised to "… | HUXENTECH", all unique. The contact and legal pages now have their own meta descriptions (previously four pages shared one). One H1 per page.
- ✅ **Free audit (§10):** a working form with website URL\*, target markets\* (multi-select), industry\*, name\*, work email\*, WhatsApp/phone, notes and privacy consent\* (linked to the privacy policy), plus a status message after submission.
- ✅ The contact form shows a status message, and the WeChat entry is a real action.
- ✅ Mobile: 0 overflow or horizontal-scroll issues across all 132 routes at 320, 375 and 390 px.

## ⚠️ Needs owner input
1. ~~WeChat QR code~~ ✅ Done. The owner-supplied QR, cropped to the code only (it decodes to the same u.wechat.com add-friend link as the original), is shown in a sticky right-edge WeChat button on all 132 pages and on both contact pages. Topbar and footer WeChat links go to the contact page QR.
2. **Chinese name of Fujian Jinkaili.** The old copy used two different spellings (福建金凯里 / 福建金开利). The English name is used until the correct Chinese name is confirmed.
3. **Form back end (§10).** Forms currently open the visitor's email app with a pre-filled draft. Server-side submission, spam protection, email notification and lead storage need a provider decision (for example a form or email service).
4. **GA4 / GSC conversion events (§14).** These need your property IDs.
5. **Line-by-line review by the Chinese content owner (§14),** as the document requires.

## §5 Inner pages: rewritten ✅
[`build/zh-inner.py`](../build/zh-inner.py) rebuilds 34 pages from page-specific Chinese content. It uses the same layout components (hero, split rows, service grid, insight band, FAQ, closing), so the design is unchanged:
- **12 industry pages (§5.2):** lead-generation challenges, an industry service mix, recommended website content, keyword direction (to be verified against tool data), compliance notes, related case study, 3 FAQs.
- **8 market pages (§5.3):** customer behaviour, channels, localisation (language, currency, time-zone overlap), local privacy and compliance law, a "not an office" statement, 3 FAQs.
- **8 core service pages (§5.1):** problems, scope, execution process, deliverables (quantities per contract), related services, FAQs.
- **6 case studies (§4.7):** facts from the English case data only. Results are "published only with client authorisation, with period, source and baseline". No figures are invented.

[`build/zh-hubs.py`](../build/zh-hubs.py) rewrites the services, industries, markets, case-study and knowledge-base hubs, plus the about, testimonials and solutions pages, into natural professional Chinese. It also standardises link labels (了解… instead of 探索…) and the footer CTA.

Every page has a unique title and meta description and exactly one H1; there are no broken internal links.

| Group | Pairwise similarity before | After |
|---|---|---|
| Markets (8) | 95% | **48%** |
| Industries (12) | 84% | **42%** |
| Case studies (6) | 82% | 64% (short pages with shared, required result wording) |
| Core services (8) | 57% | **30%** |

The remaining overlap is the shared page scaffolding: the FAQ about guarantees, CTAs and the result-authorisation notice.

The 12 secondary service pages (Facebook, Instagram, TikTok, …) received the glossary and wording fixes, but not a full rewrite; the document scopes "eight service detail pages".

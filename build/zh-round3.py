#!/usr/bin/env python3
"""
HUXENTECH Website Revision Guide – Round 3: Chinese homepage copy (§2), terminology (§3), CTA/footer (§2.7).
Every replacement asserts its match count. Run from the repo root: python3 build/zh-round3.py
"""
import glob, sys

def rep(s, old, new, count, where):
    n = s.count(old)
    if n != count: sys.exit(f'[{where}] expected {count}x, found {n}: {old[:70]!r}')
    return s.replace(old, new)

ARROW = '<i><svg viewBox="0 0 10 10" fill="none" stroke-width="1.6"><path d="M2 8 8 2M3.5 2H8v4.5"/></svg></i>'

HOME = [
    # §2.1 hero
    ('<h1 id="h1" data-split>让全球客户找到您。<br>跨越边界，持续增长。</h1>', '<h1 id="h1" data-split>让企业在全球市场持续增长</h1>', 1),
    ('我们为海外华人企业及出海中国品牌提供海外营销型网站建设、Google SEO、AI搜索优化（GEO）与数字营销服务。专业团队结合自研AI工具，帮助企业获取高质量询盘，实现可持续增长。',
     '从品牌官网建设到 Google SEO、社交媒体营销与 AI 搜索优化，HUXENTECH 帮助企业提升海外品牌曝光，获取更多优质客户。', 1),
    (f'<a class="btn btn-grad" href="/zh/free-website-audit/">免费网站诊断 {ARROW}</a>\n      <a class="btn btn-ghost" href="/zh/results/">查看增长成果</a>',
     f'<a class="btn btn-grad" href="/zh/contact/">预约免费咨询 {ARROW}</a>\n      <a class="btn btn-ghost" href="/zh/services/">查看我们的服务</a>', 1),
    # §2.2 service cards (the five that match HUXENTECH's services; the AI & automation card is kept)
    ('<p>以转化为导向的海外营销型网站，兼顾用户体验、加载速度与可衡量的业务成果。</p>', '<p>打造专业、高转化的企业官网</p>', 1),
    ('<p>通过技术优化、关键词研究与内容建设，持续提升自然搜索可见度。</p>', '<p>提升搜索排名，获取持续自然流量</p>', 1),
    ('<p>提升品牌与内容在AI搜索体验中被理解、发现和引用的机会。</p>', '<p>提升品牌在 AI 搜索与问答平台中的可见度</p>', 1),
    ('<p>基于数据制定Google Ads与Meta广告策略，覆盖真正有需求的受众。</p>', '<p>精准触达目标客户，提升获客效率</p>', 1),
    ('<p>围绕品牌故事与目标受众策划社媒内容，提升品牌认知与客户关系。</p>', '<p>通过持续内容运营扩大品牌影响力</p>', 1),
    # §2.6 Willdou AI section (brand name unchanged)
    ('<h2 id="ph" data-split>不止于营销服务，更以自研AI技术提升执行效率。</h2>', '<h2 id="ph" data-split>AI 驱动的数字营销增长平台</h2>', 1),
    ('<p>HUXENTECH将专业营销服务与Willdou AI技术结合，覆盖SEO研究、网站诊断、内容策划及社交媒体工作流等场景。我们以专业团队制定策略，并通过技术工具提升执行效率与协作质量。下方为演示界面，所示均为示例数据与模拟操作。</p>',
     '<p>Willdou AI 正在整合 SEO、GEO 与数字营销工作流程，帮助企业提升营销效率，实现更系统化的增长管理。以下内容为功能演示数据，仅用于展示平台能力。</p>', 1),
    ('<p class="wd-sub">演示界面 / 示例数据 · SEO、社媒与AI工作台集中一处</p>', '<p class="wd-sub">以下内容为功能演示数据，仅用于展示平台能力。</p>', 1),
    # §3 terminology in the SEO demo
    ('<th data-k="2">搜索量</th>', '<th data-k="2">月均搜索量</th>', 1),
    ('<th data-k="3">排名</th>', '<th data-k="3">关键词排名</th>', 1),
    ('<span>链接情况</span>', '<span>外链</span>', 1),
    # §2.5 delivery process
    ('<small>诊断</small><h3>需求沟通与现状诊断</h3><p>您提供业务目标与网站权限；我们诊断网站与营销现状，输出诊断结论。</p>',
     '<small>01</small><h3>需求沟通</h3><p>了解您的业务目标、目标市场与现状，明确合作重点。</p>', 1),
    ('<small>策略</small><h3>市场研究与策略制定</h3><p>您确认目标市场与客户群体；我们研究竞争与搜索需求，制定增长方案。</p>',
     '<small>02</small><h3>策略规划</h3><p>研究竞争与搜索需求，制定网站、搜索与营销方案。</p>', 1),
    ('<small>执行</small><h3>网站、内容与营销执行</h3><p>您提供产品资料并参与审核；我们完成网站、内容与营销物料的制作。</p>',
     '<small>03</small><h3>项目执行</h3><p>完成网站、内容与营销的制作，经您审核后上线与投放。</p>', 1),
    ('<small>上线</small><h3>上线、投放与持续优化</h3><p>您确认上线计划与预算；我们负责发布、投放及持续优化，并定期同步进展。</p>',
     '<small>04</small><h3>数据复盘</h3><p>按约定周期提供数据报告，评估效果与问题。</p>', 1),
    ('<small>增长</small><h3>效果复盘与增长迭代</h3><p>您参与阶段复盘；我们提供数据报告，并规划下一阶段的增长重点。</p>',
     '<small>05</small><h3>持续优化</h3><p>根据数据持续优化，规划下一阶段的增长重点。</p>', 1),
    # §2.4 engagement plans (no prices)
    ('每项合作均围绕您的目标、市场与资源定制。具体服务范围、数量、周期及费用以定制方案和合同为准。', '具体服务范围、执行周期及费用将根据企业目标和实际需求定制。', 1),
    ('<h3>基础建设</h3><p class="d">适合需要建立可信数字基础的企业。</p>', '<h3>基础合作</h3><p class="d">适合希望建立海外线上基础的企业。</p>', 1),
    ('<h3>持续增长</h3><p class="d">适合准备持续获取优质客户的企业。</p><div class="price">可见度 <small>+ 获客</small></div>',
     '<h3>增长合作</h3><p class="d">适合希望持续提升流量与询盘的企业。</p><div class="price">品牌曝光 <small>+ 客户获取</small></div>', 1),
    ('<h3>全球拓展</h3><p class="d">适合拓展新市场的企业。</p>', '<h3>全球增长</h3><p class="d">适合有多市场布局和长期增长目标的企业。</p>', 1),
]

# §2.7 CTA + footer: every Chinese page (homepage and inner footers)
SITE = [
    ('<h2 id="ch" data-split>准备好开启<br>您的全球增长之旅了吗？</h2>', '<h2 id="ch" data-split>准备好拓展海外市场了吗？</h2>'),
    ('<p>为拓展全球市场的企业提供网站建设、SEO、GEO及可衡量的数字增长服务。</p>',
     '<p>HUXENTECH 专注于海外网站建设、Google SEO、GEO 优化及数字营销服务，帮助企业建立海外品牌影响力并持续获取客户。</p>'),
]

files = sorted(glob.glob('zh/**/index.html', recursive=True))
for f in files:
    s0 = s = open(f, encoding='utf8').read()
    if f == 'zh/index.html':
        for a, b, n in HOME: s = rep(s, a, b, n, f)
    for a, b in SITE: s = rep(s, a, b, 1, f)
    # footer CTA buttons: primary → free consultation (contact form), secondary → free audit (no mailto)
    i = s.find('<h2 id="ch"'); j = s.find('</div>', s.find('class="ctas"', i))
    block = s[i:j]
    new = block.replace('href="/zh/free-website-audit/">免费网站诊断 ' + ARROW, 'href="/zh/contact/">预约免费咨询 ' + ARROW, 1) \
               .replace('<a class="btn btn-ghost" href="mailto:info@huxentech.com?subject=Consultation%20request">预约咨询</a>', '<a class="btn btn-ghost" href="/zh/free-website-audit/">免费网站诊断</a>', 1)
    if new == block or '预约免费咨询' not in new or 'mailto' in new: sys.exit(f'{f}: CTA buttons not matched')
    s = s[:i] + new + s[j:]
    # §3 terminology site-wide
    for a, b in [('元广告', 'Meta 广告'), ('友情链接', '外链'), ('关键词体积', '月均搜索量'), ('关键词职位', '关键词排名'), ('能见度 + 收购', '品牌曝光与客户获取')]:
        s = s.replace(a, b)
    if s != s0: open(f, 'w', encoding='utf8').write(s)
print(f'{len(files)} Chinese pages processed')

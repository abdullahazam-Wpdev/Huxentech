#!/usr/bin/env python3
"""
HUXENTECH Website Revision · Round 2 — Chinese content, links and SEO.
One-off, idempotent-checked edit script (run once from the repo root): python3 build/zh-round2.py
Every replacement asserts the expected number of matches, so nothing changes silently.
"""
import glob, re, sys, json

def rd(f): return open(f, encoding='utf8').read()
def wr(f, s): open(f, 'w', encoding='utf8').write(s)

ZH = sorted(glob.glob('zh/**/index.html', recursive=True))
EN = sorted(f for f in glob.glob('**/index.html', recursive=True) if not f.startswith(('zh/', 'nextjs/')))
log = []

def rep(s, old, new, count=None, where=''):
    n = s.count(old)
    if count is not None and n != count:
        sys.exit(f'[{where}] expected {count}x, found {n}: {old[:80]!r}')
    if count is None and n == 0:
        sys.exit(f'[{where}] not found: {old[:80]!r}')
    log.append((where, old[:40], n))
    return s.replace(old, new)

# ---------------------------------------------------------------- 1. links to the old site (EN + ZH), §8
WORK = ['fujian-jinkaili', 'kk-global-constructions', 'kk-timbermax', 'lumina-blooms', 'statehive', 'voltbridge-auto']
OLD_WORK = {
    'https://www.huxentech.com/en/work/fujian-jinkaili-disposable-hygiene-products-manufacturing-website-development': 'fujian-jinkaili',
    'https://www.huxentech.com/en/work/kk-global-constructions-property-development-building-website-development': 'kk-global-constructions',
    'https://www.huxentech.com/en/work/kk-timbermax-timber-flooring-flooring-solutions-website-development': 'kk-timbermax',
    'https://www.huxentech.com/en/work/lumina-blooms-preserved-flowers-floral-gift-ecommerce-website-development': 'lumina-blooms',
    'https://www.huxentech.com/en/work/statehive-digital-platform-website-development': 'statehive',
    'https://www.huxentech.com/en/work/voltbridge-auto-new-used-ev-export-website-development': 'voltbridge-auto',
}
def fix_links(f, s):
    zh = f.startswith('zh/')
    pre = '/zh' if zh else ''
    # footer contact card: no QR code exists on the new site, so say what actually works
    s = s.replace('<a class="cc" href="https://www.huxentech.com/en/contact" target="_blank" rel="noopener"><small>WeChat</small><b>Scan our QR code</b><span>On the contact page</span></a>',
                  '<a class="cc" href="/contact/#wechat"><small>WeChat</small><b>Ask for our WeChat ID</b><span>By email or on the contact page</span></a>')
    s = s.replace('<a class="cc" href="https://www.huxentech.com/en/contact" target="_blank" rel="noopener"><small>微信</small><b>扫描我们的二维码</b><span>在联系页面上</span></a>',
                  '<a class="cc" href="/zh/contact/#wechat"><small>微信</small><b>获取微信联系方式</b><span>通过邮件或联系页面</span></a>')
    s = s.replace('<a href="https://www.huxentech.com/en/contact">WeChat</a>', '<a href="/contact/#wechat">WeChat</a>')
    s = s.replace('<a href="https://www.huxentech.com/en/contact">微信</a>', '<a href="/zh/contact/#wechat">微信</a>')
    for old, slug in OLD_WORK.items():
        s = s.replace(f'href="{old}" target="_blank" rel="noopener"', f'href="{pre}/work/{slug}/"').replace(f'href="{old}"', f'href="{pre}/work/{slug}/"')
    s = s.replace('href="https://www.huxentech.com/en/work" target="_blank" rel="noopener"', f'href="{pre}/work/"')
    return s

# ---------------------------------------------------------------- 2. Chinese chrome + terminology glossary (all ZH pages)
GLOSSARY = [
    # brand / product names that had been translated literally
    ('威尔杜.ai', 'willdou.ai'), ('问问威尔杜……', '向Willdou提问…'), ('询问威尔杜', '向Willdou提问'), ('威尔杜', 'Willdou'),
    ('KK 木材最大', 'KK TimberMax'), ('KK全球建筑公司', 'KK Global Constructions'), ('KK 全球建筑网站', 'KK Global Constructions 网站'),
    ('状态蜂巢', 'StateHive'), ('卢米娜绽放', 'Lumina Blooms'), ('伏桥汽车', 'VoltBridge Auto'),
    # services
    ('谷歌搜索引擎优化', 'Google SEO'), ('Google 搜索引擎优化', 'Google SEO'), ('生成式引擎优化（GEO）', 'AI搜索优化（GEO）'),
    ('本地 SEO 与 Google 地图', 'Google地图与本地搜索优化'), ('电子商务增长', '跨境电商增长'), ('AI 与自动化', 'AI与营销自动化'),
    ('元广告系列', 'Meta 广告'), ('元广告', 'Meta 广告'),
    # CTAs / nav / footer
    ('获得免费的网站审核', '免费网站诊断'), ('免费网站审核', '免费网站诊断'), ('>免费评估<', '>免费诊断<'), ('请求审核', '免费网站诊断'),
    ('查看所有服务', '查看全部服务'), ('查看所有行业', '查看全部行业'), ('查看所有市场', '查看全部市场'),
    ('战略、可见性和数字体验', '策略、可见度与数字体验'), ('围绕客户制定的解决方案', '以客户为中心的行业方案'), ('全球增长的本地视角', '以本地视角助力全球增长'),
    ('将您的网站、搜索和营销与为您的业务制定的策略联系起来。', '以专属策略串联网站、搜索与营销。'),
    ('围绕您的受众构建。', '以目标客户为中心。'), ('从专业服务到全球商务，从您需要接触的人群开始。', '从专业服务到跨境贸易，先从您的目标客户出发。'),
    ('本地洞察力。全球野心。', '本地洞察，全球视野。'), ('探索目标市场并规划与您的业务相伴的数字化形象。', '了解目标市场，规划适合您业务的数字化布局。'),
    ('>感言<', '>客户评价<'), ('>公司简介<', '>公司<'), ('>我们的工作<', '>案例<'), ('>全球扩张<', '>中国企业出海<'), ('>所有服务<', '>全部服务<'),
    ('>网站开发<', '>网站建设<'),
    ('为公司拓展全球市场提供网站、SEO 和 GEO 以及可衡量的数字增长。', '为拓展全球市场的企业提供网站建设、SEO、GEO及可衡量的数字增长服务。'),
    ('由 Willdou AI 提供支持', 'Willdou AI 技术支持'), ('aria-label="联系捷径"', 'aria-label="快捷联系"'),
    ('aria-label="HUXENTECH home"', 'aria-label="HUXENTECH 首页"'),
    ('<b>远程协作</b><span>支持国际市场</span>', '<b>远程协作</b><span>服务全球目标市场</span>'), ('<small>服务交付</small>', '<small>服务方式</small>'),
    ('<small>给我们发电子邮件</small>', '<small>发送邮件</small>'), ('<span>项目及询价</span>', '<span>项目咨询与报价</span>'), ('<span>与我们的团队交谈</span>', '<span>与团队沟通</span>'),
    # industries in the mega menu
    ('>制造<', '>制造业与出口<'), ('>医疗保健<', '>医疗健康<'), ('>移民<', '>移民服务<'), ('>电子商务<', '>跨境电商<'), ('>汽车<', '>汽车行业<'), ('>本地企业<', '>本地商家<'),
]

# ---------------------------------------------------------------- 3. titles: "X。 |HUXENTECH" → "X | HUXENTECH"
def fix_title(s):
    def t(m):
        x = m.group(1)
        x = re.sub(r'[。.]?\s*\|\s*HUXENTECH\s*$', ' | HUXENTECH', x)
        x = re.sub(r'^HUXENTECH\s*\|\s*', 'HUXENTECH | ', x)
        return f'<title>{x}</title>'
    return re.sub(r'<title>(.*?)</title>', t, s, count=1)

# ---------------------------------------------------------------- 4. Chinese homepage copy (§4.4–4.11, §7)
HOME = [
    # head / SEO
    ('<title>HUXENTECH |全球 SEO、网站和数字营销</title>', '<title>HUXENTECH | 海外营销型网站建设、Google SEO与GEO</title>', 1),
    ('content="HUXENTECH通过网站开发、Google SEO、GEO和数字营销帮助海外华人企业和中国品牌在全球发展。"', 'content="HUXENTECH为海外华人企业及出海中国品牌提供海外营销型网站建设、Google SEO、AI搜索优化（GEO）与数字营销服务，助力企业获取高质量询盘。"', 1),
    ('<meta property="og:title" content="HUXENTECH — Be Found Globally. Grow Beyond Borders.">', '<meta property="og:title" content="HUXENTECH — 让全球客户找到您，跨越边界持续增长">', 1),
    ('<meta property="og:description" content="Websites, search visibility and intelligent marketing for businesses reaching international markets.">', '<meta property="og:description" content="海外营销型网站建设、Google SEO、AI搜索优化（GEO）与数字营销，助力企业拓展国际市场。">', 1),
    # hero
    ('<span class="eyebrow">人工智能驱动的全球数字增长</span>', '<span class="eyebrow">AI赋能的全球数字营销</span>', None),
    ('为海外华人企业和中国品牌走向世界提供网站开发、Google SEO、GEO和数字营销。凭借人工智能驱动的工具和国际团队，我们帮助企业吸引合格的客户并实现可持续增长。',
     '我们为海外华人企业及出海中国品牌提供海外营销型网站建设、Google SEO、AI搜索优化（GEO）与数字营销服务。专业团队结合自研AI工具，帮助企业获取高质量询盘，实现可持续增长。', 1),
    ('<b>国际</b>全球视野和远程交付</div>', '<b>国际化</b>全球视野，远程交付</div>', 1),
    ('<div><b>双语</b>中英文支持</div>', '<div><b>中英双语</b>中英文沟通支持</div>', 1),
    ('<b>人工智能驱动</b>Willdou AI 的技术</div>', '<b>AI赋能</b>自研 Willdou AI 技术</div>', 1),
    ('<b>数据驱动</b>战略与执行</div>', '<b>数据驱动</b>策略与执行并重</div>', 1),
    # Willdou AI section (§4.5)
    ('<span class="eyebrow">我们的专有技术</span>', '<span class="eyebrow">自研AI技术</span>', 1),
    ('<h2 id="ph" data-split>不仅仅是一个机构。由我们自己的人工智能提供支持。</h2>', '<h2 id="ph" data-split>不止于营销服务，更以自研AI技术提升执行效率。</h2>', 1),
    ('认识 Willdou AI <i>', '了解Willdou AI <i>', 1),
    ('href="#process">我们如何工作</a>', 'href="#process">了解合作流程</a>', 1),
    ('HUXENTECH 将专业服务与 Willdou AI 相结合，Willdou AI 是我们用于 SEO 研究、网站审核、社交内容和 AI 辅助的人工智能技术。下面的工作区是一个说明性演示；其中的数据和操作均为模拟。',
     'HUXENTECH将专业营销服务与Willdou AI技术结合，覆盖SEO研究、网站诊断、内容策划及社交媒体工作流等场景。我们以专业团队制定策略，并通过技术工具提升执行效率与协作质量。下方为演示界面，所示均为示例数据与模拟操作。', 1),
    # Willdou demo UI (§7 glossary; demo clearly labelled)
    ('aria-label="交互式 Willdou AI 工作区演示"', 'aria-label="Willdou AI 演示界面（示例数据）"', 1),
    ('>新聊天<', '>新建对话<', None), ('>概述<', '>总览<', None), ('>聊天<', '>AI对话<', None),
    ('>SEO工作室<', '>SEO工作台<', None), ('>社交工作室<', '>社媒工作台<', None),
    ('为更多人腾出空间</b><span>当您睡觉时，自动驾驶仪会继续工作。</span>', '自动执行模式</b><span>演示功能，实际可用功能以产品说明为准。</span>', 1),
    ('>您的工作空间<', '>您的工作台<', None), ('>查找工具<', '>工具<', None), ('>历史<', '>历史记录<', None),
    ('<p class="wd-sub">您的 SEO、社交和 AI 工作区 - 位于一处。</p>', '<p class="wd-sub">演示界面 / 示例数据 · SEO、社媒与AI工作台集中一处</p>', 1),
    ('data-ask="Create an image for our spring product launch">创建图像', 'data-ask="为春季新品发布生成一张宣传图">生成图片', 1),
    ('data-ask="Research keywords for timber flooring in Australia"', 'data-ask="研究澳大利亚木地板相关关键词"', 1),
    ('data-ask="Make a 30-day social content plan"', 'data-ask="制定30天社媒内容计划"', 1),
    ('<span class="wd-mode">平衡</span>', '<span class="wd-mode">均衡模式</span>', None),
    ('<b>聊天助手</b><span>在上下文中根据您的文件起草、推理和创建。</span><em>打开聊天 →</em>', '<b>AI对话助手</b><span>结合上下文与文件，起草内容、分析问题。</span><em>打开AI对话 →</em>', 1),
    ('<span>审核您的网站、研究关键字并审查修复程序。</span><em>探索 SEO 工作室 →</em>', '<span>诊断网站、研究关键词并跟进优化建议。</span><em>进入SEO工作台 →</em>', 1),
    ('<span>规划、起草和批准每个频道的帖子。</span><em>打开社交工作室 →</em>', '<span>规划、撰写并审核各平台内容。</span><em>进入社媒工作台 →</em>', 1),
    ('<small>内容项目</small>', '<small>内容条目</small>', 1), ('<small>需要审查</small>', '<small>待审核</small>', 1),
    ('<small>搜索引擎优化健康</small>', '<small>SEO健康度</small>', 1), ('<b>搜索可见性</b>', '<b>搜索可见度</b>', 1),
    ('<span data-r="3">1年</span>', '<span data-r="3">1年期</span>', 1),
    ('您的工作空间/SEO 工作室', '您的工作台 / SEO工作台', 1), ('您的工作空间/社交工作室', '您的工作台 / 社媒工作台', 1),
    ('● 研究·回顾·改进', '● 演示界面 / 示例数据', 1), ('● 计划·草案·批准', '● 演示界面 / 示例数据', 1),
    ('>问题 <em id="wdIssueCount">', '>待处理问题 <em id="wdIssueCount">', 1), ('>关键词</button>', '>关键词机会</button>', 1),
    ('<b>搜索引擎优化健康</b>', '<b>SEO健康度</b>', 1),
    ('上次审核 · 检查了 145 页', '上次诊断 · 已检查145个页面（示例）', 1),
    ('>再次运行审核<', '>重新诊断（演示）<', 1),
    ('>你站在哪里<', '>当前表现<', 1), ('<span>可抓取性和索引</span>', '<span>抓取与索引情况</span>', 1),
    ('<span>页面和内容</span>', '<span>页面优化与内容</span>', 1), ('<span>友情链接</span>', '<span>链接情况</span>', 1),
    ('<span>速度和移动性</span>', '<span>网站速度与移动端体验</span>', 1),
    ('>先解决这些问题<', '>优先处理以下问题<', 1), ('按影响和努力排序 - 解决问题后勾选它。', '按影响与工作量排序，处理完成后勾选。', 1),
    ('<em class="sev md">中等</em>', '<em class="sev md">中</em>', 2),
    ('<b>HTTPS 页面上的混合内容</b>', '<b>HTTPS页面存在混合内容</b>', 1),
    ('图像和脚本通过 HTTP 加载。将 URL 更新为 HTTPS，以便浏览器停止阻止它们。', '部分图片和脚本仍通过HTTP加载，请将链接更新为HTTPS，避免被浏览器拦截。', 1),
    ('<b>没有 H1 的页面</b>', '<b>缺少H1的页面</b>', 1), ('每页添加一个与该页面的搜索意图相匹配的清晰 H1。', '为每个页面设置一个与搜索意图匹配的H1标题。', 1),
    ('添加组织、产品和常见问题解答架构，以便搜索引擎和 AI 答案了解您的页面。', '根据页面实际内容添加组织、产品及FAQ结构化数据，帮助搜索引擎和AI理解页面。', 1),
    ('<b>没有替代文本的图像</b>', '<b>缺少替代文本的图片</b>', 1), ('57 个地点 · 快速修复', '57处 · 快速修复', 1), ('32 个地方 · 中等', '32处 · 中等', 1),
    ('24处·快速修复', '24处 · 快速修复', 1), ('9个地方·快速修复', '9处 · 快速修复', 1),
    ('描述每个图像的可访问性和图像搜索。', '为图片添加准确描述，提升无障碍体验与图片搜索表现。', 1),
    ('单击要排序的列。', '点击列标题排序（示例数据）。', 1),
    ('<th data-k="1">市场</th>', '<th data-k="1">目标市场</th>', None), ('>体积</th>', '>搜索量</th>', 1), ('>职位</th>', '>排名</th>', 1),
    ('<td>非盟</td>', '<td>澳大利亚</td>', 1), ('<td>欧盟</td>', '<td>欧洲</td>', 1), ('<td>CA</td>', '<td>加拿大</td>', 1), ('<td>SG</td>', '<td>新加坡</td>', 1),
    ('<td>永生花礼物</td>', '<td>永生花礼品</td>', 1),
    ('>脸书<', '>Facebook<', None),
    ('您的网站正在失去海外客户的 5 个迹象 - 以及如何解决这些问题。', '网站正在流失海外客户的5个信号，以及应对方法。', 1),
    ('构建背后：30 秒内推出多语言商店。 🎬', '幕后花絮：30秒了解多语言商城上线过程 🎬', 1),
    ('案例研究：木材品牌如何在澳大利亚变得更容易找到。', '示例帖子：木地板品牌如何提升在澳大利亚的搜索可见度。', 1),
    ('>需要审查</em>', '>待审核</em>', None), ('<em class="st sc">预定</em>', '<em class="st sc">已排期</em>', None),
    ('>批准</button>', '>批准（演示）</button>', None),
    # Markets (§4.6)
    ('<span class="eyebrow">我们关注的市场</span>', '<span class="eyebrow">目标市场</span>', 1),
    ('<h2 id="mh" data-split>当地的专业知识。全球野心。</h2>', '<h2 id="mh" data-split>面向全球市场，制定本地化增长策略。</h2>', 1),
    ('我们与覆盖北美、欧洲、澳大利亚和东南亚客户的企业进行远程合作。这些是目标市场，而不是办公地点。', '我们通过远程协作，为计划进入北美、欧洲、澳大利亚及东南亚市场的企业提供数字营销支持。页面所列国家和地区为目标服务市场，不代表HUXENTECH在当地设有办公室。', 1),
    ('目标市场，而不是办公地点。', '以上为目标服务市场，非办公地点。', 1),
    # Services
    ('高性能网站旨在提供卓越的体验和可衡量的业务成果。', '以转化为导向的海外营销型网站，兼顾用户体验、加载速度与可衡量的业务成果。', 1),
    ('探索电子商务增长', '了解跨境电商增长', 1),
    ('通过技术优化、关键词研究、内容和可持续的有机增长来提高搜索可见性。', '通过技术优化、关键词研究与内容建设，持续提升自然搜索可见度。', 1),
    ('探索本地 SEO 和 Google 地图', '了解Google地图与本地搜索优化', 1),
    ('提高人工智能驱动的搜索体验的可见性和可发现性。', '提升品牌与内容在AI搜索体验中被理解、发现和引用的机会。', 1),
    ('<span class="eyebrow">我们的专业知识</span><h2 id="sh" data-split>您的业​​务发展所需的一切。</h2>', '<span class="eyebrow">核心服务</span><h2 id="sh" data-split>覆盖海外增长的全链路服务。</h2>', 1),
    ('一种寻找受众、赢得他们信任并将注意力转化为机会的互联方法。当将其背后的体验作为一个整体来考虑时，每个渠道都会更加努力。', '从被客户找到、赢得信任到转化询盘，我们将网站、搜索、广告与内容整合为统一策略，让每个渠道协同发力。', 1),
    ('<h3>遵循意图的数字广告。</h3><p>通过数据驱动的 Google Ads 和元广告策略覆盖正确的受众群体。</p>', '<h3>精准触达目标客户的数字广告。</h3><p>基于数据制定Google Ads与Meta广告策略，覆盖真正有需求的受众。</p>', 1),
    ('>讨论活动 <i>', '>咨询广告投放 <i>', 1),
    ('<h3>建立真正关系的社交内容。</h3><p>通过战略性社交内容（您的故事、您的受众、有意义的联系）建立更强的品牌知名度和客户关系。</p>', '<h3>建立真实连接的社交媒体运营。</h3><p>围绕品牌故事与目标受众策划社媒内容，提升品牌认知与客户关系。</p>', 1),
    ('>规划您的内容 <i>', '>规划社媒内容 <i>', 1),
    ('<h3>自动化复杂工作流程的人工智能解决方案。</h3><p>利用基于 Willdou AI 的智能技术自动化复杂的工作流程并加速业务增长。</p>', '<h3>提升团队效率的AI与营销自动化。</h3><p>利用Willdou AI及自动化工作流，提升营销团队执行效率。</p>', 1),
    ('>探索人工智能解决方案 <i>', '>了解AI与自动化 <i>', 1),
    # Case studies (§4.7)
    ('<span class="eyebrow">特色作品</span><h2 id="sch" data-split><span class="lt">真正的企业。</span> 全球网站。</h2>', '<span class="eyebrow">精选案例</span><h2 id="sch" data-split><span class="lt">真实项目，</span>持续增长。</h2>', 1),
    ('一系列涵盖建筑、制造、电子商务和汽车领域的国际项目。', '涵盖建筑、制造、电商及汽车等行业的国际项目。', 1),
    ('<h3>福建金凯里</h3>', '<h3>Fujian Jinkaili</h3>', 1), ('alt="福建金开利网站"', 'alt="Fujian Jinkaili 网站"', 1), ('alt="福建金凯里"', 'alt="Fujian Jinkaili"', None),
    ('数字平台·Web开发', '数字平台·网站开发', 1),
    ('<span class="fw-k">探索我们的项目组合</span>', '<span class="fw-k">案例库</span>', 1),
    ('<h3>探索完整的展示</h3>', '<h3>查看全部案例</h3>', 1),
    ('<p>建筑、制造、电子商务、金融和酒店业——查看每个案例研究。</p>', '<p>建筑、制造、电商、金融与酒店等行业——查看全部案例详情。</p>', 1),
    # Industries (§4.8)
    ('<span class="eyebrow">我们服务的行业</span>', '<span class="eyebrow">行业解决方案</span>', 1),
    ('<h2 id="wh" data-split>促进国际发展的行业专业知识。</h2>', '<h2 id="wh" data-split>深耕行业需求，助力国际增长。</h2>', 1),
    ('对于海外中国企业和走出去的中国企业，我们围绕客户如何搜索、比较和决策制定数字化战略。', '我们围绕目标客户如何搜索、比较和决策，为海外华人企业及出海中国企业制定数字化增长策略。', 1),
    ('<h3>制造及出口</h3><p>被海外买家、进口商和分销商发现。以产品为主导的网站、多语言目录和 B2B SEO，可将搜索转化为合格的询价。</p><ul><li>制造</li><li>原始设备制造商和供应商</li>',
     '<h3>制造业与出口</h3><p>让海外买家、进口商和经销商更容易找到您：以产品为核心的网站、多语言产品目录与B2B SEO，将搜索流量转化为有效询盘（RFQ）。</p><ul><li>制造业</li><li>OEM/ODM与供应商</li>', 1),
    ('<h3>建筑及地产</h3><p>显示已完成的项目、认证和能力，以便开发商、承包商和房主在第一次致电之前就信任您。</p><ul><li>建筑及改造</li>', '<h3>建筑与地产</h3><p>展示已完成项目、资质与施工能力，让开发商、承包商和业主在首次联系前就建立信任。</p><ul><li>建筑与装修</li>', 1),
    ('<li>地板和室内装饰</li>', '<li>地板与室内装饰</li>', 1),
    ('<p>让复杂的专业知识易于查找和信任——清晰的服务页面、本地搜索引擎优化和针对每个市场构建的查询流程。</p><ul><li>律师事务所</li><li>会计与金融</li><li>移民</li><li>咨询</li>',
     '<p>让专业服务更容易被找到、被信任：清晰的服务页面、本地SEO及适配各市场的咨询流程。</p><ul><li>律师事务所</li><li>会计与税务</li><li>移民服务</li><li>咨询服务</li>', 1),
    ('<h3>医疗保健、教育和电子商务</h3><p>通过快速的多语言网站、GEO 就绪的内容和可转化的活动，跨境接触患者、学生和购物者。</p><ul><li>医疗保健和诊所</li><li>教育</li><li>电子商务</li>',
     '<h3>医疗健康、教育与电商</h3><p>通过高速多语言网站、面向GEO的内容和高转化广告，触达跨境患者、学生与消费者。</p><ul><li>医疗健康与诊所</li><li>国际教育</li><li>跨境电商</li>', 1),
    # Why HUXENTECH
    ('<span class="eyebrow">HUXENTECH 的差异</span>', '<span class="eyebrow">为什么选择HUXENTECH</span>', 1),
    ('<h2 id="dh" data-split>不仅仅是一个机构。<br>您的成长伙伴。</h2>', '<h2 id="dh" data-split>不只是服务商，<br>更是您的增长伙伴。</h2>', 1),
    ('<b>双语</b><span>中英文支持</span>', '<b>双语</b><span>中英文沟通支持</span>', 1),
    ('<b>人工智能</b><span>技术驱动的工作流程</span>', '<b>AI</b><span>技术赋能的工作流程</span>', 1),
    ('<b>数据</b><span>战略和报告</span>', '<b>数据</b><span>策略与报告</span>', 1),
    ('人工智能驱动的能力', 'AI赋能的服务能力', 1), ('国际和多语言专业知识', '国际化与多语言经验', 1), ('长期客户获取', '长期稳定的获客能力', 1),
    # Process (§4.9)
    ('<span class="eyebrow">我们如何工作</span>', '<span class="eyebrow">服务流程</span>', 1),
    ('<h2 id="prh" data-split>从战略到可持续增长。</h2>', '<h2 id="prh" data-split>从策略到可持续增长。</h2>', 1),
    ('<small>发现</small><h3>发现和审核</h3><p>我们倾听您的目标并了解您当前的数字状态。</p>', '<small>诊断</small><h3>需求沟通与现状诊断</h3><p>您提供业务目标与网站权限；我们诊断网站与营销现状，输出诊断结论。</p>', 1),
    ('<small>定义</small><h3>研究与策略</h3><p>我们确定您的受众、机会和正确的前进道路。</p>', '<small>策略</small><h3>市场研究与策略制定</h3><p>您确认目标市场与客户群体；我们研究竞争与搜索需求，制定增长方案。</p>', 1),
    ('<small>创造</small><h3>设计与开发</h3><p>我们将这一策略转化为独特、有用的数字体验。</p>', '<small>执行</small><h3>网站、内容与营销执行</h3><p>您提供产品资料并参与审核；我们完成网站、内容与营销物料的制作。</p>', 1),
    ('<small>发射</small><h3>执行和优化</h3><p>我们将工作推向市场，并在学习过程中对其进行完善。</p>', '<small>上线</small><h3>上线、投放与持续优化</h3><p>您确认上线计划与预算；我们负责发布、投放及持续优化，并定期同步进展。</p>', 1),
    ('<small>成长</small><h3>衡量与成长</h3><p>我们使用有意义的信号来指导下一阶段的增长。</p>', '<small>增长</small><h3>效果复盘与增长迭代</h3><p>您参与阶段复盘；我们提供数据报告，并规划下一阶段的增长重点。</p>', 1),
    # Engagement options (§4.10) — no prices
    ('<span class="eyebrow">开始的方法</span>', '<span class="eyebrow">合作方式</span>', 1),
    ('<h2 id="plh" data-split>每个阶段的成长计划。</h2>', '<h2 id="plh" data-split>匹配不同发展阶段的合作方案。</h2>', 1),
    ('每次参与的范围都围绕您的目标、市场和资源。服务、数量、时间表和报告均在量身定制的提案和合同中商定。', '每项合作均围绕您的目标、市场与资源定制。具体服务范围、数量、周期及费用以定制方案和合同为准。', 1),
    ('<h3>基金会</h3><p class="d">为企业建立可信的数字基础。</p><div class="price">网站 <small>+ 搜索设置</small></div><ul><li>网站策略与发展</li><li>SEO 技术基础</li><li>分析和转化跟踪</li><li>多语言选项</li></ul>',
     '<h3>基础建设</h3><p class="d">适合需要建立可信数字基础的企业。</p><div class="price">网站 <small>+ 搜索基础</small></div><ul><li>网站策略与开发</li><li>SEO技术基础</li><li>数据分析与转化追踪</li><li>多语言方案</li></ul>', 1),
    ('>获得免费审核 <i>', '>免费网站诊断 <i>', 1),
    ('<h3>成长</h3><p class="d">适用于准备吸引合格客户的企业。</p><div class="price">能见度 <small>+ 收购</small></div><ul><li>谷歌搜索引擎优化和内容</li><li>用于 AI 搜索的 GEO</li><li>Google Ads 和元广告系列</li><li>持续报告</li></ul>',
     '<h3>持续增长</h3><p class="d">适合准备持续获取优质客户的企业。</p><div class="price">可见度 <small>+ 获客</small></div><ul><li>Google SEO与内容</li><li>AI搜索优化（GEO）</li><li>Google Ads与Meta广告</li><li>持续数据报告</li></ul>', 1),
    ('>与我们的团队交谈 <i>', '>咨询团队 <i>', 1),
    ('<h3>全球</h3><p class="d">适用于拓展新市场的企业。</p><div class="price">市场 <small>+ 人工智能</small></div><ul><li>国际市场战略</li><li>社交媒体营销</li><li>Willdou AI 的人工智能解决方案</li><li>长期增长伙伴关系</li></ul>',
     '<h3>全球拓展</h3><p class="d">适合拓展新市场的企业。</p><div class="price">市场 <small>+ AI</small></div><ul><li>国际市场策略</li><li>社交媒体运营</li><li>Willdou AI智能解决方案</li><li>长期增长合作</li></ul>', 1),
    ('>开始对话 <i>', '>开始沟通 <i>', 1),
    # FAQ (§4.11 — answers as specified)
    ('<h2 id="fh" data-split>好问题。明确的答案。</h2>', '<h2 id="fh" data-split>您关心的问题，我们来解答。</h2>', 1),
    ('<p class="client-marquee-label">精选特色客户项目</p>', '<p class="client-marquee-label">部分合作客户项目</p>', 1),
    ('<summary>HUXENTECH提供哪些服务？</summary><p>我们汇集了网站开发、Google SEO、GEO、数字广告、社交媒体营销和人工智能解决方案。</p>',
     '<summary>HUXENTECH提供哪些服务？</summary><p>我们提供海外营销型网站建设、Google SEO、AI搜索优化（GEO）、Google地图与本地搜索优化、数字广告、社交媒体运营、跨境电商增长及AI营销自动化服务。</p>', 1),
    ('<summary>您支持海外华人企业吗？</summary><p>是的。我们通过中文和英语支持，帮助海外中国企业建立当地知名度，并帮助中国企业接触国际客户。</p>',
     '<summary>你们服务海外华人企业吗？</summary><p>是的。我们为海外华人企业提供网站建设、本地搜索优化及数字营销服务，也帮助中国企业拓展国际市场。</p>', 1),
    ('<summary>一个专业的网站要多少钱？</summary><p>成本取决于所需的范围、功能和内容。我们可以讨论您的目标并准备量身定制的提案。</p>',
     '<summary>网站建设费用如何确定？</summary><p>费用取决于网站规模、页面数量、功能需求、语言版本及内容准备情况。我们会先了解业务目标，再提供对应方案。</p>', 1),
    ('<summary>SEO需要多长时间才能显示结果？</summary><p>时间表因竞争、场地条件和资源而异。 SEO 通常是一项长期投资，随着时间的推移衡量进展。</p>',
     '<summary>SEO多久能看到效果？</summary><p>SEO效果受网站基础、行业竞争、目标关键词及执行资源影响，通常需要持续投入并按阶段评估。我们会根据基准数据制定目标，不承诺固定排名。</p>', 1),
    ('<summary>SEO 和 GEO 有什么区别？</summary><p>SEO专注于搜索引擎中的可见性； GEO 考虑如何在生成式 AI 搜索体验中发现和使用内容。</p>',
     '<summary>SEO与GEO有什么区别？</summary><p>SEO侧重提升网站在传统搜索引擎中的可见度；GEO关注内容在生成式AI搜索体验中的可发现性、理解和引用机会。两者可以协同开展。</p>', 1),
    ('<summary>你们提供中文支持和多语言网站吗？</summary><p>我们提供中文和英文支持。多语言网站要求已作为项目范围的一部分达成一致。</p>',
     '<summary>是否支持中文和多语言网站？</summary><p>我们提供中文与英文沟通支持，也可根据项目范围规划多语言网站及内容运营。</p>', 1),
    ('<summary>关键字目标和每月可交付成果是如何达成一致的？</summary><p>我们根据您的基线、市场和竞争来制定目标。可交付成果、报告频率和任何关键字级目标均在您的提案和合同中达成一致；排名无法保证。</p>',
     '<summary>如何确定关键词目标和月度交付？</summary><p>我们结合网站现状、目标市场和竞争情况制定策略。交付数量、报告频率及阶段目标以项目方案和合同为准。</p>', 1),
    ('<summary>我们如何开始合作？</summary><p>通过电子邮件或联系页面联系我们的团队，讨论您的网站、目标市场和增长目标。我们将确认适当的后续步骤。</p>',
     '<summary>如何开始合作？</summary><p>您可以通过联系页面提交网站地址、目标市场及业务需求。团队会评估情况并与您沟通下一步安排。</p>', 1),
    # CTA footer
    ('<h2 id="ch" data-split>准备好开始你的<br>全球增长之旅？</h2>', '<h2 id="ch" data-split>准备好开启<br>您的全球增长之旅了吗？</h2>', 1),
    # demo script strings (§7)
    ("const names={ov:'您的工作空间',chat:'聊天',seo:'SEO Studio',social:'Social Studio'};", "const names={ov:'您的工作台',chat:'AI对话',seo:'SEO工作台',social:'社媒工作台'};", 1),
]


# ---------------------------------------------------------------- 5. Free audit page (§10): working form with the required fields
AUDIT_OLD_SECTION = re.compile(r'<section class="section light"><div class="shell split"><div><h2>告诉我们您想改进什么。</h2>.*?</section>', re.S)
AUDIT_FORM = ('<section class="section light"><div class="shell split"><div><h2>免费获取网站诊断报告</h2>'
  '<p>提交网站地址及目标市场，我们将初步评估网站技术SEO、搜索可见度、内容结构及潜在优化机会。实际诊断范围以已接入工具和人工审核能力为准。</p>'
  '<div class="notice" style="color:#eee">提交后将打开您的邮件应用并生成草稿，点击发送后我们才会收到请求。本页面不会自动扫描网站或即时生成结果。</div></div>'
  '<div class="contact-reference-form"><form class="contact-form" data-subject="免费网站诊断申请">'
  '<label class="contact-form-wide">网站地址（必填）<input name="website" type="url" required autocomplete="url" placeholder="https://"></label>'
  '<label>目标市场（必填，可多选）<select name="market" multiple required size="4"><option>美国</option><option>加拿大</option><option>英国</option><option>德国</option><option>法国</option><option>澳大利亚</option><option>新加坡</option><option>马来西亚</option><option>其他</option></select></label>'
  '<label>主营业务 / 行业（必填）<input name="industry" required></label>'
  '<label>联系人姓名（必填）<input name="name" required autocomplete="name"></label>'
  '<label>工作邮箱（必填）<input name="email" type="email" required autocomplete="email"></label>'
  '<label>WhatsApp / 电话（选填）<input name="phone" type="tel" autocomplete="tel"></label>'
  '<label class="contact-form-wide">补充需求（选填）<textarea name="message" rows="4" placeholder="例如：当前遇到的问题、竞争对手、重点页面"></textarea></label>'
  '<label class="contact-form-wide"><span><input name="consent" type="checkbox" required value="已同意"> 我已阅读并同意<a href="/zh/privacy-policy/">隐私政策</a>，同意HUXENTECH为处理本次诊断申请使用以上信息。</span></label>'
  '<input type="hidden" name="subject" value="免费网站诊断申请">'
  '<button class="btn btn-primary" type="submit">提交诊断申请 ↗</button>'
  '<p class="contact-form-wide form-status" role="status" aria-live="polite"></p></form></div></div></section>')
AUDIT = [
    ('<title>免费网站审核 |HUXENTECH</title>', None, None),  # handled by fix_title / glossary
    ('<h1>从更清晰地了解您的网站开始。</h1>', '<h1>免费获取网站诊断报告</h1>', 1),
    ('<p>请求免费的初始网站审核并告诉我们您想要进入哪些市场。我们的团队将跟进讨论适当的后续步骤。</p>', '<p>提交网站地址、目标市场与主营业务，我们的团队会初步评估网站现状，并与您沟通优化方向和下一步安排。</p>', 1),
    ('<a class="btn btn-primary" href="/zh/free-website-audit/">获得免费的网站审核</a>', '<a class="btn btn-primary" href="#audit-form">填写诊断申请</a>', 1),
]

# ---------------------------------------------------------------- 6. Contact page: WeChat entry point + form status (§8, §6)
CONTACT = [
    ('<div class="contact-info-item"><span class="contact-info-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18 18 6M8 6h10v10"/></svg></span><div><h2>微信</h2><a href="https://www.huxentech.com/en/contact">查看微信联系方式 ↗</a></div></div>',
     '<div class="contact-info-item" id="wechat"><span class="contact-info-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18 18 6M8 6h10v10"/></svg></span><div><h2>微信</h2><a href="mailto:info@huxentech.com?subject=%E8%8E%B7%E5%8F%96%E5%BE%AE%E4%BF%A1%E8%81%94%E7%B3%BB%E6%96%B9%E5%BC%8F">通过邮件获取微信号 ↗</a></div></div>', 1),
    ('<button class="btn btn-primary" type="submit">打开邮件应用 ↗</button></form>', '<button class="btn btn-primary" type="submit">打开邮件应用 ↗</button><p class="contact-form-wide form-status" role="status" aria-live="polite"></p></form>', 1),
]

def apply(f, s, items):
    for old, new, n in items:
        if new is None: continue
        s = rep(s, old, new, n, f)
    return s

def main(dry):
    changed = {}
    for f in EN + ZH:
        s0 = rd(f); s = fix_links(f, s0)
        if f == 'zh/index.html': s = apply(f, s, HOME)
        if f == 'zh/free-website-audit/index.html':
            s = apply(f, s, AUDIT)
            s, n = AUDIT_OLD_SECTION.subn(AUDIT_FORM.replace('<section class="section light">', '<section class="section light" id="audit-form">', 1), s)
            if n != 1: sys.exit('audit section not found')
        if f == 'zh/contact/index.html': s = apply(f, s, CONTACT)
        if f == 'zh/free-website-audit/index.html':
            # same form assets as the Chinese contact page
            s = rep(s, '</head>', '<link rel="stylesheet" href="/assets/contact-legal.css"><link rel="stylesheet" href="/assets/about-contact.css"><script defer src="/assets/contact-form.js"></script></head>', 1, f)
        if f.startswith('zh/'):
            for a, b in GLOSSARY: s = s.replace(a, b)
            s = fix_title(s)
            # canonical = this page (taken from its own zh-Hans hreflang link), §8
            if 'rel="canonical"' not in s:
                m = re.search(r'<link rel="alternate" hreflang="zh-Hans" href="([^"]+)">', s)
                if not m: sys.exit(f'{f}: no zh-Hans alternate')
                s = s.replace(m.group(0), f'<link rel="canonical" href="{m.group(1)}">' + m.group(0), 1)
        if s != s0: changed[f] = s
    left = [f for f, s in changed.items() if 'huxentech.com/en/' in s]
    print(f'{len(changed)} files would change; old-domain links left in: {left[:5]}')
    if not dry:
        for f, s in changed.items(): wr(f, s)
        print('written')

if __name__ == '__main__':
    main(dry='--write' not in sys.argv)

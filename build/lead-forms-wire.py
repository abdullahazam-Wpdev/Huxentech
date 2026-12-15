#!/usr/bin/env python3
"""Round 3 §5: wire the shared lead-form client (build/lead-form.js) into every form and update form markup.
Run once from the repo root: python3 build/lead-forms-wire.py  (then node build/build.mjs)."""
import sys

def rd(f): return open(f, encoding='utf8').read()
def wr(f, s): open(f, 'w', encoding='utf8').write(s)
def need(cond, msg):
    if not cond: sys.exit(msg)

HP_EN = '<label aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden">Leave this field empty<input name="hp" tabindex="-1" autocomplete="off"></label>'
HP_ZH = '<label aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden">请留空<input name="hp" tabindex="-1" autocomplete="off"></label>'

# 1) English runtime: mailto block -> lead forms
p = 'build/runtime.js'; s = rd(p)
if '/*@@LEADFORM@@*/' not in s:
    i = s.index('/* mailto forms */'); j = s.index('/* article table of contents */')
    s = s[:i] + "/* lead forms: real submission (/api/contact/) with success / error states */\n/*@@LEADFORM@@*/\ninitLeadForms($$('form[data-mailto]'));\n\n" + s[j:]
    wr(p, s)

# 2) build.mjs: inline lead-form.js into pages.js; English contact + audit form markup
p = 'build/build.mjs'; s = rd(p)
a = "rd('build/runtime.js').replace('/*@@FIELD@@*/', fieldJs)"
if "@@LEADFORM@@" not in s:
    need(s.count(a) == 2, f'runtime replace count {s.count(a)}')
    s = s.replace(a, a + ".replace('/*@@LEADFORM@@*/', rd('build/lead-form.js'))")
start = '<form class="xform" data-mailto data-subject="Website enquiry">'
if start in s:
    i = s.index(start); j = s.index('</form>', i) + len('</form>')
    mk = "${Object.values(MK).map(m=>`<option>${esc(m.name)}</option>`).join('')}"
    new = ('<form class="xform" data-mailto data-subject="Website enquiry" data-form="contact" data-services-required>'
           '<label>Full name (required)<input name="name" required autocomplete="name" placeholder="Jane Chen"></label>'
           '<label>Company (optional)<input name="company" autocomplete="organization" placeholder="Company name"></label>'
           '<label>Work email (required)<input name="email" type="email" required autocomplete="email" placeholder="jane@company.com"></label>'
           '<label>Phone (optional)<input name="phone" type="tel" autocomplete="tel"></label>'
           f'<label>Target market (optional)<select name="market"><option value="">Select a market</option>{mk}<option>Several markets</option><option>Other</option></select></label>\n'
           "  ${pick('services',['Website','SEO','GEO','Advertising','Social media','E-commerce','AI'])}\n"
           '  <label class="wide">Project details (optional)<textarea name="message" rows="4" placeholder="Tell us about your goals, target markets and timeline."></textarea></label><input type="hidden" name="subject" value="Website enquiry">' + HP_EN + '\n'
           '  <button class="btn btn-grad" type="submit">Submit enquiry ${BI}</button><p class="xform-note xform-status" role="status" aria-live="polite"></p><p class="xform-note">By submitting, you agree to be contacted about your enquiry. See our <a href="/privacy-policy/" style="text-decoration:underline">privacy policy</a>.</p></form>')
    s = s[:i] + new + s[j:]
s = s.replace("${name==='services'?'What do you need help with?':'Which markets?'}", "${name==='services'?'Services needed (required, choose one or more)':'Which markets?'}")
a = '<form class="xform" data-mailto data-subject="Free website audit request">'
if a in s:
    i = s.index(a); j = s.index('</form>', i)
    seg = s[i:j].replace(a, '<form class="xform" data-mailto data-subject="Free website audit request" data-form="audit">', 1)
    k = seg.index('<button'); seg = seg[:k] + HP_EN + seg[k:]
    need('<p class="xform-note xaudit-trust">' in seg, 'audit trust note not found')
    seg = seg.replace('<p class="xform-note xaudit-trust">', '<p class="xform-note xform-status" role="status" aria-live="polite"></p><p class="xform-note xaudit-trust">', 1)
    s = s[:i] + seg + s[j:]
wr(p, s)

# 3) Chinese contact form: Round 3 §5 fields and labels
f = 'zh/contact/index.html'; s = rd(f)
if 'data-services-required' not in s:
    i = s.index('<form class="contact-form">'); j = s.index('</form>', i) + 7
    SVC = ['海外营销型网站建设', 'Google SEO', 'AI搜索优化（GEO）', 'Google地图与本地搜索优化', '数字广告', '社交媒体运营', '跨境电商增长', 'AI与营销自动化', '其他']
    MKT = ['美国', '加拿大', '英国', '德国', '法国', '澳大利亚', '新加坡', '马来西亚', '多个市场', '其他']
    new = ('<form class="contact-form" data-form="contact" data-services-required data-subject="网站咨询">'
           '<label>姓名（必填）<input name="name" required autocomplete="name"></label>'
           '<label>公司名称（选填）<input name="company" autocomplete="organization"></label>'
           '<label>工作邮箱（必填）<input name="email" type="email" required autocomplete="email"></label>'
           '<label>联系电话（选填）<input name="phone" type="tel" autocomplete="tel"></label>'
           '<label>目标市场（选填）<select name="market"><option value="">请选择</option>' + ''.join(f'<option>{m}</option>' for m in MKT) + '</select></label>'
           '<label class="contact-form-wide">需要的服务（必填，可多选）<select name="services" multiple required size="5">' + ''.join(f'<option>{x}</option>' for x in SVC) + '</select></label>'
           '<label class="contact-form-wide">项目需求（选填）<textarea name="message" rows="5"></textarea></label>'
           '<input type="hidden" name="subject" value="网站咨询">' + HP_ZH +
           '<button class="btn btn-primary" type="submit">提交需求</button>'
           '<p class="contact-form-wide form-status" role="status" aria-live="polite"></p></form>')
    s = s[:i] + new + s[j:]
    s = s.replace('<p>填写以下信息，您的邮件应用将打开一封待发送的邮件。</p>', '<p>填写以下信息并提交，HUXENTECH 团队会尽快与您沟通。</p>')
    wr(f, s)

# 4) Chinese audit form: honeypot, form kind, accurate note
f = 'zh/free-website-audit/index.html'; s = rd(f)
if 'name="hp"' not in s:
    a = '<input type="hidden" name="subject" value="免费网站诊断申请">'
    need(s.count(a) == 1, 'zh audit subject input')
    s = s.replace(a, a + HP_ZH)
    s = s.replace('<form class="contact-form" data-subject="免费网站诊断申请">', '<form class="contact-form" data-form="audit" data-subject="免费网站诊断申请">')
    s = s.replace('提交后将打开您的邮件应用并生成草稿，点击发送后我们才会收到请求。本页面不会自动扫描网站或即时生成结果。', '提交后，我们的团队会人工审核您的网站并与您联系。本页面不会自动扫描网站或即时生成结果。')
    wr(f, s)

# 5) Chinese static form script = shared client + init
wr('assets/contact-form.js', '(()=>{\n' + rd('build/lead-form.js') + "\ninitLeadForms([...document.querySelectorAll('.contact-form')]);\n})();\n")
print('lead forms wired')

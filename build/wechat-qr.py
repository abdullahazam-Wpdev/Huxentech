#!/usr/bin/env python3
"""
WeChat QR (from the live huxentech.com sticky button, /media/wechat-qr.webp):
  1. sticky right-edge WeChat button with a QR card on every page (EN + ZH). Native <details> element:
     no JavaScript needed, keyboard accessible, identical in the static site and the Next.js build;
  2. QR shown on both contact pages; WeChat wording made accurate again.
Run from the repo root: python3 build/wechat-qr.py   (then: node build/build.mjs to rebuild English inner pages)
"""
import glob, sys

ICON = ('<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" style="display:block">'
        '<path fill="url(#hxg)" d="M9.5 4C5.4 4 2 6.8 2 10.3c0 2 1.1 3.7 2.8 4.9L4.2 17.5l2.6-1.4c.8.2 1.7.4 2.7.4h.4a5.6 5.6 0 0 1-.2-1.5c0-3.5 3.3-6.3 7.4-6.3h.3C16.8 6.1 13.5 4 9.5 4Zm-2.4 3.6a.95.95 0 1 1 0 1.9.95.95 0 0 1 0-1.9Zm4.8 0a.95.95 0 1 1 0 1.9.95.95 0 0 1 0-1.9Z"/>'
        '<path fill="url(#hxg)" d="M17.1 10.1c-3.3 0-5.9 2.2-5.9 5 0 2.7 2.6 5 5.9 5 .7 0 1.4-.1 2-.3l2 1.1-.5-1.8c1.4-.9 2.4-2.4 2.4-4 0-2.8-2.6-5-5.9-5Zm-2 2.9a.8.8 0 1 1 0 1.6.8.8 0 0 1 0-1.6Zm4 0a.8.8 0 1 1 0 1.6.8.8 0 0 1 0-1.6Z"/></svg>')

def widget(zh):
    label, title, hint, alt = (('微信', '微信扫码联系', '打开微信，扫一扫添加', 'HUXENTECH 微信二维码') if zh else
                               ('WeChat', 'Chat with us on WeChat', 'Open WeChat and scan to add us', 'HUXENTECH WeChat QR code'))
    return ('<details class="wxfab" style="position:fixed;right:0;top:50%;transform:translateY(-50%);z-index:90">'
            f'<summary aria-label="{title}" style="list-style:none;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:6px;padding:12px 9px 11px 11px;background:#14111fe6;color:#fff;border:1px solid #ffffff26;border-right:0;border-radius:14px 0 0 14px;box-shadow:0 12px 32px #0000004d;font-size:12px;font-weight:600;line-height:1;backdrop-filter:blur(10px)">'
            f'{ICON}{label}</summary>'
            f'<div role="dialog" aria-label="{title}" style="position:absolute;right:calc(100% + 12px);top:50%;transform:translateY(-50%);width:188px;padding:14px 14px 12px;background:#fff;color:#191522;border-radius:16px;box-shadow:0 20px 50px #00000066;text-align:center">'
            f'<b style="display:block;font-size:13px;margin-bottom:10px">{title}</b>'
            f'<img src="/media/wechat-qr.webp" alt="{alt}" width="156" height="156" loading="lazy" decoding="async" style="display:block;width:156px;height:156px;margin:0 auto;border-radius:8px">'
            f'<span style="display:block;font-size:12px;color:#6b6478;margin-top:8px">{hint}</span></div></details>')

def rep(s, old, new, count, where):
    n = s.count(old)
    if n != count: sys.exit(f'[{where}] expected {count}x, found {n}: {old[:70]!r}')
    return s.replace(old, new)

def inject(f, s, zh):
    if 'class="wxfab"' in s: return s
    i = s.rfind('</footer>')  # the site footer is the last footer in the document
    if i < 0: sys.exit(f'{f}: no footer')
    return s[:i] + widget(zh) + s[i:]

# accurate footer card wording (QR now exists on the contact pages and in the sticky button)
CARDS = [('<a class="cc" href="/contact/#wechat"><small>WeChat</small><b>Ask for our WeChat ID</b><span>By email or on the contact page</span></a>',
          '<a class="cc" href="/contact/#wechat"><small>WeChat</small><b>Scan our QR code</b><span>On the contact page</span></a>'),
         ('<a class="cc" href="/zh/contact/#wechat"><small>微信</small><b>获取微信联系方式</b><span>通过邮件或联系页面</span></a>',
          '<a class="cc" href="/zh/contact/#wechat"><small>微信</small><b>扫码添加微信</b><span>二维码见联系页面</span></a>')]

ZH_CONTACT_OLD = '<div><h2>微信</h2><a href="mailto:info@huxentech.com?subject=%E8%8E%B7%E5%8F%96%E5%BE%AE%E4%BF%A1%E8%81%94%E7%B3%BB%E6%96%B9%E5%BC%8F">通过邮件获取微信号 ↗</a></div>'
ZH_CONTACT_NEW = ('<div><h2>微信</h2><p>打开微信扫一扫，添加我们</p>'
                  '<img src="/media/wechat-qr.webp" alt="HUXENTECH 微信二维码" width="132" height="132" loading="lazy" decoding="async" style="display:block;width:132px;height:132px;margin-top:10px;border-radius:8px;border:1px solid #e6e1ee"></div>')

files = sorted(f for f in glob.glob('**/index.html', recursive=True) if not f.startswith('nextjs/'))
n = 0
for f in files:
    zh = f.startswith('zh/')
    s0 = s = open(f, encoding='utf8').read()
    for a, b in CARDS: s = s.replace(a, b)
    if f == 'zh/contact/index.html': s = rep(s, ZH_CONTACT_OLD, ZH_CONTACT_NEW, 1, f)
    # English inner pages are rebuilt from index.html's footer by build.mjs; inject into the two homepages + all ZH pages
    if zh or f == 'index.html': s = inject(f, s, zh)
    if s != s0: open(f, 'w', encoding='utf8').write(s); n += 1
print(f'{n} files updated')

# English contact page (generator source): WeChat item opens the QR in the page lightbox
p = 'build/build.mjs'; s = open(p, encoding='utf8').read()
a = "['mailto:info@huxentech.com?subject=WeChat%20contact%20request','chat','WeChat','Request our WeChat ID by email']"
b = "['/media/wechat-qr.webp','chat','WeChat','Scan our WeChat QR code']"
if a in s:
    s = s.replace(a, b)
    a2 = """].map(c=>`<li${c[2]==='WeChat'?' id="wechat"':''}><a href="${c[0]}"${c[0].startsWith('http')"""
    b2 = """].map(c=>`<li${c[2]==='WeChat'?' id="wechat"':''}><a href="${c[0]}"${c[2]==='WeChat'?' data-lightbox':''}${c[0].startsWith('http')"""
    s = rep(s, a2, b2, 1, p)
    open(p, 'w', encoding='utf8').write(s); print('build.mjs: WeChat item → QR lightbox')

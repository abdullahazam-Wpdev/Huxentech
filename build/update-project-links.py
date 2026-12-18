#!/usr/bin/env python3
"""Separate project preview and detail links without nesting interactive elements."""
from html import escape
from pathlib import Path
import re

PROJECTS = {
    'kk-global-constructions': 'https://kkglobalconstructions.com/',
    'kk-timbermax': 'https://kktimbermax.com.au/',
    'fujian-jinkaili': 'https://fjjinkaili.com/',
    'statehive': 'https://statehive.com/',
    'lumina-blooms': 'https://luminabloomsyp.com/',
    'voltbridge-auto': 'https://vbgauto.com/',
}
CSS = '''<style id="project-actions-css">
.project-card{position:relative;min-width:0}.project-card>a:first-child{width:100%;height:100%}.project-card .preview-label{display:inline-block;margin-top:7px;color:#fff;text-decoration:underline;text-underline-offset:4px;font-size:13px;font-weight:600}.project-card .project-detail{position:absolute;right:26px;bottom:26px;z-index:4;display:grid;place-items:center;width:48px;height:48px;min-width:48px;border:0;border-radius:14px;background:linear-gradient(135deg,#ab96ff,#65a4ff);color:#fff;transition:transform .45s}.project-card .project-detail:hover{transform:rotate(-45deg)}.project-card .project-detail svg{width:14px;height:14px;stroke:currentColor;fill:none}.project-card .project-detail:focus-visible{outline:3px solid #fff;outline-offset:3px}.xwork>.project-card{aspect-ratio:16/11}.xwork>.project-card.hide{display:none}.xwork>.project-card>a:first-child{aspect-ratio:auto}.xwork>.project-card>a.project-detail{position:absolute;display:grid;overflow:visible;aspect-ratio:auto;isolation:auto}.xwork>.project-card>a.project-detail:after{content:none}.project-card .cap{padding-right:88px}.showcase-project-card{flex:0 0 min(58vw,720px)}.showcase-project-card>.scard{display:block;width:100%;height:100%}@media(max-width:760px){.showcase-project-card{flex-basis:86vw;scroll-snap-align:center}.project-card .project-detail{right:16px;bottom:16px;width:40px;height:40px;min-width:40px}.project-card .cap{padding-right:68px}}
</style>'''


def transform(path: Path, home: bool) -> None:
    text = path.read_text()
    chinese = path.parts[0] == 'zh'
    marker = '<style id="project-actions-css">'
    if marker in text:
        raise ValueError(f'{path}: already transformed')
    selector = r'<a\b[^>]*class="scard"[^>]*>.*?</a>' if home else r'<a\b[^>]*data-cat="[^"]+"[^>]*>.*?</a>'
    cards = list(re.finditer(selector, text, re.S))
    assert len(cards) == (6 if home else 85), (path, len(cards))

    def card(match):
        value = match.group(0)
        start = value[:value.index('>') + 1]
        href = re.search(r'\bhref="([^"]+)"', start).group(1)
        detail = href if href.startswith('/work/') or href.startswith('/zh/work/') else None
        slug = href.rstrip('/').split('/')[-1] if detail else ''
        source = PROJECTS.get(slug)
        preview_only = False
        if not detail:
            source = href
            if href.startswith('/media/showcase/'):
                preview_only = True
        if detail and not source:
            raise ValueError(f'No website URL for {slug}')
        name_match = re.search(r'<h3>(.*?)</h3>', value, re.S)
        name = re.sub('<[^>]+>', '', name_match.group(1)) if name_match else 'project'
        label = ('查看图片' if chinese else 'View image') if preview_only else ('预览网站' if chinese else 'Preview website')
        value = re.sub(r'\bhref="[^"]+"', f'href="{escape(source, quote=True)}"', value, count=1)
        value = re.sub(r'\s+target="[^"]*"|\s+rel="[^"]*"', '', value)
        value = value.replace('<a ', '<a target="_blank" rel="noopener noreferrer" ', 1)
        if not home:
            cat = re.search(r'\sdata-cat="([^"]+)"', value).group(1)
            hidden = bool(re.search(r'\bclass="hide"', value[:value.index('>')]))
            value = re.sub(r'\sdata-cat="[^"]+"', '', value, count=1)
            value = re.sub(r'\sclass="hide"', '', value, count=1)
            wrapper = f'<div class="project-card{" hide" if hidden else ""}" data-cat="{escape(cat, quote=True)}">'
        else:
            wrapper = '<div class="project-card showcase-project-card">'
        value, count = re.subn(r'<span class="go">.*?</span>', '', value, count=1, flags=re.S)
        assert count == 1
        value = value.replace('</h3>', f'</h3><span class="preview-label">{label} ↗</span>', 1)
        if not detail:
            value = re.sub(r'<div class="cat">(?:Website showcase · (?:Preview website|View image) ↗|网站作品 · (?:预览网站|查看图片) ↗)</div>', '', value, count=1)
        arrow = ''
        if detail:
            aria = ('查看案例详情：' if chinese else 'View case study: ') + name
            arrow = f'<a class="project-detail" href="{escape(detail, quote=True)}" aria-label="{escape(aria, quote=True)}"><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 11 11 3M4 3h7v7" stroke-width="1.6"/></svg></a>'
        return wrapper + value + arrow + '</div>'

    text = re.sub(selector, card, text, flags=re.S)
    text = text.replace('</head>', CSS + '\n</head>', 1)
    for domain in ('cdnjs.cloudflare.com', 'cdn.jsdelivr.net'):
        text = re.sub(r'<link rel="preconnect" href="https://' + re.escape(domain) + r'" crossorigin>\s*', '', text)
    path.write_text(text)


for filename in ('index.html', 'zh/index.html', 'work/index.html', 'zh/work/index.html'):
    transform(Path(filename), filename in ('index.html', 'zh/index.html'))

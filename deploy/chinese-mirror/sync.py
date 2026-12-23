#!/usr/bin/env python3
"""Publish the Chinese mirror from a restricted read-only site export."""
import fcntl
import hashlib
import io
import os
from pathlib import Path
import re
import shutil
import subprocess
import tarfile
import tempfile
from xml.sax.saxutils import escape

STATE = Path('/home/cn.huxentech.com/mirror-state')
ROOT = Path('/home/cn.huxentech.com/public_html')
SSH = ['ssh', '-T', '-i', '/root/.ssh/huxen-cn-sync', '-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=yes', '-o', 'UserKnownHostsFile=/root/.ssh/huxen-cn-known-hosts', 'huxen1453@187.124.221.212']


def run():
    STATE.mkdir(parents=True, exist_ok=True)
    with (STATE / 'sync.lock').open('w') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        manifest = subprocess.check_output(SSH + ['manifest'], timeout=60).decode().strip()
        if not re.fullmatch(r'[0-9a-f]{64}\s+-', manifest):
            raise RuntimeError('Invalid source manifest')
        signature = manifest + ' ' + hashlib.sha256(Path(__file__).read_bytes()).hexdigest()
        marker = STATE / 'manifest'
        if marker.exists() and marker.read_text().strip() == signature:
            print('Chinese mirror is current')
            return
        archive = subprocess.check_output(SSH + ['archive'], timeout=180)
        with tempfile.TemporaryDirectory(prefix='huxen-cn-', dir=str(STATE)) as temp:
            temp = Path(temp)
            with tarfile.open(fileobj=io.BytesIO(archive), mode='r:gz') as bundle:
                for member in bundle.getmembers():
                    path = Path(member.name)
                    if path.is_absolute() or '..' in path.parts or not (member.isfile() or member.isdir()) or path.parts[0] not in ('zh', 'assets', 'media'):
                        raise RuntimeError('Unsafe source archive member')
                bundle.extractall(temp)
            stage = temp / 'site'
            shutil.move(temp / 'zh', stage)
            shutil.move(temp / 'assets', stage / 'assets')
            shutil.move(temp / 'media', stage / 'media')
            pages = list(stage.rglob('index.html'))
            if len(pages) < 60 or not (stage / 'contact/index.html').is_file():
                raise RuntimeError('Incomplete source export')
            for page in pages:
                text = page.read_text(encoding='utf-8')
                text = text.replace('https://www.huxentech.com/zh/', 'https://cn.huxentech.com/').replace('https://huxentech.com/zh/', 'https://cn.huxentech.com/')
                text = text.replace('href="/zh/', 'href="/').replace("href='/zh/", "href='/")
                def english(match):
                    return re.sub(r'href="(/[^\"]*)"', lambda x: 'href="https://www.huxentech.com' + x[1] + '"', match.group(), count=1)
                text = re.sub(r'<a\b[^>]*(?:hreflang="en"|lang="en")[^>]*>', english, text)
                page.write_text(text, encoding='utf-8')
            for script in (stage / 'assets/contact-form.js', stage / 'assets/v2/pages.js'):
                data = script.read_text(encoding='utf-8')
                if "fetch('/api/contact/'" not in data:
                    raise RuntimeError('Contact script has changed: ' + str(script))
                script.write_text(data.replace("fetch('/api/contact/'", "fetch('https://www.huxentech.com/api/contact/'"), encoding='utf-8')
            urls = []
            for page in pages:
                if 'noindex' in page.read_text(encoding='utf-8').lower():
                    continue
                route = str(page.relative_to(stage))[:-len('index.html')]
                urls.append('  <url><loc>https://cn.huxentech.com/' + escape(route) + '</loc></url>')
            (stage / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + '\n'.join(sorted(urls)) + '\n</urlset>\n', encoding='utf-8')
            (stage / 'robots.txt').write_text('User-agent: *\nAllow: /\n\nSitemap: https://cn.huxentech.com/sitemap.xml\n', encoding='utf-8')
            # Root and its excluded hosting files are managed independently of the mirror.
            subprocess.run(['rsync', '-a', '--delete', '--delay-updates', '--exclude=/.well-known/', '--exclude=/.htaccess', str(stage) + '/', str(ROOT) + '/'], check=True, timeout=180)
            subprocess.run(['chown', '-R', 'cnhux3330:nobody', str(ROOT)], check=True, timeout=180)
            current = subprocess.check_output(SSH + ['manifest'], timeout=60).decode().strip()
            if current == manifest:
                tmp = STATE / 'manifest.tmp'
                tmp.write_text(signature + '\n')
                os.replace(tmp, marker)
            print('Published', len(pages), 'Chinese pages')


if __name__ == '__main__':
    run()

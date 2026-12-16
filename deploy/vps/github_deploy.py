#!/usr/bin/env python3
"""Deploy changed, tracked public files from a Git repository to the static site."""

import fcntl
import io
import os
from pathlib import Path, PurePosixPath
import re
import subprocess
import sys
import tarfile
import tempfile

ROOT = Path(os.environ.get('HUXEN_SITE_ROOT', '/home/huxentech.com/public_html')).resolve()
STATE = Path(os.environ.get('HUXEN_DEPLOY_STATE', '/home/huxentech.com/github-deploy'))
REPO = STATE / 'repository.git'
MARKER = STATE / 'deployed-commit'
PAGE_ROOTS = {'about', 'contact', 'cookie-policy', 'free-website-audit', 'industries', 'insights', 'markets', 'privacy-policy', 'results', 'services', 'solutions', 'terms-of-service', 'testimonials', 'work', 'zh'}
ASSET_EXTS = {'.css', '.js', '.svg', '.png', '.jpg', '.jpeg', '.webp', '.gif', '.ico', '.woff', '.woff2', '.ttf', '.otf', '.mp4', '.webm', '.json', '.txt'}


def git(*args, check=True):
    return subprocess.run(['git', '--git-dir', str(REPO), *args], stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=check)


def allowed(path):
    p = PurePosixPath(path)
    if p.is_absolute() or any(part in ('', '.', '..') or part.startswith('.') for part in p.parts):
        return False
    if not re.fullmatch(r'[A-Za-z0-9_./-]+', path):
        return False
    if path in ('index.html', 'robots.txt', 'sitemap.xml', 'llms.txt'):
        return True
    if p.parts[0] in PAGE_ROOTS and p.name == 'index.html':
        return True
    return p.parts[0] in ('assets', 'media') and p.suffix.lower() in ASSET_EXTS


def content(rev, path):
    entry = git('ls-tree', rev, '--', path).stdout
    if not entry:
        return None
    if not entry.startswith(b'100644 blob ') and not entry.startswith(b'100755 blob '):
        raise RuntimeError('Unsupported Git file type: ' + path)
    data = git('show', rev + ':' + path).stdout
    if path.endswith('.html'):
        data = data.replace(b'https://huxentech1122.vercel.app', b'https://www.huxentech.com').replace(b'noindex, nofollow', b'index, follow')
    return data


def destination(path):
    target = ROOT.joinpath(*PurePosixPath(path).parts)
    if target.is_symlink():
        raise RuntimeError('Refusing symbolic link: ' + path)
    parent = target.parent.resolve()
    if parent != ROOT and ROOT not in parent.parents:
        raise RuntimeError('Path escapes site root: ' + path)
    return target


def atomic_write(path, data, mode=0o644):
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, temporary = tempfile.mkstemp(prefix='.github-deploy-', dir=path.parent)
    try:
        with os.fdopen(fd, 'wb') as stream:
            stream.write(data)
            stream.flush()
            os.fsync(stream.fileno())
        os.chmod(temporary, mode)
        os.replace(temporary, path)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


def deploy(old, new):
    names = git('diff', '--no-renames', '--name-only', '-z', old, new).stdout.decode().split('\0')
    changes = []
    for name in names:
        if not name or not allowed(name):
            continue
        target = destination(name)
        if target.exists() and not target.is_file():
            raise RuntimeError('Destination is not a file: ' + name)
        before, after = content(old, name), content(new, name)
        current = target.read_bytes() if target.exists() else None
        if current == after:
            continue
        if current != before:
            raise RuntimeError('Live file differs from deployed Git version: ' + name)
        changes.append((name, target, current, after, target.stat().st_mode & 0o777 if current is not None else 0o644))
    backup = STATE / 'backups' / (old[:12] + '-' + new[:12] + '.tar.gz')
    backup.parent.mkdir(parents=True, exist_ok=True)
    with tarfile.open(backup, 'w:gz') as archive:
        for name, _, current, _, mode in changes:
            if current is not None:
                info = tarfile.TarInfo(name)
                info.size, info.mode = len(current), mode
                archive.addfile(info, io.BytesIO(current))
    applied = []
    try:
        for name, target, before, after, mode in changes:
            if after is None:
                target.unlink()
            else:
                atomic_write(target, after, mode)
            applied.append((target, before, mode))
        atomic_write(MARKER, (new + '\n').encode())
    except BaseException:
        for target, before, mode in reversed(applied):
            if before is None:
                target.unlink(missing_ok=True)
            else:
                atomic_write(target, before, mode)
        raise
    return len(changes)


def main():
    STATE.mkdir(parents=True, exist_ok=True)
    with (STATE / 'deploy.lock').open('w') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        if not MARKER.exists():
            raise RuntimeError('No verified deployment baseline; refusing to guess.')
        git('fetch', '--quiet', 'origin', 'main:refs/heads/main')
        old, new = MARKER.read_text().strip(), git('rev-parse', 'refs/heads/main').stdout.decode().strip()
        if old != new:
            with (STATE / 'site-publish.lock').open('w') as site_lock:
                fcntl.flock(site_lock, fcntl.LOCK_EX)
                count = deploy(old, new)
            print(f'Deployed {new[:12]}: {count} public files')


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        print('Deployment stopped:', error, file=sys.stderr)
        sys.exit(1)

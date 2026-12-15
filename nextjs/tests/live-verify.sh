#!/usr/bin/env bash
# Full verification against the DEPLOYED sites (static = original, Next.js = migration).
# Usage: bash tests/live-verify.sh <output-dir>
set -u
OUT=${1:-live-report}; mkdir -p "$OUT"
export ORIG_URL=https://huxentech1122.vercel.app
export NEXT_URL=https://huxentech-nextjs.vercel.app
cd "$(dirname "$0")/.."

echo "## 1 DOM parity (live Next.js vs HTML source)";            node tests/structure/dom-parity.mjs 2>&1 | tail -1
echo "## 2 Static site = repository files";                       python3 - <<'EOF'
import glob,urllib.request,os
os.chdir('..')
fs=[f for f in sorted(glob.glob('**/index.html',recursive=True)) if not f.startswith('nextjs')]
same=sum(urllib.request.urlopen('https://huxentech1122.vercel.app/'+f[:-len('index.html')],timeout=30).read()==open(f,'rb').read() for f in fs)
print(f'static live identical to committed files: {same}/{len(fs)}')
EOF
echo "## 3 Round 2 + Round 3 acceptance (live)";                  node tests/structure/zh-round2-acceptance.mjs 2>&1 | tail -3
echo "## 3b Production SEO audit (live Next.js)";                BASE=$NEXT_URL node tests/structure/seo-audit.mjs 2>&1 | tail -4
echo "## 3c Production SEO audit (live static)";                 BASE=$ORIG_URL node tests/structure/seo-audit.mjs 2>&1 | tail -4
echo "## 3d Page-by-page review (source)";                       node tests/structure/page-review.mjs 2>&1 | tail -1
echo "## 4 Mobile overflow (live Next.js)";                       node tests/structure/mobile-overflow.mjs 2>&1 | tail -3
echo "## 4b Mobile overflow (live static)";                       NEXT_URL=$ORIG_URL node tests/structure/mobile-overflow.mjs 2>&1 | tail -3
echo "## 5 Behaviour + accessibility (live static vs live Next.js)"; npx playwright test --project=chromium --project=firefox 2>&1 | grep -E "passed|failed|flaky|✘" | tail -12
echo "## 6 Pixel diff live static vs live Next.js (Chromium)";    node tests/visual/compare.mjs --browsers chromium --routes key --viewports 1440,390 --jobs 3 --out "$OUT/visual" 2>&1 | grep -E "^(FAIL|ERR)|pass this run"
echo "## 7 Core Web Vitals (live)";                               node tests/perf/vitals.mjs --runs 3 --out "$OUT/perf" 2>&1 | tail -13
echo "## done"

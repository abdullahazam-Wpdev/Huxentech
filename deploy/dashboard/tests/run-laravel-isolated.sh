#!/bin/sh
set -eu
package_dir=$1
source_app=$2
task_dir=$(mktemp -d /tmp/huxen-admin-test.XXXXXX)
task_pid=""
cleanup() {
    if [ -n "$task_pid" ]; then kill "$task_pid" 2>/dev/null || true; fi
    rm -rf "$task_dir"
}
trap cleanup EXIT
mkdir "$task_dir/app" "$task_dir/site" "$task_dir/revisions"
mkdir -p "$task_dir/site/media" "$task_dir/site/work" "$task_dir/site/services" "$task_dir/site/zh/work"
printf '<!doctype html><html><body><div class="project-card" data-cat="test"><a href="https://example.com/"><img src="/media/test.webp"><div><h3>Example project</h3></div></a></div></body></html>' > "$task_dir/site/work/index.html"
cp "$task_dir/site/work/index.html" "$task_dir/site/zh/work/index.html"
printf "<html><body>Service</body></html>" > "$task_dir/site/services/index.html"
cp -a "$source_app"/artisan "$source_app"/app "$source_app"/bootstrap "$source_app"/config "$source_app"/database "$source_app"/resources "$source_app"/routes "$source_app"/vendor "$source_app"/composer.json "$task_dir/app/"
cd "$task_dir/app"
mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs app/Support/HuxenDashboard resources/views/admin/website tests
cp "$package_dir/src/PageText.php" "$package_dir/src/PageSeo.php" "$package_dir/src/PublisherClient.php" app/Support/HuxenDashboard/
cp "$package_dir/src/WebsiteController.php" app/Http/Controllers/Admin/
cp "$package_dir/views/"*.blade.php resources/views/admin/website/
cp "$package_dir/routes.php" routes/website.php
python3 -c 'from pathlib import Path; p=Path("resources/views/admin/layout.blade.php"); s=p.read_text(); marker="    @stack(\x27styles\x27)\n</head>"; s=s.replace(marker,"    @stack(\x27styles\x27)\n    @include(\x27admin.website.admin-theme\x27)\n</head>",1) if "admin.website.admin-theme" not in s else s; marker="            @yield(\x27content\x27)"; p.write_text(s.replace(marker,"            @include(\x27admin.website.legacy-notice\x27)\n"+marker,1) if "admin.website.legacy-notice" not in s else s)'
cp "$package_dir/tests/LaravelIntegrationTest.php" tests/
python3 -c 'from pathlib import Path; p=Path("routes/web.php"); s=p.read_text(); marker="Route::get(\047/{path?}\047"; p.write_text(s.replace(marker,"require __DIR__ . \047/website.php\047;\n"+marker,1) if "/website.php" not in s else s)'
touch database/test.sqlite
printf 'APP_ENV=testing\nAPP_KEY=base64:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=\nAPP_DEBUG=false\nSESSION_DRIVER=array\nCACHE_STORE=array\nLOG_CHANNEL=stderr\nDB_CONNECTION=sqlite\nDB_DATABASE=%s/database/test.sqlite\n' "$task_dir/app" > .env
rm -f bootstrap/cache/*.php
php artisan route:list --path=admin/website --json | php -r '$r=json_decode(stream_get_contents(STDIN),true); if(count($r)!==9)exit(1); foreach($r as $x){if(!in_array("Illuminate\\Auth\\Middleware\\Authenticate",$x["middleware"],true))exit(2);} echo "Website routes require authentication\n";'
php artisan view:cache >/dev/null
printf '<!doctype html><html><head><title>Original title</title></head><body>Original</body></html>' > "$task_dir/site/index.html"
HUXEN_PUBLISH_SOCKET="$task_dir/publisher.sock" HUXEN_SITE_ROOT="$task_dir/site" HUXEN_REVISIONS="$task_dir/revisions" php "$package_dir/src/publisher.php" >"$task_dir/worker.log" 2>&1 &
task_pid=$!
for n in 1 2 3 4 5; do [ -S "$task_dir/publisher.sock" ] && break; sleep 0.2; done
php tests/LaravelIntegrationTest.php "$task_dir/publisher.sock"

#!/bin/sh
# Install only after the isolated test suite passes. Run as root on the VPS.
set -eu
deploy_dir=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
package_dir="$deploy_dir/dashboard"
app_dir=/home/api.huxentech.com/app
site_dir=/home/huxentech.com
backup="$site_dir/dashboard-install-backup-$(date -u +%Y%m%d%H%M%S)"
[ "$(id -u)" = 0 ] || { echo 'Run as root.' >&2; exit 1; }
for path in "$app_dir/routes/website.php" "$app_dir/app/Http/Controllers/Admin/WebsiteController.php" "$app_dir/app/Support/HuxenDashboard" "$app_dir/resources/views/admin/website" "$site_dir/dashboard" "$site_dir/dashboard-revisions" /etc/systemd/system/huxentech-publisher.service; do
    [ ! -e "$path" ] || { echo "Refusing to overwrite existing path: $path" >&2; exit 1; }
done
for file in "$package_dir"/src/*.php "$package_dir"/routes.php; do php -l "$file" >/dev/null; done
mkdir -m 700 "$backup"
cp -a "$app_dir/routes/web.php" "$backup/web.php"
cp -a "$app_dir/resources/views/admin/layout.blade.php" "$backup/layout.blade.php"
cp -a "$site_dir/github-deploy/github_deploy.py" "$backup/github_deploy.py"
completed=0
rollback() {
    if [ "$completed" = 1 ]; then return; fi
    systemctl disable --now huxentech-publisher.service >/dev/null 2>&1 || true
    cp -a "$backup/web.php" "$app_dir/routes/web.php"
    cp -a "$backup/layout.blade.php" "$app_dir/resources/views/admin/layout.blade.php"
    cp -a "$backup/github_deploy.py" "$site_dir/github-deploy/github_deploy.py"
    rm -f "$app_dir/routes/website.php" "$app_dir/app/Http/Controllers/Admin/WebsiteController.php" /etc/systemd/system/huxentech-publisher.service
    rm -rf "$app_dir/app/Support/HuxenDashboard" "$app_dir/resources/views/admin/website" "$site_dir/dashboard"
    systemctl daemon-reload || true
    (cd "$app_dir" && php artisan route:clear >/dev/null && php artisan view:clear >/dev/null) || true
    echo "Installation failed; application files were restored from $backup" >&2
}
trap rollback EXIT
install -d -o huxen1453 -g huxen1453 -m 700 "$site_dir/dashboard" "$site_dir/dashboard-revisions"
install -o huxen1453 -g huxen1453 -m 600 "$package_dir/src/PageStore.php" "$package_dir/src/MediaStore.php" "$package_dir/src/publisher.php" "$site_dir/dashboard/"
install -d -o apihu1729 -g apihu1729 -m 755 "$app_dir/app/Support/HuxenDashboard" "$app_dir/resources/views/admin/website"
install -o apihu1729 -g apihu1729 -m 644 "$package_dir/src/PageText.php" "$package_dir/src/PageSeo.php" "$package_dir/src/PublisherClient.php" "$app_dir/app/Support/HuxenDashboard/"
install -o apihu1729 -g apihu1729 -m 644 "$package_dir/src/WebsiteController.php" "$app_dir/app/Http/Controllers/Admin/WebsiteController.php"
install -o apihu1729 -g apihu1729 -m 644 "$package_dir/views/"*.blade.php "$app_dir/resources/views/admin/website/"
install -o apihu1729 -g apihu1729 -m 644 "$package_dir/routes.php" "$app_dir/routes/website.php"
install -m 644 "$package_dir/huxentech-publisher.service" /etc/systemd/system/huxentech-publisher.service
flock "$site_dir/github-deploy/deploy.lock" install -o huxen1453 -g huxen1453 -m 700 "$deploy_dir/vps/github_deploy.py" "$site_dir/github-deploy/github_deploy.py"
python3 - "$app_dir" <<'PY'
from pathlib import Path
import sys
app=Path(sys.argv[1])
routes=app/'routes/web.php'
s=routes.read_text()
marker="Route::get('/{path?}', function () {"
assert s.count(marker)==1
login="Route::post('login', [LoginController::class, 'login']);"
assert s.count(login)==1
s=s.replace(login, "Route::post('login', [LoginController::class, 'login'])->middleware('throttle:10,1');", 1)
s=s.replace(marker,"require __DIR__ . '/website.php';\n\n"+marker,1)
routes.write_text(s)
layout=app/'resources/views/admin/layout.blade.php'
s=layout.read_text()
marker='{{-- Overview: visible to everyone --}}'
assert s.count(marker)==1
nav='''@if ($isAdmin || $authRole === 'Admin')
                    <div class="nav-block">
                        <p class="sidebar-heading">Website</p>
                        <a href="{{ route('admin.website.overview') }}" class="{{ request()->routeIs('admin.website.*') ? 'active' : '' }}">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>
                            <span class="sidebar-text">Website dashboard</span>
                        </a>
                    </div>
                    @endif
                    '''
s=s.replace(marker,nav+marker,1)
s=s.replace("    @stack('styles')\n</head>","    @stack('styles')\n    @include('admin.website.admin-theme')\n</head>",1)
s=s.replace("            @yield('content')","            @include('admin.website.legacy-notice')\n            @yield('content')",1)
layout.write_text(s)
PY
(cd "$app_dir" && php artisan route:clear >/dev/null && php artisan view:clear >/dev/null && php artisan route:list --path=admin/website --json | php -r '$r=json_decode(stream_get_contents(STDIN),true); if(count($r)!==7)exit(1);')
systemctl daemon-reload
systemctl enable --now huxentech-publisher.service >/dev/null
systemctl is-active --quiet huxentech-publisher.service
for attempt in 1 2 3 4 5; do [ -S /run/huxentech-editor/publisher.sock ] && break; sleep 0.2; done
runuser -u apihu1729 -- php -r 'require $argv[1]; $c=new HuxenTech\Dashboard\PublisherClient(); $p=$c->request(["action"=>"list"]); if(count($p)<132)exit(1); echo count($p)." pages available through the restricted socket\n";' "$app_dir/app/Support/HuxenDashboard/PublisherClient.php"
completed=1
trap - EXIT
echo "Dashboard starter installed. Backup: $backup"

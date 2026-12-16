<?php

declare(strict_types=1);

require __DIR__ . '/../src/PageStore.php';

use HuxenTech\Dashboard\PageStore;

function check(bool $value, string $message): void
{
    if (! $value) {
        throw new RuntimeException($message);
    }
}

function fails(callable $test, string $message): void
{
    try {
        $test();
    } catch (RuntimeException $e) {
        return;
    }
    throw new RuntimeException($message);
}

$base = sys_get_temp_dir() . '/huxen-page-test-' . bin2hex(random_bytes(6));
mkdir($base . '/site/zh/work', 0700, true);
mkdir($base . '/revisions', 0700);
file_put_contents($base . '/site/index.html', '<!doctype html><html><body>Original</body></html>');
file_put_contents($base . '/site/zh/work/index.html', '<!doctype html><html><body>中文</body></html>');
mkdir($base . '/site/work');
symlink($base . '/site/zh/work', $base . '/site/work/linked');
$store = new PageStore($base . '/site', $base . '/revisions');
check($store->pages() === ['index.html', 'zh/work/index.html'], 'Only real, permitted pages should be listed.');
$initial = $store->read('index.html');
$updated = '<!doctype html><html><body>Updated</body></html>';
$revision = $store->publish('index.html', $updated, $initial['version']);
check($store->read('index.html')['html'] === $updated, 'Publish should update the page.');
fails(fn () => $store->publish('index.html', $initial['html'], $initial['version']), 'Stale edits must fail.');
fails(fn () => $store->publish('index.html', 'broken', $store->read('index.html')['version']), 'Incomplete HTML must fail.');
fails(fn () => $store->read('../revisions/publish.lock'), 'Path traversal must fail.');
fails(fn () => $store->read('work/linked/index.html'), 'Symlink paths must fail.');
fails(fn () => $store->read('media/index.html'), 'Non-page paths must fail.');
check($store->history('index.html') === [$revision], 'History must list the saved revision.');
fails(fn () => $store->restore($revision, $store->read('zh/work/index.html')['version'], 'zh/work/index.html'), 'Revisions must not be restored to a different page.');
$store->restore($revision, $store->read('index.html')['version'], 'index.html');
check($store->read('index.html')['html'] === $initial['html'], 'Restore should recover the original page.');
fails(fn () => $store->restore('../bad', $store->read('index.html')['version'], 'index.html'), 'Invalid revision IDs must fail.');
echo "PageStore checks passed\n";

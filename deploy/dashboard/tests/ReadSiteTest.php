<?php

declare(strict_types=1);

require __DIR__ . '/../src/PageStore.php';
require __DIR__ . '/../src/PageText.php';
require __DIR__ . '/../src/PageSeo.php';

use HuxenTech\Dashboard\PageStore;
use HuxenTech\Dashboard\PageText;
use HuxenTech\Dashboard\PageSeo;

$store = new PageStore($argv[1], $argv[2]);
$pages = $store->pages();
if (count($pages) < 132) {
    throw new RuntimeException('The expected bilingual pages were not found.');
}
foreach ($pages as $path) {
    $html = $store->read($path)['html'];
    $fields = PageText::fields($html);
    if (! count($fields) || PageText::apply($html, []) !== $html) {
        throw new RuntimeException('Could not read page text safely: ' . $path);
    }
    if (PageSeo::apply($html, PageSeo::read($html)) !== $html) {
        throw new RuntimeException('Unchanged SEO altered the page: ' . $path);
    }
}
echo count($pages) . " pages read without writes\n";

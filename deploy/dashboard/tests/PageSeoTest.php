<?php

declare(strict_types=1);

require __DIR__ . '/../src/PageSeo.php';
use HuxenTech\Dashboard\PageSeo;

$html = '<!doctype html><html><head><title>Old &amp; title</title><meta name="description" content="Old description"><meta name="robots" content="index, follow"><link rel="canonical" href="https://example.com/"><meta property="og:title" content="Old social"><script type="application/ld+json">{"@type":"Organization","name":"Example"}</script><script>const safe = true;</script></head><body><h1>Keep layout</h1></body></html>';
$original = PageSeo::read($html);
if ($original['title'] !== 'Old & title' || $original['canonical'] !== 'https://example.com/' || count($original['schema']) !== 1) {
    throw new RuntimeException('Could not read existing SEO.');
}
if (PageSeo::apply($html, $original) !== $html) {
    throw new RuntimeException('Unchanged metadata must preserve the original HTML.');
}
$new = $original;
$new['title'] = 'Price $5 <today>';
$new['description'] = 'Better "description"';
$new['og_image'] = 'https://example.com/image.jpg';
$new['schema'] = ['{"@type":"Thing","name":"</script><script>alert(1)</script>"}'];
$edited = PageSeo::apply($html, $new);
$actual = PageSeo::read($edited);
if ($actual['title'] !== $new['title'] || $actual['description'] !== $new['description'] || $actual['og_image'] !== $new['og_image'] || ! str_contains($edited, '<body><h1>Keep layout</h1></body>') || str_contains($edited, '</script><script>alert(1)')) {
    throw new RuntimeException('SEO update damaged content or did not escape schema.');
}
try {
    PageSeo::apply($html, ['schema' => ['not JSON']]);
    throw new RuntimeException('Invalid schema was accepted.');
} catch (RuntimeException $error) {
    if ($error->getMessage() !== 'Structured data must be valid JSON.') {
        throw $error;
    }
}
try {
    PageSeo::apply($html, ['canonical' => 'javascript:alert(1)']);
    throw new RuntimeException('Invalid URL was accepted.');
} catch (RuntimeException $error) {
    if (! str_contains($error->getMessage(), 'must use HTTP or HTTPS')) {
        throw $error;
    }
}
echo "PageSeo checks passed\n";

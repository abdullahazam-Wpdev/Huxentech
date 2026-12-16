<?php

declare(strict_types=1);

require __DIR__ . '/../src/PageText.php';

use HuxenTech\Dashboard\PageText;

$html = '<!doctype html><html><head><title>Head</title></head><body><h1 data-test="a > b">  Hello &amp; welcome  </h1><p>中文</p><script>const x = "<p>Secret</p>";</script><style>.a:before{content:"hide"}</style><svg><text>Icon</text></svg></body></html>';
$fields = PageText::fields($html);
if (array_column($fields, 'text') !== ['Hello & welcome', '中文']) {
    throw new RuntimeException('Only visible body text should be editable.');
}
$edited = PageText::apply($html, [0 => 'Hello <world>', 1 => '中文']);
$expected = str_replace('Hello &amp; welcome', 'Hello &lt;world&gt;', $html);
if ($edited !== $expected) {
    throw new RuntimeException('Text editing must preserve the surrounding page markup.');
}
try {
    PageText::apply($html, [999 => 'Invalid']);
    throw new RuntimeException('An invalid field must be rejected.');
} catch (RuntimeException $error) {
    if ($error->getMessage() !== 'Invalid text edit.') {
        throw $error;
    }
}
echo "PageText checks passed\n";

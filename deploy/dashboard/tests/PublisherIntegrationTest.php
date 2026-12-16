<?php

declare(strict_types=1);

require __DIR__ . '/../src/PublisherClient.php';
use HuxenTech\Dashboard\PublisherClient;

$client = new PublisherClient($argv[1]);
$pages = $client->request(['action' => 'list']);
if ($pages !== ['index.html']) {
    throw new RuntimeException('Unexpected page list.');
}
$page = $client->request(['action' => 'read', 'path' => 'index.html']);
$updated = '<!doctype html><html><body>Updated through socket</body></html>';
$revision = $client->request(['action' => 'publish', 'path' => 'index.html', 'version' => $page['version'], 'html' => $updated]);
if ($client->request(['action' => 'read', 'path' => 'index.html'])['html'] !== $updated) {
    throw new RuntimeException('Socket publish did not change the test page.');
}
try {
    $client->request(['action' => 'read', 'path' => '../secret']);
    throw new RuntimeException('Traversal was not rejected.');
} catch (RuntimeException $error) {
    if ($error->getMessage() !== 'Invalid page path.') {
        throw $error;
    }
}
$current = $client->request(['action' => 'read', 'path' => 'index.html']);
$history = $client->request(['action' => 'history', 'path' => 'index.html']);
if ($history !== [$revision]) {
    throw new RuntimeException('Socket history is incorrect.');
}
$client->request(['action' => 'restore', 'path' => 'index.html', 'revision' => $revision, 'version' => $current['version']]);
if ($client->request(['action' => 'read', 'path' => 'index.html'])['html'] !== $page['html']) {
    throw new RuntimeException('Socket restore did not recover the test page.');
}
echo "Publisher socket checks passed\n";

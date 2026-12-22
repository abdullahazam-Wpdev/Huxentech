<?php

declare(strict_types=1);

require __DIR__ . '/PageStore.php';
require __DIR__ . '/MediaStore.php';

use HuxenTech\Dashboard\PageStore;
use HuxenTech\Dashboard\MediaStore;

$socket = getenv('HUXEN_PUBLISH_SOCKET') ?: '/run/huxentech-editor/publisher.sock';
$root = getenv('HUXEN_SITE_ROOT') ?: '/home/huxentech.com/public_html';
$revisions = getenv('HUXEN_REVISIONS') ?: '/home/huxentech.com/dashboard-revisions';
$store = new PageStore($root, $revisions, getenv('HUXEN_SITE_LOCK') ?: null);
$media = new MediaStore($root);
if (file_exists($socket)) {
    unlink($socket);
}
$server = stream_socket_server('unix://' . $socket, $errorCode, $errorMessage);
if ($server === false) {
    throw new RuntimeException('Publisher socket failed: ' . $errorMessage);
}
chmod($socket, 0660);

function readExactly($stream, int $length): string
{
    $data = '';
    while (strlen($data) < $length) {
        $chunk = fread($stream, $length - strlen($data));
        if ($chunk === false || $chunk === '') {
            throw new RuntimeException('Incomplete request.');
        }
        $data .= $chunk;
    }
    return $data;
}

function writeExactly($stream, string $data): void
{
    $offset = 0;
    while ($offset < strlen($data)) {
        $written = fwrite($stream, substr($data, $offset));
        if ($written === false || $written === 0) {
            throw new RuntimeException('Response could not be written.');
        }
        $offset += $written;
    }
}

while ($client = stream_socket_accept($server, -1)) {
    stream_set_timeout($client, 30);
    try {
        $length = unpack('N', readExactly($client, 4))[1];
        if ($length < 2 || $length > 4_000_000) {
            throw new RuntimeException('Invalid request size.');
        }
        $request = json_decode(readExactly($client, $length), true, 64, JSON_THROW_ON_ERROR);
        if (! is_array($request) || ! isset($request['action']) || ! is_string($request['action'])) {
            throw new RuntimeException('Invalid request.');
        }
        $path = $request['path'] ?? '';
        $version = $request['version'] ?? '';
        if (! is_string($path) || ! is_string($version)) {
            throw new RuntimeException('Invalid page or version.');
        }
        $result = match ($request['action']) {
            'list' => $store->pages(),
            'showcase' => $store->showcase(),
            'showcase_remove' => $store->removeShowcase(is_string($request['url'] ?? null) ? $request['url'] : '', is_string($request['enVersion'] ?? null) ? $request['enVersion'] : '', is_string($request['zhVersion'] ?? null) ? $request['zhVersion'] : ''),
            'read' => $store->read($path),
            'history' => $store->history($path),
            'media_list' => $media->list(),
            'media_upload' => $media->upload(is_string($request['image'] ?? null) ? $request['image'] : ''),
            'publish' => $store->publish($path, is_string($request['html'] ?? null) ? $request['html'] : '', $version),
            'restore' => $store->restore(is_string($request['revision'] ?? null) ? $request['revision'] : '', $version, $path),
            default => throw new RuntimeException('Unknown action.'),
        };
        $response = ['ok' => true, 'result' => $result];
    } catch (Throwable $error) {
        $response = ['ok' => false, 'error' => $error->getMessage()];
    }
    $body = json_encode($response, JSON_INVALID_UTF8_SUBSTITUTE | JSON_UNESCAPED_UNICODE);
    try {
        writeExactly($client, pack('N', strlen($body)) . $body);
    } catch (Throwable $error) {
        error_log($error->getMessage());
    }
    fclose($client);
}

<?php

declare(strict_types=1);

namespace HuxenTech\Dashboard;

use RuntimeException;

/** Publishes existing static pages without allowing paths outside the site root. */
final class PageStore
{
    private string $root;
    private string $revisions;
    private string $lockPath;

    public function __construct(string $root, string $revisions, ?string $lockPath = null)
    {
        $this->root = realpath($root) ?: throw new RuntimeException('Site root does not exist.');
        $this->revisions = realpath($revisions) ?: throw new RuntimeException('Revision directory does not exist.');
        $this->lockPath = $lockPath ?? $this->revisions . '/publish.lock';
        if (str_starts_with($this->revisions . '/', $this->root . '/')) {
            throw new RuntimeException('Revisions must be outside the public site.');
        }
    }

    /** @return list<string> */
    public function pages(): array
    {
        $iterator = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($this->root, \FilesystemIterator::SKIP_DOTS));
        $pages = [];
        foreach ($iterator as $file) {
            if ($file->isLink() || ! $file->isFile() || $file->getFilename() !== 'index.html') {
                continue;
            }
            $path = substr($file->getPathname(), strlen($this->root) + 1);
            if ($this->validPath($path)) {
                $pages[] = $path;
            }
        }
        sort($pages, SORT_STRING);
        return $pages;
    }

    /** @return array{html:string,version:string} */
    public function read(string $path): array
    {
        $html = file_get_contents($this->resolve($path));
        if ($html === false) {
            throw new RuntimeException('Page could not be read.');
        }
        return ['html' => $html, 'version' => hash('sha256', $html)];
    }

    /** The version prevents an older editor from overwriting a newer change. */
    public function publish(string $path, string $html, string $version): string
    {
        if (strlen($html) > 3_000_000 || str_contains($html, "\0") || ! preg_match('/<!doctype\s+html/i', $html) || ! preg_match('/<\/html\s*>/i', $html)) {
            throw new RuntimeException('A complete HTML document of at most 3 MB is required.');
        }
        $target = $this->resolve($path);
        $lock = fopen($this->lockPath, 'c');
        if (! $lock) {
            throw new RuntimeException('Could not acquire publishing lock.');
        }
        $acquired = false;
        for ($attempt = 0; $attempt < 50; $attempt++) {
            if (flock($lock, LOCK_EX | LOCK_NB)) {
                $acquired = true;
                break;
            }
            usleep(100_000);
        }
        if (! $acquired) {
            fclose($lock);
            throw new RuntimeException('Another publication is in progress. Please try again.');
        }
        try {
            $current = file_get_contents($target);
            if ($current === false || ! hash_equals(hash('sha256', $current), $version)) {
                throw new RuntimeException('This page changed since it was opened. Reload before publishing.');
            }
            $now = microtime(true);
            $revision = gmdate('YmdHis', (int) $now) . sprintf('%06d', (int) (($now - floor($now)) * 1_000_000)) . '-' . bin2hex(random_bytes(12));
            $record = json_encode(['path' => $path, 'html' => $current, 'sha256' => hash('sha256', $current)], JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
            if (file_put_contents($this->revisions . '/' . $revision . '.json', $record, LOCK_EX) === false) {
                throw new RuntimeException('The revision backup could not be saved.');
            }
            $temporary = tempnam(dirname($target), '.huxen-');
            if ($temporary === false || realpath(dirname($temporary)) !== dirname($target)) {
                if ($temporary !== false && is_file($temporary)) {
                    unlink($temporary);
                }
                throw new RuntimeException('The page directory is not writable.');
            }
            try {
                if (file_put_contents($temporary, $html, LOCK_EX) !== strlen($html) || ! chmod($temporary, fileperms($target) & 0777) || ! rename($temporary, $target)) {
                    throw new RuntimeException('The page could not be published.');
                }
            } finally {
                if (is_file($temporary)) {
                    unlink($temporary);
                }
            }
            return $revision;
        } finally {
            flock($lock, LOCK_UN);
            fclose($lock);
        }
    }

    /** @return list<string> */
    public function history(string $path): array
    {
        $this->resolve($path);
        $revisions = [];
        foreach (glob($this->revisions . '/*.json') ?: [] as $file) {
            $id = basename($file, '.json');
            if (! preg_match('/^\d{14}(?:\d{6})?-[a-f0-9]{24}$/D', $id)) {
                continue;
            }
            $data = json_decode((string) file_get_contents($file), true);
            if (is_array($data) && ($data['path'] ?? null) === $path) {
                $revisions[] = $id;
            }
        }
        rsort($revisions, SORT_STRING);
        return array_slice($revisions, 0, 50);
    }

    public function restore(string $revision, string $version, string $path): string
    {
        if (! preg_match('/^\d{14}(?:\d{6})?-[a-f0-9]{24}$/D', $revision)) {
            throw new RuntimeException('Invalid revision.');
        }
        $record = @file_get_contents($this->revisions . '/' . $revision . '.json');
        $data = $record === false ? null : json_decode($record, true);
        if (! is_array($data) || ! isset($data['path'], $data['html'], $data['sha256']) || $data['path'] !== $path || ! hash_equals($data['sha256'], hash('sha256', $data['html']))) {
            throw new RuntimeException('Revision is missing or damaged.');
        }
        return $this->publish($data['path'], $data['html'], $version);
    }

    private function validPath(string $path): bool
    {
        return (bool) preg_match('~^(?:(?:zh/)?(?:(?:about|contact|cookie-policy|free-website-audit|industries|insights|markets|privacy-policy|results|services|solutions|terms-of-service|testimonials|work)/(?:[a-z0-9-]+/)*)?)index\.html$~D', $path);
    }

    private function resolve(string $path): string
    {
        if (! $this->validPath($path)) {
            throw new RuntimeException('Invalid page path.');
        }
        $resolved = realpath($this->root . '/' . $path);
        if ($resolved === false || $resolved !== $this->root . '/' . $path || ! is_file($resolved)) {
            throw new RuntimeException('Page does not exist or contains a symbolic link.');
        }
        return $resolved;
    }
}

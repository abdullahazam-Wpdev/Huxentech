<?php

declare(strict_types=1);

namespace HuxenTech\Dashboard;

use RuntimeException;

final class MediaStore
{
    private string $root;

    public function __construct(string $root)
    {
        $this->root = realpath($root) ?: throw new RuntimeException('Site root does not exist.');
    }

    /** @return list<string> */
    public function list(): array
    {
        $files = [];
        foreach (['dashboard', 'showcase'] as $folder) {
            $directory = $this->root . '/media/' . $folder;
            if (! is_dir($directory) || is_link($directory) || realpath($directory) !== $directory) {
                continue;
            }
            foreach (glob($directory . '/*.webp') ?: [] as $file) {
                if (is_file($file) && ! is_link($file)) {
                    $files['/media/' . $folder . '/' . basename($file)] = filemtime($file);
                }
            }
        }
        arsort($files, SORT_NUMERIC);
        return array_slice(array_keys($files), 0, 200);
    }

    public function upload(string $encoded): string
    {
        $bytes = base64_decode($encoded, true);
        if ($bytes === false || strlen($bytes) < 1 || strlen($bytes) > 2_500_000) {
            throw new RuntimeException('Choose an image no larger than 2.5 MB.');
        }
        $size = @getimagesizefromstring($bytes);
        $allowed = [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP];
        if ($size === false || ! in_array($size[2], $allowed, true) || $size[0] < 1 || $size[1] < 1 || $size[0] * $size[1] > 20_000_000) {
            throw new RuntimeException('Choose a valid JPEG, PNG or WebP image up to 20 megapixels.');
        }
        $image = @imagecreatefromstring($bytes);
        if ($image === false) {
            throw new RuntimeException('The image could not be decoded.');
        }
        try {
            imagepalettetotruecolor($image);
            imagealphablending($image, false);
            imagesavealpha($image, true);
            ob_start();
            try {
                $ok = imagewebp($image, null, 88);
                $output = ob_get_contents();
            } finally {
                ob_end_clean();
            }
            if (! $ok || $output === false || $output === '') {
                throw new RuntimeException('The image could not be processed.');
            }
        } finally {
            imagedestroy($image);
        }
        $mediaRoot = realpath($this->root . '/media');
        if ($mediaRoot !== $this->root . '/media') {
            throw new RuntimeException('The media directory is unavailable.');
        }
        $directory = $mediaRoot . '/dashboard';
        if (! is_dir($directory) && ! mkdir($directory, 0755) && ! is_dir($directory)) {
            throw new RuntimeException('The upload directory could not be created.');
        }
        if (is_link($directory) || realpath($directory) !== $directory) {
            throw new RuntimeException('Invalid upload directory.');
        }
        $name = hash('sha256', $output) . '.webp';
        $target = $directory . '/' . $name;
        if (is_link($target)) {
            throw new RuntimeException('Invalid upload target.');
        }
        if (! is_file($target)) {
            $temporary = tempnam($directory, '.upload-');
            if ($temporary === false || realpath(dirname($temporary)) !== $directory) {
                if ($temporary !== false && is_file($temporary)) {
                    unlink($temporary);
                }
                throw new RuntimeException('The upload directory is not writable.');
            }
            try {
                if (file_put_contents($temporary, $output, LOCK_EX) !== strlen($output) || ! chmod($temporary, 0644) || ! rename($temporary, $target)) {
                    throw new RuntimeException('The image could not be saved.');
                }
            } finally {
                if (is_file($temporary)) {
                    unlink($temporary);
                }
            }
        }
        return '/media/dashboard/' . $name;
    }
}

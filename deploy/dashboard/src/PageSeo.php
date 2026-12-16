<?php

declare(strict_types=1);

namespace HuxenTech\Dashboard;

use RuntimeException;

/** Changes only metadata inside the existing head, leaving page markup intact. */
final class PageSeo
{
    private const META = [
        'description' => ['meta', 'name', 'description', 'content'],
        'robots' => ['meta', 'name', 'robots', 'content'],
        'canonical' => ['link', 'rel', 'canonical', 'href'],
        'og_title' => ['meta', 'property', 'og:title', 'content'],
        'og_description' => ['meta', 'property', 'og:description', 'content'],
        'og_image' => ['meta', 'property', 'og:image', 'content'],
    ];

    private const TAG = '(?:"[^"]*"|\'[^\']*\'|[^\'">])*';

    private static function head(string $html): array
    {
        if (! preg_match('~<head\b[^>]*>.*?</head\s*>~is', $html, $m, PREG_OFFSET_CAPTURE)) {
            throw new RuntimeException('The page head could not be found.');
        }
        return [$m[0][0], $m[0][1]];
    }

    private static function attributes(string $tag): array
    {
        preg_match_all('~([a-zA-Z_:][a-zA-Z0-9_:.-]*)\s*=\s*(?:"([^"]*)"|\'([^\']*)\')~', $tag, $matches, PREG_SET_ORDER);
        $attributes = [];
        foreach ($matches as $m) {
            $attributes[strtolower($m[1])] = html_entity_decode($m[2] !== '' ? $m[2] : ($m[3] ?? ''), ENT_QUOTES | ENT_HTML5, 'UTF-8');
        }
        return $attributes;
    }

    public static function read(string $html): array
    {
        [$head] = self::head($html);
        $result = array_fill_keys(array_keys(self::META), '');
        $result['title'] = preg_match('~<title\b[^>]*>(.*?)</title\s*>~is', $head, $m) ? html_entity_decode($m[1], ENT_QUOTES | ENT_HTML5, 'UTF-8') : '';
        preg_match_all('~<(?:meta|link)\b' . self::TAG . '>~i', $head, $tags);
        foreach ($tags[0] as $tag) {
            $attrs = self::attributes($tag);
            foreach (self::META as $key => [$element, $selector, $expected, $value]) {
                if (preg_match('~^<' . $element . '\b~i', $tag) && strtolower($attrs[$selector] ?? '') === $expected && $result[$key] === '') {
                    $result[$key] = $attrs[$value] ?? '';
                }
            }
        }
        $result['schema'] = [];
        preg_match_all('~<script\b(' . self::TAG . ')>(.*?)</script\s*>~is', $head, $scripts, PREG_SET_ORDER);
        foreach ($scripts as $script) {
            $attrs = self::attributes('<script ' . $script[1] . '>');
            if (strtolower($attrs['type'] ?? '') === 'application/ld+json') {
                $result['schema'][] = $script[2];
            }
        }
        return $result;
    }

    public static function apply(string $html, array $input): string
    {
        [$head, $offset] = self::head($html);
        $before = self::read($html);
        $escape = fn (string $value) => htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE | ENT_HTML5, 'UTF-8');
        foreach (['title', ...array_keys(self::META)] as $key) {
            $value = array_key_exists($key, $input) ? ($input[$key] ?? '') : $before[$key];
            if (! is_string($value) || strlen($value) > 4000 || str_contains($value, "\0")) {
                throw new RuntimeException('Invalid SEO value: ' . $key);
            }
            if ($value === $before[$key]) {
                continue;
            }
            if (in_array($key, ['canonical', 'og_image'], true) && $value !== '' && (! filter_var($value, FILTER_VALIDATE_URL) || ! in_array(strtolower((string) parse_url($value, PHP_URL_SCHEME)), ['http', 'https'], true))) {
                throw new RuntimeException('The ' . $key . ' URL must use HTTP or HTTPS.');
            }
            if ($key === 'title') {
                $replacement = $value === '' ? '' : '<title>' . $escape($value) . '</title>';
                $head = preg_replace_callback('~<title\b[^>]*>.*?</title\s*>~is', fn () => $replacement, $head, 1, $count);
                if ($count === 0 && $replacement !== '') {
                    $head = str_ireplace('</head>', $replacement . "\n</head>", $head);
                }
                continue;
            }
            [$element, $selector, $expected, $attribute] = self::META[$key];
            $found = false;
            $head = preg_replace_callback('~<' . $element . '\b' . self::TAG . '>~i', function ($match) use ($selector, $expected, $attribute, $value, $escape, &$found) {
                $tag = $match[0];
                if ($found || strtolower(self::attributes($tag)[$selector] ?? '') !== $expected) {
                    return $tag;
                }
                $found = true;
                if ($value === '') {
                    return '';
                }
                $new = $attribute . '="' . $escape($value) . '"';
                $tag = preg_replace_callback('~\b' . $attribute . '\s*=\s*(?:"[^"]*"|\'[^\']*\')~i', fn () => $new, $tag, 1, $count);
                return $count ? $tag : preg_replace('~\s*/?>$~', ' ' . $new . '>', $tag);
            }, $head);
            if (! $found && $value !== '') {
                $tag = '<' . $element . ' ' . $selector . '="' . $expected . '" ' . $attribute . '="' . $escape($value) . '">';
                $head = str_ireplace('</head>', $tag . "\n</head>", $head);
            }
        }
        $schemas = $input['schema'] ?? $before['schema'];
        if (! is_array($schemas) || count($schemas) > 20) {
            throw new RuntimeException('Invalid structured data.');
        }
        $schemas = array_values(array_map(fn ($value) => $value ?? '', $schemas));
        $index = 0;
        $head = preg_replace_callback('~<script\b(' . self::TAG . ')>(.*?)</script\s*>~is', function ($match) use (&$index, $schemas, $before) {
            $attrs = self::attributes('<script ' . $match[1] . '>');
            if (strtolower($attrs['type'] ?? '') !== 'application/ld+json') {
                return $match[0];
            }
            $value = $schemas[$index] ?? '';
            $original = $before['schema'][$index++] ?? '';
            if ($value === $original) {
                return $match[0];
            }
            return $value === '' ? '' : '<script type="application/ld+json">' . self::validSchema($value) . '</script>';
        }, $head);
        foreach (array_slice($schemas, $index) as $value) {
            if ($value !== '') {
                $head = str_ireplace('</head>', '<script type="application/ld+json">' . self::validSchema($value) . "</script>\n</head>", $head);
            }
        }
        return substr_replace($html, $head, $offset, strlen(self::head($html)[0]));
    }

    private static function validSchema(mixed $value): string
    {
        if (! is_string($value) || strlen($value) > 50_000) {
            throw new RuntimeException('Structured data is too large.');
        }
        try {
            $decoded = json_decode($value, false, 64, JSON_THROW_ON_ERROR);
            if (! is_object($decoded) && ! is_array($decoded)) {
                throw new RuntimeException('Structured data must be a JSON object or array.');
            }
            return json_encode($decoded, JSON_THROW_ON_ERROR | JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);
        } catch (\JsonException $error) {
            throw new RuntimeException('Structured data must be valid JSON.');
        }
    }
}

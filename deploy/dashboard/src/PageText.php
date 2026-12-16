<?php

declare(strict_types=1);

namespace HuxenTech\Dashboard;

use RuntimeException;

/** Edits visible text in place while keeping surrounding page markup unchanged. */
final class PageText
{
    /** @return list<array{offset:int,length:int,text:string}> */
    public static function fields(string $html): array
    {
        $tag = '(?:"[^"]*"|\'[^\']*\'|[^\'">])*';
        $pattern = '~<!--.*?-->|<script\b' . $tag . '>.*?</script\s*>|<style\b' . $tag . '>.*?</style\s*>|<![^>]*>|<' . $tag . '>|[^<]+|<~is';
        if (! preg_match_all($pattern, $html, $matches, PREG_OFFSET_CAPTURE)) {
            return [];
        }
        $body = false;
        $excluded = [];
        $fields = [];
        foreach ($matches[0] as [$token, $offset]) {
            if ($token[0] === '<') {
                if (preg_match('~^<body(?:\s|>)~i', $token)) {
                    $body = true;
                } elseif (preg_match('~^</body\s*>~i', $token)) {
                    $body = false;
                } elseif ($body && preg_match('~^<(svg|noscript|textarea|pre|code|template)(?:\s|>)~i', $token, $m)) {
                    $excluded[] = strtolower($m[1]);
                } elseif ($body && preg_match('~^</(svg|noscript|textarea|pre|code|template)\s*>~i', $token, $m)) {
                    if ($excluded && end($excluded) === strtolower($m[1])) {
                        array_pop($excluded);
                    }
                }
                continue;
            }
            if (! $body || $excluded || trim($token) === '') {
                continue;
            }
            preg_match('/^(\s*)(.*?)(\s*)$/s', $token, $parts);
            $content = $parts[2];
            $text = html_entity_decode($content, ENT_QUOTES | ENT_HTML5, 'UTF-8');
            if (trim($text) !== '') {
                $fields[] = ['offset' => $offset + strlen($parts[1]), 'length' => strlen($content), 'text' => $text];
            }
        }
        return $fields;
    }

    /** @param array<int|string,string> $edits */
    public static function apply(string $html, array $edits): string
    {
        $fields = self::fields($html);
        $replacements = [];
        foreach ($edits as $index => $text) {
            if (! ctype_digit((string) $index) || ! isset($fields[(int) $index]) || ! is_string($text) || strlen($text) > 30_000 || str_contains($text, "\0")) {
                throw new RuntimeException('Invalid text edit.');
            }
            $field = $fields[(int) $index];
            if ($text !== $field['text']) {
                $replacements[] = [$field['offset'], $field['length'], htmlspecialchars($text, ENT_QUOTES | ENT_SUBSTITUTE | ENT_HTML5, 'UTF-8')];
            }
        }
        usort($replacements, fn ($a, $b) => $b[0] <=> $a[0]);
        foreach ($replacements as [$offset, $length, $replacement]) {
            $html = substr_replace($html, $replacement, $offset, $length);
        }
        return $html;
    }
}

<?php

declare(strict_types=1);

namespace HuxenTech\Dashboard;

use RuntimeException;

final class PublisherClient
{
    public function __construct(private string $socketPath = '/run/huxentech-editor/publisher.sock')
    {
    }

    public function request(array $data): mixed
    {
        $socket = @stream_socket_client('unix://' . $this->socketPath, $errno, $error, 5);
        if ($socket === false) {
            throw new RuntimeException('The publishing service is unavailable.');
        }
        stream_set_timeout($socket, 30);
        try {
            $body = json_encode($data, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
            if (strlen($body) > 4_000_000) {
                throw new RuntimeException('The request is too large.');
            }
            $frame = pack('N', strlen($body)) . $body;
            $offset = 0;
            while ($offset < strlen($frame)) {
                $written = fwrite($socket, substr($frame, $offset));
                if ($written === false || $written === 0) {
                    throw new RuntimeException('The publishing request could not be sent.');
                }
                $offset += $written;
            }
            $length = unpack('N', $this->readExactly($socket, 4))[1];
            if ($length < 2 || $length > 4_000_000) {
                throw new RuntimeException('Invalid response from the publisher.');
            }
            $response = json_decode($this->readExactly($socket, $length), true, 64, JSON_THROW_ON_ERROR);
            if (! is_array($response) || ($response['ok'] ?? false) !== true) {
                throw new RuntimeException(is_string($response['error'] ?? null) ? $response['error'] : 'Publishing failed.');
            }
            return $response['result'] ?? null;
        } finally {
            fclose($socket);
        }
    }

    private function readExactly($socket, int $length): string
    {
        $data = '';
        while (strlen($data) < $length) {
            $part = fread($socket, $length - strlen($data));
            if ($part === false || $part === '') {
                throw new RuntimeException('The publishing service returned an incomplete response.');
            }
            $data .= $part;
        }
        return $data;
    }
}

<?php

$host = $_SERVER['HTTP_HOST'] ?? '';

if (str_contains($host, 'kirby.test')) {
    $url = 'https://kirby.test';
} elseif (str_contains($host, 'breidfjord.test')) {
    $url = 'https://breidfjord.test';
} elseif (str_contains($host, 'thisisdongzi.test')) {
    $url = 'https://thisisdongzi.test';
} else {
    $url = 'https://' . $host;
}

return [
    // Icelandic (default, /) and English (/en). Switches on by itself once
    // the content has been split into .is.txt / .en.txt files by
    // scripts/i18n/migrate.py, so the code can be deployed before that.
    'languages' => is_file(dirname(__DIR__, 2) . '/content/site.is.txt'),
    'debug' => str_contains($host, '.test'),
    'yaml.handler' => 'symfony',
    'url' => $url,
    'panel.install' => false,
];
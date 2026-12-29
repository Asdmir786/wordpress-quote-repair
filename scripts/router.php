<?php
if ($_SERVER['HTTP_HOST'] !== '127.0.0.1:4375') {
    http_response_code(400);
    exit;
}
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if (preg_match('~^/assets/[a-zA-Z0-9_.-]+\.(webp|css|js|woff2|svg)$~D', $path)) {
    return false;
}
require getenv('FOLD_ROOT') . '/wordpress/index.php';

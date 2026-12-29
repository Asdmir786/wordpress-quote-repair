<?php
$runtime = getenv('FOLD_ROOT');
foreach ([$argv[1] => $runtime, $argv[2] => "$runtime/wordpress/wp-content/plugins"] as $file => $target) {
    $zip = new ZipArchive();
    if ($zip->open($file) !== true || !$zip->extractTo($target)) {
        throw new RuntimeException("Cannot unpack $file");
    }
    $zip->close();
}

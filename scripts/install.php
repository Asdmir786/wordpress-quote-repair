<?php
define('WP_INSTALLING', true);
$_SERVER['HTTP_HOST'] = '127.0.0.1:4375';
$_SERVER['REQUEST_URI'] = '/';
require getenv('FOLD_ROOT') . '/wordpress/wp-load.php';
require_once ABSPATH . 'wp-admin/includes/upgrade.php';
if (!is_blog_installed()) {
    wp_install('Foldform', 'studio', 'studio@foldform.test', false, '', wp_generate_password(50));
}
switch_theme('foldform');
update_option('blog_public', 0);
update_option('blogdescription', 'Custom packaging from Lahore');
global $wp_rewrite;
$wp_rewrite->set_permalink_structure('/%postname%/');
foreach (['home'=>'Custom packaging', 'quote'=>'Request a quote', 'contact'=>'Contact', 'desk'=>'Enquiries', 'rigid-boxes'=>'Rigid boxes','mailers'=>'Mailers','cartons'=>'Folding cartons','materials'=>'Materials and finishes','about'=>'About the studio'] as $slug=>$title) {
    $page = get_page_by_path($slug);
    $id = $page ? $page->ID : wp_insert_post([
        'post_type'=>'page','post_title'=>$title,'post_name'=>$slug,'post_status'=>'publish'
    ], true);
    if (is_wp_error($id)) throw new RuntimeException($id->get_error_message());
    if ($slug === 'home') {
        update_option('show_on_front', 'page');
        update_option('page_on_front', $id);
    }
}
flush_rewrite_rules(false);
echo 'WordPress ' . get_bloginfo('version') . " ready\n";

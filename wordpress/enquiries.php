<?php
/**
 * Plugin Name: Foldform Enquiries
 * Description: Routes visitor briefs to isolated WordPress inboxes for the local portfolio.
 */
namespace Foldform;
defined('ABSPATH') || exit;

const SALES = 'sales@foldform.test';
const STUDIO = 'studio@foldform.test';
const PRODUCTS = ['Rigid boxes', 'Mailers', 'Folding cartons'];

add_action('init', function () {
    register_post_type('ff_enquiry', ['public'=>false, 'show_ui'=>false, 'label'=>'Enquiries']);
    register_post_type('ff_intake', ['public'=>false, 'show_ui'=>false, 'label'=>'Quote submissions']);
});

// This installation never contacts an external mail server.
add_filter('pre_wp_mail', function ($skip, $mail) {
    if (!in_array($mail['to'], [SALES, STUDIO], true) || !is_string($mail['message'])) return true;
    $data = json_decode($mail['message'], true);
    if (!is_array($data) || !isset($data['reference'])) return true;
    // Link the captured message to the intake without copying lost fields into it.
    $parent = 0;
    $mode = '';
    foreach ((array)$mail['headers'] as $header) {
        if (preg_match('/^X-Foldform-Run: (\d+) (before|after)$/D', $header, $parts)) {
            $parent = (int)$parts[1];
            $mode = $parts[2];
        }
    }
    if ($data['kind'] === 'Quote' && !owned($parent, 'ff_intake')) return false;
    $id = wp_insert_post(wp_slash([
        'post_type'=>'ff_enquiry', 'post_status'=>'private',
        'post_parent'=>$parent,
        'post_title'=>$mail['subject'],
        // Keep literal ampersands out of WordPress's HTML normalization.
        'post_content'=>wp_json_encode($data, JSON_UNESCAPED_UNICODE | JSON_HEX_AMP),
        'meta_input'=>['_visitor'=>visitor(), '_mailbox'=>$mail['to'], '_stage'=>'New', '_mode'=>$mode],
    ]), true);
    return !is_wp_error($id) && $id > 0;
}, 10, 2);

function visitor() {
    static $key;
    if ($key) return $key;
    $cookie = $_COOKIE['ff_visit'] ?? '';
    if (!is_string($cookie) || !preg_match('/^[a-f0-9]{48}$/D', $cookie)) {
        $cookie = bin2hex(random_bytes(24));
        setcookie('ff_visit', $cookie, ['path'=>'/', 'httponly'=>true, 'samesite'=>'Strict']);
    }
    return $key = hash('sha256', $cookie);
}

function fail($message, $status = 422) {
    return new \WP_Error('invalid_request', $message, ['status'=>$status]);
}

function owned($id, $type) {
    return $id > 0 && get_post_type($id) === $type
        && get_post_meta($id, '_visitor', true) === visitor();
}

// Both integrations run only against this installation's local mail catcher.
function run_quote($parent, $mode) {
    if (!owned($parent, 'ff_intake')) return fail('Submission unavailable.', 404);
    $original = json_decode(get_post_field('post_content', $parent, 'raw'), true);
    if (($original['kind'] ?? '') !== 'Quote') return fail('Invalid stored submission.', 500);
    $reference = 'FF-'.strtoupper(bin2hex(random_bytes(4)));
    $address = SALES;
    $payload = $original;
    if ($mode === 'before') {
        // Reproduce the old contact-form adapter: it only maps basic fields,
        // falls back to the stock colour and always targets the studio.
        $payload = array_intersect_key($original, array_flip(['kind','company','name','email','product','notes']));
        $payload['colour'] = 'Clementine';
        $address = STUDIO;
    }
    $payload['reference'] = $reference;
    $ok = wp_mail($address, $reference.' · Quote', wp_json_encode($payload, JSON_UNESCAPED_UNICODE),
        ["X-Foldform-Run: $parent $mode"]);
    if (!$ok) return fail('Could not record the quote receipt.', 500);
    return ['reference'=>$reference, 'to'=>$address, 'mode'=>$mode];
}

function replay($request) {
    $id = (int)$request['id'];
    if (!owned($id, 'ff_enquiry')) return fail('Enquiry not found.', 404);
    $parent = wp_get_post_parent_id($id);
    if (!owned($parent, 'ff_intake')) return fail('No original submission is available.', 404);
    // A replay only accepts a receipt ID. Source fields and route are server-owned.
    $mode = get_post_meta($id, '_mode', true) === 'before' ? 'after' : 'before';
    $siblings = get_posts(['post_type'=>'ff_enquiry','post_status'=>'private','post_parent'=>$parent,
        'meta_key'=>'_mode','meta_value'=>$mode,'numberposts'=>1]);
    if ($siblings) {
        $saved = $siblings[0];
        if (!owned($saved->ID, 'ff_enquiry')) return fail('Enquiry not found.',404);
        return ['reference'=>json_decode($saved->post_content, true)['reference'],
            'to'=>get_post_meta($saved->ID,'_mailbox',true),'mode'=>$mode];
    }
    return run_quote($parent, $mode);
}

function submit($request) {
    $input = $request->get_json_params();
    if (!is_array($input) || strlen($request->get_body()) > 12000) return fail('Invalid brief.');
    $kind = $input['kind'] ?? '';
    if (!in_array($kind, ['Quote','General'], true)) return fail('Choose an enquiry type.');
    $fields = ['name'=>80,'email'=>254,'company'=>100,'notes'=>1000];
    if ($kind === 'Quote') $fields += ['product'=>30,'finish'=>30,'colour'=>30,'artwork'=>150];
    $data = ['kind'=>$kind, 'reference'=>'FF-'.strtoupper(bin2hex(random_bytes(4)))];
    foreach ($fields as $field=>$max) {
        $value = $input[$field] ?? '';
        if (!is_string($value) || mb_strlen($value) > $max) return fail("Check the $field field.");
        $data[$field] = trim(wp_strip_all_tags($value));
    }
    if (!$data['name'] || !is_email($data['email'])) return fail('Enter a name and valid email address.');
    if ($kind === 'General' && !$data['notes']) return fail('Please include a message.');
    if ($kind === 'Quote') {
        if (!in_array($data['product'], PRODUCTS, true)
            || !in_array($data['finish'], ['Matte','Gloss','Gold foil'], true)
            || !in_array($data['colour'], ['Clementine','Claret','Cobalt','Sage','Ivory'], true)) {
            return fail('Check the packaging and finish.');
        }
        foreach (['length'=>[30,650], 'width'=>[25,500], 'height'=>[15,400], 'quantity'=>[100,100000]] as $field=>[$min,$max]) {
            $value = $input[$field] ?? null;
            if (!is_int($value) || $value < $min || $value > $max) return fail("Choose a $field between $min and $max.");
            $data[$field] = $value;
        }
    }
    if ($kind === 'Quote') {
        $mode = $input['mode'] ?? 'after';
        if (!in_array($mode, ['before','after'], true)) return fail('Unknown quote mode.');
        unset($data['reference']);
        $parent = wp_insert_post(wp_slash([
            'post_type'=>'ff_intake', 'post_status'=>'private', 'post_title'=>'Quote submission',
            'post_content'=>wp_json_encode($data, JSON_UNESCAPED_UNICODE | JSON_HEX_AMP),
            'meta_input'=>['_visitor'=>visitor(), '_first_mode'=>$mode],
        ]), true);
        if (is_wp_error($parent) || !$parent) return fail('Could not save the quote.',500);
        return run_quote($parent, $mode);
    }
    $address = STUDIO;
    $ok = wp_mail($address, $data['reference'].' · '.$kind, wp_json_encode($data, JSON_UNESCAPED_UNICODE));
    return $ok ? ['reference'=>$data['reference'], 'to'=>$address] : fail('Could not save your enquiry. Please retry.', 500);
}

function inbox() {
    $posts = get_posts(['post_type'=>'ff_enquiry', 'post_status'=>'private','numberposts'=>-1,
        'meta_key'=>'_visitor','meta_value'=>visitor(),'orderby'=>'ID','order'=>'DESC']);
    return array_map(function ($post) {
        $proof = [];
        if (owned($post->post_parent, 'ff_intake')) {
            $source = get_post($post->post_parent);
            $proof = ['intake'=>$source->ID,'submitted'=>json_decode($source->post_content,true),
                'submittedAt'=>$source->post_date_gmt,
                'firstMode'=>get_post_meta($source->ID,'_first_mode',true),
                'mode'=>get_post_meta($post->ID,'_mode',true)];
        }
        return json_decode($post->post_content, true) + $proof + ['id'=>$post->ID,
            'to'=>get_post_meta($post->ID, '_mailbox', true),
            'stage'=>get_post_meta($post->ID, '_stage', true),
            'history'=>get_post_meta($post->ID, '_ff_event', false),
            'date'=>$post->post_date_gmt];
    }, $posts);
}

function progress($request) {
    $id = (int)$request['id'];
    if (get_post_type($id) !== 'ff_enquiry' || visitor() !== get_post_meta($id, '_visitor', true)) return fail('Enquiry not found.',404);
    $input = $request->get_json_params();
    if (!is_array($input) || strlen($request->get_body()) > 6000) return fail('Invalid update.');
    $event = ['date'=>current_time('mysql', true)];
    if (isset($input['note'])) {
        if (!is_string($input['note'])) return fail('Invalid note.');
        $note = trim(wp_strip_all_tags($input['note']));
        if ($note === '' || mb_strlen($note) > 500) return fail('Write a note of up to 500 characters.');
        $event['note'] = $note;
    } else {
        $stage = $input['stage'] ?? '';
        if (!in_array($stage, ['New','In review','Closed'], true)) return fail('Choose a valid stage.');
        $event['from'] = get_post_meta($id, '_stage', true);
        if ($event['from'] !== $stage) {
            if (!update_post_meta($id, '_stage', $stage, $event['from'])) {
                return fail('The stage changed. Refresh and retry.', 409);
            }
            $event['stage'] = $stage;
        }
    }
    if (isset($event['stage']) || isset($event['note'])) {
        if (!add_post_meta($id, '_ff_event', wp_slash($event))) {
            if (isset($event['stage'])) update_post_meta($id, '_stage', $event['from'], $event['stage']);
            return fail('Could not record the update.', 500);
        }
    }
    return ['stage'=>get_post_meta($id, '_stage', true), 'history'=>get_post_meta($id, '_ff_event', false)];
}

add_action('rest_api_init', function () {
    $permit = function ($request) {
        nocache_headers();
        return $request->get_method() === 'GET' ||
            ($request->get_header('origin') === WP_HOME && $request->is_json_content_type());
    };
    foreach ([['/requests','POST','submit'], ['/requests','GET','inbox'], ['/requests/(?P<id>\d+)','POST','progress'], ['/requests/(?P<id>\d+)/replay','POST','replay']] as [$path,$method,$handler]) {
        register_rest_route('foldform/v1', $path, ['methods'=>$method, 'callback'=>__NAMESPACE__.'\\'.$handler, 'permission_callback'=>$permit]);
    }
});

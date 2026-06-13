<?php
if (!defined('ABSPATH')) exit;

add_action('admin_enqueue_scripts', 'biu_occurrence_assets');
function biu_occurrence_assets($hook)
{
    if (get_post_type() !== 'event') return;
    if ($hook !== 'post.php' && $hook !== 'post-new.php') return;

    global $post;

    wp_enqueue_style('biu-advanced-occurrences-style', get_stylesheet_directory_uri() . '/styles/advanced-occurrences.css', array(), '1.1.0');
    wp_enqueue_script('biu-advanced-occurrences-script', get_stylesheet_directory_uri() . '/js/advanced-occurrences.js', array(), '1.1.0', true);

    $hydrated_occurrences = array();

    // LÖSNING 1: Guard clause & d.event_id (Stoppar SQL-kraschen)
    if (!empty($post->ID) && $post->post_status !== 'auto-draft') {

        $pod_occ = pods('event_occurrence', array(
            'where' => 'd.event_id = ' . (int) $post->ID, // Notera d:et här istället för t
            'limit' => -1
        ));

        if ($pod_occ->total() > 0) {
            while ($pod_occ->fetch()) {
                $start_dt = $pod_occ->field('start_datetime');
                $end_dt   = $pod_occ->field('end_datetime');
                $loc_field = $pod_occ->field('location');

                // Extra säkerhet om platsen raderats i efterhand
                $loc_id = is_array($loc_field) ? ($loc_field['id'] ?? '') : (is_numeric($loc_field) ? $loc_field : '');

                $hydrated_occurrences[] = array(
                    'id'         => $pod_occ->id(),
                    'date'       => !empty($start_dt) ? substr($start_dt, 0, 10) : '',
                    'start_time' => !empty($start_dt) ? substr($start_dt, 11, 5) : '12:00',
                    'end_time'   => !empty($end_dt)   ? substr($end_dt, 11, 5)   : '13:00',
                    'location'   => $loc_id
                );
            }
        }
    }

    // Hämta platser och deras tillhörande områden
    $places_pod  = pods('place', array('limit' => -1));
    $places_list = array();

    if ($places_pod->total() > 0) {
        while ($places_pod->fetch()) {
            $place_id = $places_pod->id();

            // LÖSNING 2: Stoppar PHP-varningen 'name' genom WP:s nativa funktion
            $area_terms = get_the_terms($place_id, 'area');
            $area_title = 'Okänt område';

            if ($area_terms && !is_wp_error($area_terms)) {
                $area_title = $area_terms[0]->name; // Plockar ut namnet säkert
            }

            $places_list[] = array(
                'id'    => $place_id,
                'title' => $places_pod->field('post_title'),
                'area'  => $area_title
            );
        }
    }

    wp_localize_script('biu-advanced-occurrences-script', 'biuCalendarSetup', array(
        'nonce'       => wp_create_nonce('biu_occurrences_nonce'),
        'places'      => $places_list,
        'occurrences' => $hydrated_occurrences
    ));
}

add_action('save_post_event', 'biu_sync_occurrences_normalized', 10, 3);
function biu_sync_occurrences_normalized($post_id, $post, $update)
{
    if (defined('DOING_AUTOSAVE') && DOING_AUTOSAVE) return;
    if ($post->post_status === 'auto-draft') return;
    if (!current_user_can('edit_post', $post_id)) return;
    if (!isset($_POST['biu_occurrences_transport'])) return;

    if (!isset($_POST['biu_occurrences_nonce']) || !wp_verify_nonce($_POST['biu_occurrences_nonce'], 'biu_occurrences_nonce')) {
        return;
    }

    $incoming_occurrences = json_decode(wp_unslash($_POST['biu_occurrences_transport']), true);
    if (!is_array($incoming_occurrences)) $incoming_occurrences = array();

    // Uppdaterat till d.event_id
    $old_rows = pods('event_occurrence', array('where' => 'd.event_id = ' . (int) $post_id, 'limit' => -1));
    $ids_to_delete = array();
    if ($old_rows->total() > 0) {
        while ($old_rows->fetch()) {
            $ids_to_delete[(int)$old_rows->id()] = true;
        }
    }

    $pod_api = pods('event_occurrence');
    $event_title = get_the_title($post_id);
    $max_future_buffer = strtotime('+6 months');

    foreach ($incoming_occurrences as $occ) {
        $date = sanitize_text_field($occ['date'] ?? '');
        if (!$date) continue;

        if (strtotime($date) > $max_future_buffer) continue;

        $start_time = sanitize_text_field($occ['start_time'] ?? '12:00');
        $end_time   = sanitize_text_field($occ['end_time']   ?? '13:00');
        $location   = intval($occ['location'] ?? 0);
        $occ_id     = !empty($occ['id']) ? intval($occ['id']) : null;

        $save_data = array(
            'post_title'     => $event_title . ' - ' . $date,
            'post_status'    => 'publish',
            'event_id'       => $post_id,
            'location'       => $location,
            'start_datetime' => $date . ' ' . $start_time . ':00',
            'end_datetime'   => $date . ' ' . $end_time . ':00'
        );

        if ($occ_id && isset($ids_to_delete[$occ_id])) {
            $save_data['id'] = $occ_id;
            $pod_api->save($save_data);
            unset($ids_to_delete[$occ_id]);
        } else {
            $pod_api->save($save_data);
        }
    }

    foreach ($ids_to_delete as $delete_id => $val) {
        $pod_api->delete($delete_id);
    }
}

add_action('before_delete_post', 'biu_cascade_delete_normalized', 10, 1);
function biu_cascade_delete_normalized($post_id)
{
    if (get_post_type($post_id) !== 'event') return;
    if (!function_exists('pods')) return;

    // Uppdaterat till d.event_id
    $old_rows = pods('event_occurrence', array('where' => 'd.event_id = ' . (int) $post_id, 'limit' => -1));
    if ($old_rows->total() > 0) {
        $pod_api = pods('event_occurrence');
        while ($old_rows->fetch()) {
            $pod_api->delete($old_rows->id());
        }
    }
}

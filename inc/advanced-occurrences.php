<?php

/**
 * BIUGU - Kalendermotor (Synkad med Pods Table Storage & Datetime-standard)
 */

if (!defined('ABSPATH')) exit;

// 1. Köa in externa tillgångar (CSS & Modern JS)
add_action('admin_enqueue_scripts', 'biu_enqueue_occurrence_assets');
function biu_enqueue_occurrence_assets($hook)
{
    if (get_post_type() !== 'event') return;
    if ($hook !== 'post.php' && $hook !== 'post-new.php') return;

    global $post;

    wp_enqueue_style(
        'biu-advanced-occurrences-style',
        get_stylesheet_directory_uri() . '/styles/advanced-occurrences.css',
        array(),
        '1.0.1'
    );

    wp_enqueue_script(
        'biu-advanced-occurrences-script',
        get_stylesheet_directory_uri() . '/js/advanced-occurrences.js',
        array(),
        '1.0.1',
        true
    );

    // HÄMTA DATABASENS SANNING: Hämta sparade tillfällen baserat på 'event_id' (från JSON-schemat)
    $current_occurrences_cpt = get_posts(array(
        'post_type'      => 'event_occurrence',
        'meta_key'       => 'event_id', // Synkat med fältnamnet i din JSON
        'meta_value'     => $post->ID,
        'posts_per_page' => -1,
        'post_status'    => array('publish', 'draft', 'pending', 'private', 'future', 'inherit')
    ));

    $hydrated_occurrences = array();
    foreach ($current_occurrences_cpt as $o) {
        $pod_occ = pods('event_occurrence', $o->ID);

        // Platsrelation
        $loc_field = $pod_occ->field('location');
        $loc_id = '';
        if (is_array($loc_field) && isset($loc_field['id'])) {
            $loc_id = $loc_field['id'];
        } elseif (is_numeric($loc_field)) {
            $loc_id = $loc_field;
        }

        // Hämta Område (Taxonomi ansluten till event_occurrence) via standard WP-funktioner
        $omr_terms = wp_get_object_terms($o->ID, 'area');
        $omr_id = !empty($omr_terms) && !is_wp_error($omr_terms) ? $omr_terms[0]->term_id : '';

        // Bryggfunktion: Dela upp start_datetime och end_datetime (YYYY-MM-DD HH:MM:SS) så att JS fattar dem direkt
        $start_dt = $pod_occ->field('start_datetime');
        $end_dt   = $pod_occ->field('end_datetime');

        $date       = !empty($start_dt) ? substr($start_dt, 0, 10) : '';
        $start_time = !empty($start_dt) ? substr($start_dt, 11, 5) : '12:00';
        $end_time   = !empty($end_dt) ? substr($end_dt, 11, 5) : '13:00';

        $hydrated_occurrences[] = array(
            'id'         => $o->ID,
            'date'       => $date,
            'start_time' => $start_time,
            'end_time'   => $end_time,
            'location'   => $loc_id,
            'omrade'     => $omr_id
        );
    }

    // Hämta alla unika Platser (CPT)
    $places_query = get_posts(array('post_type' => 'place', 'numberposts' => -1, 'post_status' => 'publish'));
    $places_list = array();
    foreach ($places_query as $p) {
        $places_list[] = array('id' => $p->ID, 'title' => $p->post_title);
    }

    // Hämta områden från taxonomin 'area'
    $areas_terms = get_terms(array('taxonomy' => 'area', 'hide_empty' => false));
    $areas_list = array();
    if (!is_wp_error($areas_terms)) {
        foreach ($areas_terms as $t) {
            $areas_list[] = array('id' => $t->term_id, 'title' => $t->name);
        }
    }

    wp_localize_script('biu-advanced-occurrences-script', 'biuCalendarSetup', array(
        'places'      => $places_list,
        'areas'       => $areas_list,
        'occurrences' => $hydrated_occurrences
    ));
}

// 2. BACKEND: Intelligent Delta-synk till databasen när Eventet sparas
add_action('save_post_event', 'biu_sync_occurrences_via_relationship', 10, 3);
function biu_sync_occurrences_via_relationship($post_id, $post, $update)
{
    if (defined('DOING_AUTOSAVE') && DOING_AUTOSAVE) return;
    if ($post->post_status === 'auto-draft') return;
    if (!function_exists('pods')) return;

    if (!isset($_POST['biu_occurrences_transport'])) return;

    $json_raw = wp_unslash($_POST['biu_occurrences_transport']);
    $incoming_occurrences = json_decode($json_raw, true);
    if (!is_array($incoming_occurrences)) $incoming_occurrences = array();

    // Hämta gamla rader baserat på relationen 'event_id'
    $db_occurrences = get_posts(array(
        'post_type'      => 'event_occurrence',
        'meta_key'       => 'event_id',
        'meta_value'     => $post_id,
        'posts_per_page' => -1,
        'fields'         => 'ids',
        'post_status'    => array('publish', 'draft', 'pending', 'private', 'future', 'inherit')
    ));

    $ids_to_delete = array_flip($db_occurrences);
    $pod_api = pods('event_occurrence');

    // HÄMTA TITELN: Vi hämtar moder-eventets titel en gång här innan loopen
    $event_title = get_the_title($post_id);

    foreach ($incoming_occurrences as $occ) {
        $occ_id = (!empty($occ['id'])) ? intval($occ['id']) : null;

        // Kombinera ihop datum och tid till Pods förväntade Datetime-format (YYYY-MM-DD HH:MM:SS)
        $start_dt_val = $occ['date'] . ' ' . $occ['start_time'] . ':00';
        $end_dt_val   = $occ['date'] . ' ' . $occ['end_time'] . ':00';

        $save_data = array(
            'post_title'     => $event_title . ' - ' . $occ['date'], // DYNAMISK TITEL! (T.ex "Kulturfestival - 2026-06-15")
            'post_status'    => 'publish',
            'event_id'       => $post_id,         // Synkat fält
            'location'       => $occ['location'], // Synkat fält
            'start_datetime' => $start_dt_val,    // Synkat fält
            'end_datetime'   => $end_dt_val       // Synkat fält
        );

        if ($occ_id && isset($ids_to_delete[$occ_id])) {
            $save_data['id'] = $occ_id;
            $new_id = $pod_api->save($save_data);

            // Spara taxonomitermen 'area' separat för tillfället
            wp_set_object_terms($occ_id, array(intval($occ['omrade'])), 'area');

            unset($ids_to_delete[$occ_id]);
        } else {
            $new_id = $pod_api->save($save_data);
            if ($new_id) {
                wp_set_object_terms($new_id, array(intval($occ['omrade'])), 'area');
            }
        }
    }

    foreach ($ids_to_delete as $delete_id => $index) {
        wp_delete_post($delete_id, true);
    }
}

// 3. CASCADE DELETE: Om eventet raderas, rensa tillfällena baserat på 'event_id'
add_action('before_delete_post', 'biu_cascade_delete_occurrences', 10, 1);
function biu_cascade_delete_occurrences($post_id)
{
    if (get_post_type($post_id) !== 'event') return;

    $associated_occurrences = get_posts(array(
        'post_type'      => 'event_occurrence',
        'meta_key'       => 'event_id',
        'meta_value'     => $post_id,
        'posts_per_page' => -1,
        'fields'         => 'ids',
        'post_status'    => array('publish', 'draft', 'pending', 'private', 'future', 'inherit')
    ));

    foreach ($associated_occurrences as $occ_id) {
        wp_delete_post($occ_id, true);
    }
}

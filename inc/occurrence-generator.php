<?php

/**
 * BIUGU - Avancerad JSON-baserad Tillfällesgenerator (v2.0)
 * Rensar gamla tillfällen och synkar databasen exakt efter redaktörens visuella lista.
 */

add_action('pods_api_post_save_pod_item_event', 'biu_sync_json_occurrences_to_table', 10, 3);

function biu_sync_json_occurrences_to_table($pieces, $is_new_item, $id)
{
    if (defined('DOING_AUTOSAVE') && DOING_AUTOSAVE) return;

    // Hämta vår dolda JSON-sträng från tabellen
    $json_raw = get_post_meta($id, 'gen_occurrences_json', true);
    if (empty($json_raw)) return;

    $occurrences = json_decode($json_raw, true);
    if (!is_array($occurrences)) return;

    $api = pods_api();

    // 1. RENSNING: Hämta och radera ALLA gamla tillfällen för detta specifika event
    // Detta gör att raderade eller ändrade tillfällen försvinner helt från kalendern.
    $old_occurrences = get_posts(array(
        'post_type'   => 'event_occurrence',
        'numberposts' => -1,
        'meta_query'  => array(
            array('key' => 'event_id', 'value' => $id)
        )
    ));

    foreach ($old_occurrences as $old_post) {
        wp_delete_post($old_post->ID, true); // true = hoppa över papperskorgen, radera direkt från SQL
    }

    // 2. SKAPA NYA: Loopa igenom den godkända listan från designgränssnittet
    foreach ($occurrences as $occ) {
        $full_start = $occ['date'] . ' ' . $occ['start_time'] . ':00';
        $full_end   = $occ['date'] . ' ' . $occ['end_time'] . ':00';
        $alt_loc    = !empty($occ['alt_location']) ? $occ['alt_location'] : '';

        // Skapa den nya rena raden i event_occurrence-tabellen
        $api->save_field(array(
            'pod' => 'event_occurrence',
            'data' => array(
                'event_id'             => $id,
                'start_datetime'       => $full_start,
                'end_datetime'         => $full_end,
                'alternative_location' => $alt_loc // Sparar den specifika platsavvikelsen om den valdes!
            )
        ));
    }

    // Vi sparar INTE generatorinställningarna (startdatum/tider) i databasen efteråt,
    // de töms så att panelen är nollställd och ren till nästa gång.
    update_post_meta($id, 'gen_date', '');
    update_post_meta($id, 'starttid', '');
    update_post_meta($id, 'sluttid', '');
    update_post_meta($id, 'gen_repeat', 'none');
    update_post_meta($id, 'upprepa_t_o_m', '');
    // Obs: Vi sparar JSON-strängen så att den kan laddas in i gränssnittet igen nästa gång sidan öppnas!
}

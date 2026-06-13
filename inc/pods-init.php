<?php
if (!defined('ABSPATH')) exit;

/**
 * BIUGU Kalendersystem - Automatisk engångssynk vid temaaktivering
 */
add_action('after_switch_theme', 'biu_auto_sync_pods_schema');

function biu_auto_sync_pods_schema()
{
    if (!function_exists('pods_api')) return;

    $json_file = get_stylesheet_directory() . '/setup/pods-schema.json';
    if (!file_exists($json_file)) return;

    $json_data = file_get_contents($json_file);
    $package = json_decode($json_data, true);

    if (is_array($package)) {
        $api = pods_api();
        $api->import_package($package);

        // Sätter en flagga i databasen att synken är utförd
        update_option('biu_pods_schema_version', filemtime($json_file));
    }
}

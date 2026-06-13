<?php

/**
 * BIUGU Kalendersystem - Automatisk synkning av Pods-arkitektur från JSON
 */

add_action('admin_init', 'biu_auto_sync_pods_schema');

function biu_auto_sync_pods_schema()
{
    // Körs bara om Pods är installerat och aktivt
    if (!function_exists('pods_api')) {
        return;
    }

    // Skapa en mapp som heter 'setup' i barntemat och lägg din JSON där under detta namn
    $json_file = get_stylesheet_directory() . '/setup/pods-schema.json';

    if (!file_exists($json_file)) {
        return;
    }

    // Använd filens ändringsdatum som version för att slippa köra tung import vid varje sidladdning
    $file_version = filemtime($json_file);
    $synced_version = get_option('biu_pods_schema_version', 0);

    if ($file_version > $synced_version) {
        $json_data = file_get_contents($json_file);
        $package = json_decode($json_data, true);

        if (is_array($package)) {
            $api = pods_api();
            $api->import_package($package);

            // Spara synkat versionsnummer i databasen
            update_option('biu_pods_schema_version', $file_version);
        }
    }
}

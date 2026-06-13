<?php
if (!defined('ABSPATH')) exit;

/**
 * BIUGU - Event Editor Data & Logic
 * Döljer nativa boxar, sparar data och skickar taxonomi-data till JavaScript.
 */

// 1. Dölj WordPress nativa taxonomi-boxar
add_action('admin_menu', 'biu_remove_native_tax_boxes', 99);
function biu_remove_native_tax_boxes()
{
    remove_meta_box('event_categorydiv', 'event', 'side');
    remove_meta_box('tagsdiv-age_group', 'event', 'side');
    remove_meta_box('tagsdiv-event_tag', 'event', 'side');
}

// 2. Skicka data till JavaScript (Istället för att rita HTML i PHP)
add_action('admin_enqueue_scripts', 'biu_event_editor_scripts');
function biu_event_editor_scripts($hook)
{
    if (get_post_type() !== 'event') return;
    if ($hook !== 'post.php' && $hook !== 'post-new.php') return;

    global $post;

    // Hämta sparade term-IDs
    $saved_categories = wp_get_object_terms($post->ID, 'event_category', array('fields' => 'ids'));
    $saved_ages       = wp_get_object_terms($post->ID, 'age_group', array('fields' => 'ids'));
    $saved_tags       = wp_get_object_terms($post->ID, 'event_tag', array('fields' => 'ids'));

    // Hämta alla tillgängliga termer från databasen
    $all_categories = get_terms(array('taxonomy' => 'event_category', 'hide_empty' => false));
    $all_ages       = get_terms(array('taxonomy' => 'age_group', 'hide_empty' => false));
    $all_tags       = get_terms(array('taxonomy' => 'event_tag', 'hide_empty' => false));

    // Bygg en array med all data som JS behöver för att bygga gränssnittet
    $tax_data = array(
        'nonce' => wp_create_nonce('biu_save_taxonomies_data'),
        'saved' => array(
            'categories' => is_wp_error($saved_categories) ? [] : $saved_categories,
            'ages'       => is_wp_error($saved_ages) ? [] : $saved_ages,
            'tags'       => is_wp_error($saved_tags) ? [] : $saved_tags,
        ),
        'terms' => array(
            'categories' => is_wp_error($all_categories) ? [] : $all_categories,
            'ages'       => is_wp_error($all_ages) ? [] : $all_ages,
            'tags'       => is_wp_error($all_tags) ? [] : $all_tags,
        )
    );

    wp_enqueue_script(
        'biu-admin-event-editor',
        get_stylesheet_directory_uri() . '/js/admin-event-editor.js',
        array(),
        '1.1.0',
        true
    );

    // Baka in datan som ett globalt JS-objekt
    wp_localize_script('biu-admin-event-editor', 'biuTaxData', $tax_data);
}

// 3. Spara taxonomier till databasen när inlägget uppdateras
add_action('save_post_event', 'biu_save_custom_taxonomies');
function biu_save_custom_taxonomies($post_id)
{
    if (!isset($_POST['biu_taxonomies_meta_nonce']) || !wp_verify_nonce($_POST['biu_taxonomies_meta_nonce'], 'biu_save_taxonomies_data')) return;
    if (defined('DOING_AUTOSAVE') && DOING_AUTOSAVE) return;
    if (!current_user_can('edit_post', $post_id)) return;

    $cat_id = !empty($_POST['biu_event_category']) ? array(intval($_POST['biu_event_category'])) : array();
    wp_set_object_terms($post_id, $cat_id, 'event_category');

    $ages = !empty($_POST['biu_age_groups']) ? array_map('intval', $_POST['biu_age_groups']) : array();
    wp_set_object_terms($post_id, $ages, 'age_group');

    $tags = !empty($_POST['biu_event_tags']) ? array_map('intval', $_POST['biu_event_tags']) : array();
    wp_set_object_terms($post_id, $tags, 'event_tag');
}

<?php
if (!defined('ABSPATH')) exit;

// 1. Ladda parent styles (Divi)
add_action('wp_enqueue_scripts', 'biu_enqueue_parent_styles');
function biu_enqueue_parent_styles()
{
    wp_enqueue_style('parent-style', get_template_directory_uri() . '/style.css');
}

// 2. Inkludera externa BIUGU-moduler (Skräddarsydd logik)
include_once(get_stylesheet_directory() . '/inc/pods-init.php');
include_once(get_stylesheet_directory() . '/inc/admin-event-editor.php'); // Omdöpt för symbios
include_once(get_stylesheet_directory() . '/inc/advanced-occurrences.php');

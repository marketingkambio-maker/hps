<?php
/**
 * Plugin Name: HPS Pixel Pet
 * Description: Tamagotchi-like pixel pet overlay/shortcode widget.
 * Version: 1.0.0
 * Author: HPS
 * Text Domain: hps-pixel-pet
 */

if (!defined('ABSPATH')) {
    exit;
}

const HPS_PIXEL_PET_OPTION_KEY = 'hps_pixel_pet_options';
const HPS_PIXEL_PET_META_KEY = '_hps_pixel_pet_state';

function hps_pixel_pet_default_options(): array {
    return [
        'enable_overlay' => 1,
        'default_size' => 250,
        'accent_color' => '#f91942',
        'position' => 'bottom-left',
        'offset_x' => 16,
        'offset_y' => 16,
        'decay_hunger' => 1,
        'decay_hygiene' => 0.8,
        'decay_fun' => 1,
        'decay_energy' => 0.7,
        'decay_mood' => 0.5,
        'thought_bubbles' => 1,
    ];
}

function hps_pixel_pet_get_options(): array {
    $defaults = hps_pixel_pet_default_options();
    $stored = get_option(HPS_PIXEL_PET_OPTION_KEY, []);
    if (!is_array($stored)) {
        $stored = [];
    }
    return array_merge($defaults, $stored);
}

function hps_pixel_pet_register_settings(): void {
    register_setting('hps_pixel_pet', HPS_PIXEL_PET_OPTION_KEY, [
        'type' => 'array',
        'sanitize_callback' => 'hps_pixel_pet_sanitize_options',
        'default' => hps_pixel_pet_default_options(),
    ]);

    add_settings_section('hps_pixel_pet_main', __('Settings', 'hps-pixel-pet'), '__return_false', 'hps_pixel_pet');

    $fields = [
        'enable_overlay' => __('Enable global overlay', 'hps-pixel-pet'),
        'default_size' => __('Default canvas size', 'hps-pixel-pet'),
        'accent_color' => __('Accent color', 'hps-pixel-pet'),
        'position' => __('Position', 'hps-pixel-pet'),
        'offset_x' => __('Offset X', 'hps-pixel-pet'),
        'offset_y' => __('Offset Y', 'hps-pixel-pet'),
        'decay_hunger' => __('Decay hunger', 'hps-pixel-pet'),
        'decay_hygiene' => __('Decay hygiene', 'hps-pixel-pet'),
        'decay_fun' => __('Decay fun', 'hps-pixel-pet'),
        'decay_energy' => __('Decay energy', 'hps-pixel-pet'),
        'decay_mood' => __('Decay mood', 'hps-pixel-pet'),
        'thought_bubbles' => __('Enable thought bubbles', 'hps-pixel-pet'),
    ];

    foreach ($fields as $key => $label) {
        add_settings_field(
            $key,
            $label,
            'hps_pixel_pet_render_field',
            'hps_pixel_pet',
            'hps_pixel_pet_main',
            ['key' => $key]
        );
    }
}
add_action('admin_init', 'hps_pixel_pet_register_settings');

function hps_pixel_pet_sanitize_options($input): array {
    $defaults = hps_pixel_pet_default_options();
    $output = [];

    $output['enable_overlay'] = !empty($input['enable_overlay']) ? 1 : 0;
    $output['default_size'] = isset($input['default_size']) ? max(150, min(400, intval($input['default_size']))) : $defaults['default_size'];
    $output['accent_color'] = isset($input['accent_color']) ? sanitize_hex_color($input['accent_color']) : $defaults['accent_color'];
    if (!$output['accent_color']) {
        $output['accent_color'] = $defaults['accent_color'];
    }

    $positions = ['bottom-left', 'bottom-right', 'top-left', 'top-right'];
    $output['position'] = in_array($input['position'] ?? '', $positions, true) ? $input['position'] : $defaults['position'];

    $output['offset_x'] = isset($input['offset_x']) ? max(0, intval($input['offset_x'])) : $defaults['offset_x'];
    $output['offset_y'] = isset($input['offset_y']) ? max(0, intval($input['offset_y'])) : $defaults['offset_y'];

    $decay_keys = ['decay_hunger', 'decay_hygiene', 'decay_fun', 'decay_energy', 'decay_mood'];
    foreach ($decay_keys as $key) {
        $output[$key] = isset($input[$key]) ? max(0, floatval($input[$key])) : $defaults[$key];
    }

    $output['thought_bubbles'] = !empty($input['thought_bubbles']) ? 1 : 0;

    return $output;
}

function hps_pixel_pet_render_field(array $args): void {
    $options = hps_pixel_pet_get_options();
    $key = $args['key'];
    $value = $options[$key] ?? '';

    switch ($key) {
        case 'enable_overlay':
        case 'thought_bubbles':
            printf(
                '<input type="checkbox" name="%1$s[%2$s]" value="1" %3$s />',
                esc_attr(HPS_PIXEL_PET_OPTION_KEY),
                esc_attr($key),
                checked(1, $value, false)
            );
            break;
        case 'position':
            $positions = [
                'bottom-left' => __('Bottom left', 'hps-pixel-pet'),
                'bottom-right' => __('Bottom right', 'hps-pixel-pet'),
                'top-left' => __('Top left', 'hps-pixel-pet'),
                'top-right' => __('Top right', 'hps-pixel-pet'),
            ];
            echo '<select name="' . esc_attr(HPS_PIXEL_PET_OPTION_KEY) . '[' . esc_attr($key) . ']">';
            foreach ($positions as $pos => $label) {
                printf('<option value="%1$s" %2$s>%3$s</option>', esc_attr($pos), selected($value, $pos, false), esc_html($label));
            }
            echo '</select>';
            break;
        case 'accent_color':
            printf(
                '<input type="text" class="regular-text" name="%1$s[%2$s]" value="%3$s" />',
                esc_attr(HPS_PIXEL_PET_OPTION_KEY),
                esc_attr($key),
                esc_attr($value)
            );
            break;
        default:
            printf(
                '<input type="number" step="0.1" name="%1$s[%2$s]" value="%3$s" />',
                esc_attr(HPS_PIXEL_PET_OPTION_KEY),
                esc_attr($key),
                esc_attr($value)
            );
            break;
    }
}

function hps_pixel_pet_add_admin_menu(): void {
    add_options_page(
        __('HPS Pixel Pet', 'hps-pixel-pet'),
        __('HPS Pixel Pet', 'hps-pixel-pet'),
        'manage_options',
        'hps-pixel-pet',
        'hps_pixel_pet_render_settings_page'
    );
}
add_action('admin_menu', 'hps_pixel_pet_add_admin_menu');

function hps_pixel_pet_render_settings_page(): void {
    if (!current_user_can('manage_options')) {
        return;
    }
    ?>
    <div class="wrap">
        <h1><?php esc_html_e('HPS Pixel Pet', 'hps-pixel-pet'); ?></h1>
        <form method="post" action="options.php">
            <?php
            settings_fields('hps_pixel_pet');
            do_settings_sections('hps_pixel_pet');
            submit_button();
            ?>
        </form>
    </div>
    <?php
}

function hps_pixel_pet_enqueue_assets(): void {
    $options = hps_pixel_pet_get_options();
    wp_enqueue_style('hps-pixel-pet', plugins_url('assets/css/style.css', __FILE__), [], '1.0.0');
    wp_enqueue_script('hps-pixel-pet', plugins_url('assets/js/pet.js', __FILE__), ['wp-i18n'], '1.0.0', true);

    $data = [
        'restUrl' => esc_url_raw(rest_url('hps/v1/state')),
        'nonce' => wp_create_nonce('wp_rest'),
        'isLoggedIn' => is_user_logged_in(),
        'options' => $options,
        'i18n' => [
            'feed' => __('🍖 Нагодувати', 'hps-pixel-pet'),
            'play' => __('⚽ Пограти', 'hps-pixel-pet'),
            'clean' => __('🧹 Прибрати', 'hps-pixel-pet'),
            'sleep' => __('💤 Спати', 'hps-pixel-pet'),
            'close' => __('✖ Закрити', 'hps-pixel-pet'),
            'burgerLabel' => __('Відкрити меню', 'hps-pixel-pet'),
            'canvasLabel' => __('Піксельний улюбленець', 'hps-pixel-pet'),
        ],
    ];

    wp_add_inline_script('hps-pixel-pet', 'window.HPSPixelPetData = ' . wp_json_encode($data) . ';', 'before');
}
add_action('wp_enqueue_scripts', 'hps_pixel_pet_enqueue_assets');

function hps_pixel_pet_render_container(array $atts = []): string {
    $options = hps_pixel_pet_get_options();
    $atts = shortcode_atts([
        'mode' => 'overlay',
        'size' => $options['default_size'],
        'color' => $options['accent_color'],
        'position' => $options['position'],
        'offset_x' => $options['offset_x'],
        'offset_y' => $options['offset_y'],
    ], $atts, 'hps_pixel_pet');

    $mode = $atts['mode'] === 'inline' ? 'inline' : 'overlay';

    $classes = ['hps-pixel-pet'];
    if ($mode === 'overlay') {
        $classes[] = 'hps-pixel-pet--overlay';
    }

    $dataset = sprintf(
        'data-mode="%s" data-size="%s" data-color="%s" data-position="%s" data-offset-x="%s" data-offset-y="%s"',
        esc_attr($mode),
        esc_attr($atts['size']),
        esc_attr($atts['color']),
        esc_attr($atts['position']),
        esc_attr($atts['offset_x']),
        esc_attr($atts['offset_y'])
    );

    return sprintf(
        '<div class="%1$s" %2$s></div>',
        esc_attr(implode(' ', $classes)),
        $dataset
    );
}

function hps_pixel_pet_shortcode(array $atts = []): string {
    return hps_pixel_pet_render_container($atts);
}
add_shortcode('hps_pixel_pet', 'hps_pixel_pet_shortcode');

function hps_pixel_pet_render_overlay(): void {
    $options = hps_pixel_pet_get_options();
    if (empty($options['enable_overlay']) || !is_user_logged_in()) {
        return;
    }
    echo hps_pixel_pet_render_container();
}
add_action('wp_footer', 'hps_pixel_pet_render_overlay');

function hps_pixel_pet_register_rest_routes(): void {
    register_rest_route('hps/v1', '/state', [
        [
            'methods' => WP_REST_Server::READABLE,
            'callback' => 'hps_pixel_pet_get_state',
            'permission_callback' => 'hps_pixel_pet_rest_permission',
        ],
        [
            'methods' => WP_REST_Server::CREATABLE,
            'callback' => 'hps_pixel_pet_save_state',
            'permission_callback' => 'hps_pixel_pet_rest_permission',
        ],
    ]);
}
add_action('rest_api_init', 'hps_pixel_pet_register_rest_routes');

function hps_pixel_pet_rest_permission(WP_REST_Request $request): bool {
    if (!is_user_logged_in()) {
        return false;
    }
    $nonce = $request->get_header('X-WP-Nonce');
    if (!$nonce || !wp_verify_nonce($nonce, 'wp_rest')) {
        return false;
    }
    return current_user_can('read');
}

function hps_pixel_pet_get_state(): WP_REST_Response {
    $user_id = get_current_user_id();
    if (!$user_id) {
        return new WP_REST_Response(null, 200);
    }
    $state = get_user_meta($user_id, HPS_PIXEL_PET_META_KEY, true);
    return new WP_REST_Response($state ?: null, 200);
}

function hps_pixel_pet_save_state(WP_REST_Request $request): WP_REST_Response {
    $user_id = get_current_user_id();
    if (!$user_id) {
        return new WP_REST_Response(null, 200);
    }
    $state = $request->get_json_params();
    if (!is_array($state)) {
        return new WP_REST_Response(['error' => 'invalid_state'], 400);
    }
    update_user_meta($user_id, HPS_PIXEL_PET_META_KEY, $state);
    return new WP_REST_Response(['success' => true], 200);
}

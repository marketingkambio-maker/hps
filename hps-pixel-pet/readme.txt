=== HPS Pixel Pet ===
Contributors: hps
Tags: pet, tamagotchi, canvas, overlay
Requires at least: 6.0
Tested up to: 6.5
Requires PHP: 8.1
Stable tag: 1.0.0
License: GPLv2 or later

A Tamagotchi-like pixel pet overlay and shortcode widget.

== Description ==
HPS Pixel Pet adds a pixel-art dog companion that can appear as a fixed overlay for logged-in users or as an inline shortcode on any page. The pet has needs, animations, and an interactive menu.

== Installation ==
1. Upload the `hps-pixel-pet` folder to the `/wp-content/plugins/` directory or upload a ZIP via **Plugins → Add New → Upload Plugin**.
2. Activate **HPS Pixel Pet**.
3. Go to **Settings → HPS Pixel Pet** to configure defaults.

== Usage ==
Shortcode:
`[hps_pixel_pet mode="overlay|inline" size="250" color="#f91942" position="bottom-left" offset_x="16" offset_y="16"]`

- `mode`: overlay (fixed) or inline (within content).
- `size`: canvas size in pixels.
- `color`: accent color.
- `position`: bottom-left, bottom-right, top-left, top-right (overlay only).
- `offset_x`, `offset_y`: offsets in pixels (overlay only).

== Privacy ==
Guests store state in localStorage. Logged-in users additionally save state to usermeta via the WordPress REST API.

== Changelog ==
= 1.0.0 =
* Initial release.

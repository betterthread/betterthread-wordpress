=== RiFlow ===
Contributors: pintxostudio
Tags: comments, moderation, quality, coaching
Requires at least: 6.4
Tested up to: 6.8
Requires PHP: 8.1
Stable tag: 0.1.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Score and coach native WordPress comments for quality and safety using the RiFlow API.

== Description ==

RiFlow helps your site get better comment threads, not only safer ones. This plugin:

* Mounts a coaching widget on the native WordPress comment form
* Proxies score checks from your WordPress server to the RiFlow `/v1` API (your API key never reaches the browser)
* Optionally holds failed comments for moderation when your site policy uses enforce mode
* Fails open on billing or service errors (comment publishes; site owners see an admin notice)
* Shows a RiFlow column on the Comments screen

Setup mirrors Akismet: install the plugin, paste your API key and API base URL from the RiFlow portal, enable scoring. Plan limits and shadow mode live on the RiFlow service, not in this plugin.

This plugin supports native WordPress comments only. Third-party comment systems (wpDiscuz, Jetpack Comments) are out of scope for this release.

== Installation ==

1. Upload the plugin folder to `/wp-content/plugins/riflow` or install via the Plugins screen.
2. Activate the plugin.
3. Open Settings → RiFlow.
4. Paste your API base URL and API key from the RiFlow portal.
5. Enable scoring and save.
6. Use Test connection to confirm the key works.

== Frequently Asked Questions ==

= Does this replace Akismet? =

No. RiFlow focuses on quality and coaching. It can sit alongside Akismet.

= Where is my API key stored? =

Only in your WordPress options table. Score requests from the browser hit a WordPress REST route; that route adds the key server-side.

= What happens if the RiFlow service is down or my trial ended? =

Comments still publish (fail open). Site administrators see a notice in wp-admin.

== Changelog ==

= 0.1.0 =
* Initial release: settings, score proxy, coaching widget, submit enforcement, scores column.

=== The Better Thread: Comment Scoring ===
Contributors: betterthread
Tags: comments, moderation, quality, coaching
Requires at least: 6.4
Tested up to: 7.2
Requires PHP: 8.1
Stable tag: 0.1.15
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Score and coach native WordPress comments for quality and safety using The Better Thread API.

== Description ==

The Better Thread helps your site get better comment threads, not only safer ones. This plugin:

* Mounts a coaching widget on the native WordPress comment form
* Proxies score checks from your WordPress server to the Better Thread API 
* When the site policy is set to enforce, a failed comment is not published. The commenter sees the failure and may edit the comment and try again.
* For comments which fail only on criteria configured as advisory, the commenter can choose to Post Anyway.
* The plugin is designed to fail open in the case of billing or service errors (the comment is published).
* Shows The Better Thread warning and error messages in the Comments component.

Setup mirrors Akismet: install the plugin, paste your API key and API base URL from The Better Thread portal, enable scoring. Plan limits and shadow mode live on The Better Thread service, not in this plugin.

This plugin supports native WordPress comments only. Third-party comment systems (wpDiscuz, Jetpack Comments) are out of scope for this release.

This plugin requires a The Better Thread account. When scoring, it sends the comment text and the post text (`commentText` and `contextText`) to The Better Thread API. See the [Privacy Policy](https://www.thebetterthread.com/privacy) and [Terms](https://www.thebetterthread.com/terms).

== Installation ==

= Hosted WordPress =

Use this when the site is on WordPress.com or another host, and you install plugins from wp-admin.

1. Open Plugins → Add New → Upload Plugin.
2. Choose the plugin zip and click Install Now.
3. Activate the plugin through the **Plugins** menu in WordPress.
4. Paste the API base URL and API key, which are displayed in your Better Thread account portal.
5. Use Test connection to confirm the key works.

= Local WordPress =

Use this when WordPress is running on your own computer.

1. Copy the `betterthread-wordpress` plugin folder into `wp-content/plugins/`.
2. Activate the plugin through the **Plugins** menu in WordPress.
3. Paste the API base URL and API key, which are displayed in your Better Thread account portal.
4. Use Test connection to confirm the key works.

== Frequently Asked Questions ==

= Does this replace Akismet? =

No. The Better Thread focuses on quality and coaching. It can sit alongside Akismet.

= Where is my API key stored? =

Only in your WordPress options table. Score requests from the browser hit a WordPress REST route; that route adds the key server-side.

= What happens if The Better Thread service is down or my trial ended? =

Comments still publish (fail open). Site administrators see a notice in wp-admin.

== Changelog ==

= 0.1.15 =
* Restrict the score REST endpoint to publicly viewable posts with open comments, and require post password access on password-protected posts.

= 0.1.14 =
* Remove comment-edit scoring. Frontend Edit is an admin/moderator control, not a commenter path.

= 0.1.13 =
* Score comment edits. In enforce mode, a failed edit is rejected so the previous comment text stays.

= 0.1.12 =
* Detect Jetpack editor edits via capture listeners so Post anyway disables on the first keystroke.

= 0.1.11 =
* Disable Post anyway when the comment is edited after a warning, instead of removing it.

= 0.1.10 =
* Post anyway only publishes the text that was scored. Editing the comment clears it and requires a new check.

= 0.1.9 =
* Pad the coaching block only, not the whole Jetpack comment form.

= 0.1.8 =
* Override Jetpack Comments zero padding so the form is not flush against its border.

= 0.1.7 =
* Pad the comment form so coaching UI is not flush against themed borders.
* Hide Post again when the native Comment button already re-scores.
* Place Post anyway beside the native Comment button on warning outcomes.

= 0.1.6 =
* Plugin name is The Better Thread: Comment Scoring.

= 0.1.5 =
* Reuse the widget score when the comment is posted. WordPress slash-escapes quotes before the submit check, which was causing a second score.

= 0.1.4 =
* Send the comment words to The Better Thread. WordPress block markers and tags are left out.

= 0.1.3 =
* Index a comment when it is first posted, not only when its status changes later.

= 0.1.2 =
* Index a comment when it is public, and remove it when it is not. Scoring alone does not write an embedding.

= 0.1.1 =
* Post a passed comment through the real form submit. WordPress names the Comment button `submit`, which hid `form.submit`.

= 0.1.0 =
* Initial release: settings, score proxy, coaching widget, submit enforcement, scores column.

== Upgrade Notice ==

= 0.1.15 =
Restricts comment scoring to accessible posts with open comments, including password-protected post checks.

= 0.1.14 =
Removes unused comment-edit scoring.

= 0.1.13 =
Comment edits are scored; failed edits are not saved.

= 0.1.12 =
Post anyway disables on edit inside Jetpack’s comment editor.

= 0.1.11 =
Post anyway stays visible but disabled after you edit a warned comment.

= 0.1.10 =
Fixes a Post anyway bypass after editing a warned comment.

= 0.1.9 =
Pads coaching messages only; leaves the Jetpack form chrome alone.

= 0.1.8 =
Fixes missing padding inside Jetpack Comments forms.

= 0.1.7 =
Comment form padding, Post anyway next to Comment, and no duplicate Post again.

= 0.1.6 =
The plugin name is The Better Thread: Comment Scoring.

== Screenshots ==

1. Settings screen with the API base URL, API key, and Test connection.
2. Coaching UI showing originality failure with criteria set to advisory.

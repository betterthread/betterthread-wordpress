<?php
/**
 * Plugin Name:       The Better Thread Comment Scoring
 * Plugin URI:        https://github.com/betterthread/betterthread-wordpress
 * Description:       Score and coach WordPress comments for quality and safety via The Better Thread API.
 * Version:           0.1.14
 * Requires at least: 6.4
 * Tested up to:      7.2
 * Requires PHP:      8.1
 * Author:            The Better Thread
 * Author URI:        https://www.thebetterthread.com
 * License:           GPLv2 or later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       betterthread
 *
 * @package BetterThread
 */

declare(strict_types=1);

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'BETTERTHREAD_VERSION', '0.1.14' );
define( 'BETTERTHREAD_PLUGIN_FILE', __FILE__ );
define( 'BETTERTHREAD_PLUGIN_DIR', plugin_dir_path( __FILE__ ) );
define( 'BETTERTHREAD_PLUGIN_URL', plugin_dir_url( __FILE__ ) );

require_once BETTERTHREAD_PLUGIN_DIR . 'includes/class-betterthread-text.php';
require_once BETTERTHREAD_PLUGIN_DIR . 'includes/class-betterthread-settings.php';
require_once BETTERTHREAD_PLUGIN_DIR . 'includes/class-betterthread-api-client.php';
require_once BETTERTHREAD_PLUGIN_DIR . 'includes/class-betterthread-score-store.php';
require_once BETTERTHREAD_PLUGIN_DIR . 'includes/class-betterthread-score-proxy.php';
require_once BETTERTHREAD_PLUGIN_DIR . 'includes/class-betterthread-comment-hooks.php';
require_once BETTERTHREAD_PLUGIN_DIR . 'includes/class-betterthread-comment-index.php';
require_once BETTERTHREAD_PLUGIN_DIR . 'includes/class-betterthread-frontend.php';
require_once BETTERTHREAD_PLUGIN_DIR . 'includes/class-betterthread-admin.php';
require_once BETTERTHREAD_PLUGIN_DIR . 'includes/class-betterthread-plugin.php';

Betterthread_Plugin::instance()->init();

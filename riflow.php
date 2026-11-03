<?php
/**
 * Plugin Name:       RiFlow
 * Plugin URI:        https://github.com/pintxostudio/riflow-wordpress
 * Description:       Score and coach WordPress comments for quality and safety via the RiFlow API.
 * Version:           0.1.0
 * Requires at least: 6.4
 * Requires PHP:      8.1
 * Author:            Pintxo Studio
 * Author URI:        https://pintxostudio.io
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       riflow
 *
 * @package RiFlow
 */

declare(strict_types=1);

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'RIFLOW_VERSION', '0.1.0' );
define( 'RIFLOW_PLUGIN_FILE', __FILE__ );
define( 'RIFLOW_PLUGIN_DIR', plugin_dir_path( __FILE__ ) );
define( 'RIFLOW_PLUGIN_URL', plugin_dir_url( __FILE__ ) );

require_once RIFLOW_PLUGIN_DIR . 'includes/class-riflow-settings.php';
require_once RIFLOW_PLUGIN_DIR . 'includes/class-riflow-api-client.php';
require_once RIFLOW_PLUGIN_DIR . 'includes/class-riflow-score-store.php';
require_once RIFLOW_PLUGIN_DIR . 'includes/class-riflow-score-proxy.php';
require_once RIFLOW_PLUGIN_DIR . 'includes/class-riflow-comment-hooks.php';
require_once RIFLOW_PLUGIN_DIR . 'includes/class-riflow-frontend.php';
require_once RIFLOW_PLUGIN_DIR . 'includes/class-riflow-admin.php';
require_once RIFLOW_PLUGIN_DIR . 'includes/class-riflow-plugin.php';

Riflow_Plugin::instance()->init();

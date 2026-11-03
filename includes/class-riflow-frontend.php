<?php
/**
 * Enqueue and mount the coaching widget on native comment forms.
 *
 * @package RiFlow
 */

declare(strict_types=1);

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class Riflow_Frontend {

	public function register(): void {
		add_action( 'wp_enqueue_scripts', array( $this, 'enqueue' ) );
	}

	public function enqueue(): void {
		if ( ! Riflow_Settings::is_enabled() ) {
			return;
		}
		if ( ! is_singular() || ! comments_open() ) {
			return;
		}

		$post_id = get_queried_object_id();
		if ( $post_id <= 0 ) {
			return;
		}

		$handle = 'riflow-widget';
		wp_enqueue_style(
			$handle,
			RIFLOW_PLUGIN_URL . 'assets/widget/riflow-widget.css',
			array(),
			RIFLOW_VERSION
		);
		wp_enqueue_script(
			$handle,
			RIFLOW_PLUGIN_URL . 'assets/widget/riflow-widget.js',
			array(),
			RIFLOW_VERSION,
			true
		);
		wp_enqueue_script(
			'riflow-mount',
			RIFLOW_PLUGIN_URL . 'assets/js/riflow-mount.js',
			array( $handle ),
			RIFLOW_VERSION,
			true
		);

		wp_localize_script(
			'riflow-mount',
			'riflowMount',
			array(
				'scoreUrl'  => Riflow_Score_Proxy::score_url(),
				'contextId' => (string) $post_id,
				'nonce'     => wp_create_nonce( 'wp_rest' ),
				'form'      => '#commentform',
				'textarea'  => '#comment',
			)
		);
	}
}

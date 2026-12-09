<?php
/**
 * Enqueue and mount the coaching widget on native comment forms.
 *
 * @package BetterThread
 */

declare(strict_types=1);

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class Betterthread_Frontend {

	public function register(): void {
		add_action( 'wp_enqueue_scripts', array( $this, 'enqueue' ) );
	}

	public function enqueue(): void {
		if ( ! Betterthread_Settings::is_enabled() ) {
			return;
		}
		if ( ! is_singular() || ! comments_open() ) {
			return;
		}

		$post_id = get_queried_object_id();
		if ( $post_id <= 0 || post_password_required( $post_id ) ) {
			return;
		}

		$handle = 'betterthread-widget';
		wp_enqueue_style(
			'betterthread-frontend',
			BETTERTHREAD_PLUGIN_URL . 'assets/css/frontend.css',
			array(),
			BETTERTHREAD_VERSION
		);
		wp_enqueue_style(
			$handle,
			BETTERTHREAD_PLUGIN_URL . 'assets/widget/betterthread-widget.css',
			array( 'betterthread-frontend' ),
			BETTERTHREAD_VERSION
		);
		wp_enqueue_script(
			$handle,
			BETTERTHREAD_PLUGIN_URL . 'assets/widget/betterthread-widget.js',
			array(),
			BETTERTHREAD_VERSION,
			true
		);
		wp_enqueue_script(
			'betterthread-mount',
			BETTERTHREAD_PLUGIN_URL . 'assets/js/betterthread-mount.js',
			array( $handle ),
			BETTERTHREAD_VERSION,
			true
		);

		wp_localize_script(
			'betterthread-mount',
			'betterthreadMount',
			array(
				'scoreUrl'  => Betterthread_Score_Proxy::score_url(),
				'contextId' => (string) $post_id,
				'nonce'     => wp_create_nonce( 'wp_rest' ),
				'form'      => '#commentform',
				'textarea'  => '#comment',
			)
		);
	}
}

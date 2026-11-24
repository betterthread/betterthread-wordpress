<?php
/**
 * Plugin bootstrap.
 *
 * @package BetterThread
 */

declare(strict_types=1);

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class Betterthread_Plugin {

	private static ?self $instance = null;

	public static function instance(): self {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	public function init(): void {
		( new Betterthread_Score_Proxy() )->register();
		( new Betterthread_Comment_Hooks() )->register();
		( new Betterthread_Comment_Index() )->register();
		( new Betterthread_Frontend() )->register();

		if ( is_admin() ) {
			( new Betterthread_Admin() )->register();
		}
	}
}

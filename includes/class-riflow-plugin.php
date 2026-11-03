<?php
/**
 * Plugin bootstrap.
 *
 * @package RiFlow
 */

declare(strict_types=1);

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class Riflow_Plugin {

	private static ?self $instance = null;

	public static function instance(): self {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	public function init(): void {
		( new Riflow_Score_Proxy() )->register();
		( new Riflow_Comment_Hooks() )->register();
		( new Riflow_Frontend() )->register();

		if ( is_admin() ) {
			( new Riflow_Admin() )->register();
		}
	}
}

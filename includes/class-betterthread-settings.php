<?php
/**
 * Plugin settings stored in options.
 *
 * @package BetterThread
 */

declare(strict_types=1);

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class Betterthread_Settings {

	public const OPTION_KEY = 'betterthread_settings';

	/**
	 * @return array{enabled:bool,api_key:string,api_base_url:string}
	 */
	public static function all(): array {
		$stored = get_option( self::OPTION_KEY, array() );
		if ( ! is_array( $stored ) ) {
			$stored = array();
		}

		return array(
			'enabled'      => ! empty( $stored['enabled'] ),
			'api_key'      => isset( $stored['api_key'] ) && is_string( $stored['api_key'] ) ? trim( $stored['api_key'] ) : '',
			'api_base_url' => isset( $stored['api_base_url'] ) && is_string( $stored['api_base_url'] ) ? untrailingslashit( trim( $stored['api_base_url'] ) ) : '',
		);
	}

	public static function is_enabled(): bool {
		$settings = self::all();
		return $settings['enabled'] && $settings['api_key'] !== '' && $settings['api_base_url'] !== '';
	}

	public static function api_key(): string {
		return self::all()['api_key'];
	}

	public static function api_base_url(): string {
		return self::all()['api_base_url'];
	}

	/**
	 * @param array<string,mixed> $input Raw settings from the form.
	 * @return array{enabled:bool,api_key:string,api_base_url:string}
	 */
	public static function sanitize( array $input ): array {
		$current = self::all();
		$api_key = isset( $input['api_key'] ) && is_string( $input['api_key'] ) ? trim( $input['api_key'] ) : '';
		if ( $api_key === '' ) {
			$api_key = $current['api_key'];
		}

		$base = isset( $input['api_base_url'] ) && is_string( $input['api_base_url'] ) ? trim( $input['api_base_url'] ) : '';
		$base = esc_url_raw( $base );
		if ( is_string( $base ) ) {
			$base = untrailingslashit( $base );
		} else {
			$base = '';
		}

		return array(
			'enabled'      => ! empty( $input['enabled'] ),
			'api_key'      => $api_key,
			'api_base_url' => $base,
		);
	}
}

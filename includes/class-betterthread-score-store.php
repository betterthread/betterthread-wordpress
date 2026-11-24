<?php
/**
 * Short-lived score cache and comment meta helpers.
 *
 * @package BetterThread
 */

declare(strict_types=1);

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class Betterthread_Score_Store {

	public const META_OUTCOME     = '_betterthread_outcome';
	public const META_ENFORCEMENT = '_betterthread_enforcement';
	public const META_CRITERIA    = '_betterthread_criteria';
	public const TRANSIENT_TTL    = 15 * MINUTE_IN_SECONDS;
	public const NOTICE_OPTION    = 'betterthread_admin_notices';

	/**
	 * @param array<string,mixed> $score Score response body.
	 */
	public static function remember( string $context_id, string $comment_text, array $score ): void {
		set_transient( self::transient_key( $context_id, $comment_text ), $score, self::TRANSIENT_TTL );
	}

	/**
	 * @return array<string,mixed>|null
	 */
	public static function recall( string $context_id, string $comment_text ): ?array {
		$value = get_transient( self::transient_key( $context_id, $comment_text ) );
		return is_array( $value ) ? $value : null;
	}

	public static function forget( string $context_id, string $comment_text ): void {
		delete_transient( self::transient_key( $context_id, $comment_text ) );
	}

	/**
	 * @param array<string,mixed> $score Score response body.
	 */
	public static function save_comment_meta( int $comment_id, array $score ): void {
		if ( isset( $score['outcome'] ) && is_string( $score['outcome'] ) ) {
			update_comment_meta( $comment_id, self::META_OUTCOME, sanitize_key( $score['outcome'] ) );
		}
		if ( isset( $score['enforcement'] ) && is_string( $score['enforcement'] ) ) {
			update_comment_meta( $comment_id, self::META_ENFORCEMENT, sanitize_key( $score['enforcement'] ) );
		}
		if ( isset( $score['criteria'] ) && is_array( $score['criteria'] ) ) {
			update_comment_meta( $comment_id, self::META_CRITERIA, wp_json_encode( $score['criteria'] ) );
		}
	}

	/**
	 * @return array{outcome:?string,enforcement:?string,criteria:array<int,array<string,mixed>>}
	 */
	public static function get_comment_score( int $comment_id ): array {
		$outcome     = get_comment_meta( $comment_id, self::META_OUTCOME, true );
		$enforcement = get_comment_meta( $comment_id, self::META_ENFORCEMENT, true );
		$raw         = get_comment_meta( $comment_id, self::META_CRITERIA, true );
		$criteria    = array();
		if ( is_string( $raw ) && $raw !== '' ) {
			$decoded = json_decode( $raw, true );
			if ( is_array( $decoded ) ) {
				$criteria = $decoded;
			}
		}

		return array(
			'outcome'     => is_string( $outcome ) && $outcome !== '' ? $outcome : null,
			'enforcement' => is_string( $enforcement ) && $enforcement !== '' ? $enforcement : null,
			'criteria'    => $criteria,
		);
	}

	public static function queue_admin_notice( string $code, string $message ): void {
		$notices   = get_option( self::NOTICE_OPTION, array() );
		if ( ! is_array( $notices ) ) {
			$notices = array();
		}
		$notices[] = array(
			'code'    => sanitize_key( $code ),
			'message' => sanitize_text_field( $message ),
			'time'    => time(),
		);
		// Keep the last few notices only.
		$notices = array_slice( $notices, -10 );
		update_option( self::NOTICE_OPTION, $notices, false );
	}

	/**
	 * @return array<int,array{code:string,message:string,time:int}>
	 */
	public static function consume_admin_notices(): array {
		$notices = get_option( self::NOTICE_OPTION, array() );
		delete_option( self::NOTICE_OPTION );
		return is_array( $notices ) ? $notices : array();
	}

	public static function is_billing_or_service_error( ?string $code ): bool {
		if ( null === $code || $code === '' ) {
			return true;
		}
		$fail_open = array(
			'trial-ended',
			'allowance-exhausted',
			'subscription-inactive',
			'usage-cap',
			'http-error',
			'api-error',
			'not-configured',
		);
		return in_array( $code, $fail_open, true );
	}

	private static function transient_key( string $context_id, string $comment_text ): string {
		$hash = md5( (string) get_current_blog_id() . '|' . $context_id . '|' . $comment_text );
		return 'betterthread_score_' . $hash;
	}
}

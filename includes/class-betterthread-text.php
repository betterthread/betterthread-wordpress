<?php
/**
 * Plain text for score and index calls.
 *
 * @package BetterThread
 */

declare(strict_types=1);

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class Betterthread_Text {

	/** Matches API default MAX_COMMENT_TEXT_LENGTH. */
	public const MAX_COMMENT_TEXT = 2000;

	/** Matches API default MAX_CONTEXT_TEXT_LENGTH. */
	public const MAX_CONTEXT_TEXT = 8000;

	/**
	 * Drop WordPress block markers and tags. The scorer should see the words.
	 */
	public static function plain( string $value ): string {
		$without_comments = preg_replace( '/<!--.*?-->/s', ' ', $value );
		if ( ! is_string( $without_comments ) ) {
			$without_comments = $value;
		}

		$text = wp_strip_all_tags( $without_comments );
		$text = html_entity_decode( $text, ENT_QUOTES | ENT_HTML5, 'UTF-8' );
		$text = preg_replace( "/[ \t\x{00A0}]+/u", ' ', $text );
		if ( ! is_string( $text ) ) {
			return trim( $without_comments );
		}
		$text = preg_replace( "/\n{3,}/", "\n\n", $text );

		return trim( is_string( $text ) ? $text : '' );
	}

	/**
	 * Comment body for score/index calls, capped to the API limit.
	 */
	public static function comment_for_api( string $value ): string {
		return self::truncate( self::plain( $value ), self::MAX_COMMENT_TEXT );
	}

	public static function post_context( WP_Post $post ): string {
		return self::truncate(
			self::plain( $post->post_title . "\n\n" . $post->post_content ),
			self::MAX_CONTEXT_TEXT
		);
	}

	private static function truncate( string $text, int $max_length ): string {
		if ( $max_length < 1 || $text === '' ) {
			return $text;
		}
		if ( function_exists( 'mb_strlen' ) && function_exists( 'mb_substr' ) ) {
			if ( mb_strlen( $text, 'UTF-8' ) <= $max_length ) {
				return $text;
			}
			return rtrim( mb_substr( $text, 0, $max_length, 'UTF-8' ) );
		}
		if ( strlen( $text ) <= $max_length ) {
			return $text;
		}
		return rtrim( substr( $text, 0, $max_length ) );
	}
}

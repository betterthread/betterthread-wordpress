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

	public static function post_context( WP_Post $post ): string {
		return self::plain( $post->post_title . "\n\n" . $post->post_content );
	}
}

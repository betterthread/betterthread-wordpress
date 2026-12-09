<?php
/**
 * Host score route for the coaching widget.
 *
 * @package BetterThread
 */

declare(strict_types=1);

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class Betterthread_Score_Proxy {

	public const REST_NAMESPACE = 'betterthread/v1';
	public const REST_ROUTE     = '/score';

	public function register(): void {
		add_action( 'rest_api_init', array( $this, 'register_routes' ) );
	}

	public function register_routes(): void {
		register_rest_route(
			self::REST_NAMESPACE,
			self::REST_ROUTE,
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'handle_score' ),
				'permission_callback' => array( $this, 'permission_check' ),
			)
		);
	}

	/**
	 * Public form may call this; require a valid WP REST nonce and verify
	 * the visitor is allowed to view and comment on the target post.
	 *
	 * @param WP_REST_Request $request Request.
	 */
	public function permission_check( WP_REST_Request $request ): bool {
		$nonce = $request->get_header( 'X-WP-Nonce' );
		if ( ! is_string( $nonce ) || $nonce === '' ) {
			$nonce = $request->get_param( '_wpnonce' );
		}
		if ( ! is_string( $nonce ) || wp_verify_nonce( $nonce, 'wp_rest' ) === false ) {
			return false;
		}

		if ( get_option( 'comment_registration' ) && ! is_user_logged_in() ) {
			return false;
		}

		$params     = $request->get_json_params();
		$context_id = isset( $params['contextId'] ) ? absint( $params['contextId'] ) : 0;
		if ( $context_id <= 0 ) {
			return false;
		}

		$post = get_post( $context_id );
		return $this->can_score_post( $post );
	}

	/**
	 * Check whether the current visitor may trigger scoring for a post.
	 *
	 * @param mixed $post Post object or null.
	 */
	private function can_score_post( $post ): bool {
		if ( ! $post instanceof WP_Post ) {
			return false;
		}
		if ( ! is_post_publicly_viewable( $post ) ) {
			return false;
		}
		if ( post_password_required( $post ) ) {
			return false;
		}
		if ( ! comments_open( $post ) ) {
			return false;
		}
		return true;
	}

	/**
	 * @param WP_REST_Request $request Request.
	 * @return WP_REST_Response|WP_Error
	 */
	public function handle_score( WP_REST_Request $request ) {
		if ( ! Betterthread_Settings::is_enabled() ) {
			return new WP_REST_Response(
				array(
					'code'    => 'not-configured',
					'message' => 'The Better Thread is not enabled.',
				),
				503
			);
		}

		$params       = $request->get_json_params();
		$comment_text = isset( $params['commentText'] ) && is_string( $params['commentText'] ) ? Betterthread_Text::comment_for_api( $params['commentText'] ) : '';
		$context_id   = isset( $params['contextId'] ) ? (string) $params['contextId'] : '';

		if ( $comment_text === '' || $context_id === '' ) {
			return new WP_REST_Response(
				array(
					'code'    => 'invalid-request',
					'message' => 'commentText and contextId are required.',
				),
				400
			);
		}

		$post_id = absint( $context_id );
		$post    = get_post( $post_id );
		if ( ! $this->can_score_post( $post ) ) {
			return new WP_REST_Response(
				array(
					'code'    => 'invalid-context',
					'message' => 'Unknown post context.',
				),
				400
			);
		}

		$context_text = Betterthread_Text::post_context( $post );
		$client       = new Betterthread_Api_Client();
		$result       = $client->score_comment(
			array(
				'commentText' => $comment_text,
				'contextText' => $context_text,
				'contextId'   => (string) $post_id,
			)
		);

		if ( ! $result['ok'] || ! is_array( $result['body'] ) ) {
			$error = $result['error'] ?? array(
				'code'    => 'api-error',
				'message' => 'Score request failed.',
			);
			$status = $result['status'] > 0 ? $result['status'] : 502;
			if ( Betterthread_Score_Store::is_billing_or_service_error( $error['code'] ?? null ) ) {
				Betterthread_Score_Store::queue_admin_notice(
					$error['code'] ?? 'api-error',
					$error['message'] ?? 'Score request failed.'
				);
			}
			return new WP_REST_Response( $error, $status >= 400 ? $status : 502 );
		}

		Betterthread_Score_Store::remember( (string) $post_id, $comment_text, $result['body'] );

		return new WP_REST_Response( $result['body'], 201 );
	}

	public static function score_url(): string {
		return rest_url( self::REST_NAMESPACE . self::REST_ROUTE );
	}
}

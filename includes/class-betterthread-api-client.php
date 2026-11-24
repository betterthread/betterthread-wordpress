<?php
/**
 * HTTP client for the BetterThread /v1 customer API.
 *
 * @package BetterThread
 */

declare(strict_types=1);

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class Betterthread_Api_Client {

	private string $base_url;
	private string $api_key;

	public function __construct( ?string $base_url = null, ?string $api_key = null ) {
		$this->base_url = $base_url ?? Betterthread_Settings::api_base_url();
		$this->api_key  = $api_key ?? Betterthread_Settings::api_key();
	}

	/**
	 * @return array{ok:bool,status:int,body:?array<string,mixed>,error:?array{code?:string,message?:string}}
	 */
	public function get_policies(): array {
		return $this->request( 'GET', '/v1/policies' );
	}

	/**
	 * @param array{commentText:string,contextText:string,contextId?:string} $body
	 * @return array{ok:bool,status:int,body:?array<string,mixed>,error:?array{code?:string,message?:string}}
	 */
	public function score_comment( array $body ): array {
		return $this->request( 'POST', '/v1/comments/score', $body );
	}

	/**
	 * Add or replace an indexed comment. Empty body on success.
	 *
	 * @param array{commentText:string,contextText:string,contextId:string} $body
	 * @return array{ok:bool,status:int,body:?array<string,mixed>,error:?array{code?:string,message?:string}}
	 */
	public function put_comment( string $comment_id, array $body ): array {
		return $this->request( 'PUT', '/v1/comments/' . rawurlencode( $comment_id ), $body );
	}

	/**
	 * Remove an indexed comment. 204 when it is gone, including when it was never indexed.
	 *
	 * @return array{ok:bool,status:int,body:?array<string,mixed>,error:?array{code?:string,message?:string}}
	 */
	public function delete_comment( string $comment_id ): array {
		return $this->request( 'DELETE', '/v1/comments/' . rawurlencode( $comment_id ) );
	}

	/**
	 * @param array<string,mixed>|null $json_body
	 * @return array{ok:bool,status:int,body:?array<string,mixed>,error:?array{code?:string,message?:string}}
	 */
	private function request( string $method, string $path, ?array $json_body = null ): array {
		if ( $this->base_url === '' || $this->api_key === '' ) {
			return array(
				'ok'     => false,
				'status' => 0,
				'body'   => null,
				'error'  => array(
					'code'    => 'not-configured',
					'message' => 'API base URL or API key is missing.',
				),
			);
		}

		$url  = $this->base_url . $path;
		$args = array(
			'method'  => $method,
			'timeout' => 15,
			'headers' => array(
				'Accept'        => 'application/json',
				'Authorization' => 'Bearer ' . $this->api_key,
			),
		);

		if ( null !== $json_body ) {
			$args['headers']['Content-Type'] = 'application/json';
			$args['body']                   = wp_json_encode( $json_body );
		}

		$response = wp_remote_request( $url, $args );
		if ( is_wp_error( $response ) ) {
			return array(
				'ok'     => false,
				'status' => 0,
				'body'   => null,
				'error'  => array(
					'code'    => 'http-error',
					'message' => $response->get_error_message(),
				),
			);
		}

		$status = (int) wp_remote_retrieve_response_code( $response );
		$raw    = wp_remote_retrieve_body( $response );
		$decoded = json_decode( $raw, true );
		$body    = is_array( $decoded ) ? $decoded : null;

		if ( $status >= 200 && $status < 300 ) {
			return array(
				'ok'     => true,
				'status' => $status,
				'body'   => $body,
				'error'  => null,
			);
		}

		$error = array();
		if ( is_array( $body ) ) {
			if ( isset( $body['code'] ) && is_string( $body['code'] ) ) {
				$error['code'] = $body['code'];
			}
			if ( isset( $body['message'] ) && is_string( $body['message'] ) ) {
				$error['message'] = $body['message'];
			}
		}
		if ( $error === array() ) {
			$error = array(
				'code'    => 'api-error',
				'message' => sprintf( 'API returned HTTP %d.', $status ),
			);
		}

		return array(
			'ok'     => false,
			'status' => $status,
			'body'   => $body,
			'error'  => $error,
		);
	}
}

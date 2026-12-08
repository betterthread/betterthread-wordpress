<?php
/**
 * Server-side scoring on native comment submit.
 *
 * @package BetterThread
 */

declare(strict_types=1);

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class Betterthread_Comment_Hooks {

	/** @var array<string,mixed>|null */
	private ?array $pending_score = null;

	/** @var bool */
	private bool $hold_for_moderation = false;

	public function register(): void {
		add_filter( 'preprocess_comment', array( $this, 'preprocess_comment' ), 20 );
		add_filter( 'pre_comment_approved', array( $this, 'pre_comment_approved' ), 20, 2 );
		add_action( 'comment_post', array( $this, 'comment_post' ), 20, 2 );
	}

	/**
	 * @param array<string,mixed> $commentdata Comment fields.
	 * @return array<string,mixed>
	 */
	public function preprocess_comment( array $commentdata ): array {
		$this->pending_score       = null;
		$this->hold_for_moderation = false;

		if ( ! Betterthread_Settings::is_enabled() ) {
			return $commentdata;
		}

		// wp_new_comment() passes slashed data into this filter. The widget score was not slashed.
		$content = isset( $commentdata['comment_content'] ) ? Betterthread_Text::comment_for_api( wp_unslash( (string) $commentdata['comment_content'] ) ) : '';
		$post_id = isset( $commentdata['comment_post_ID'] ) ? absint( $commentdata['comment_post_ID'] ) : 0;
		if ( $content === '' || $post_id <= 0 ) {
			return $commentdata;
		}

		$score = Betterthread_Score_Store::recall( (string) $post_id, $content );
		if ( null === $score ) {
			$post = get_post( $post_id );
			if ( ! $post instanceof WP_Post ) {
				return $commentdata;
			}
			$context_text = Betterthread_Text::post_context( $post );
			$client       = new Betterthread_Api_Client();
			$result       = $client->score_comment(
				array(
					'commentText' => $content,
					'contextText' => $context_text,
					'contextId'   => (string) $post_id,
				)
			);

			if ( ! $result['ok'] || ! is_array( $result['body'] ) ) {
				$error = $result['error'] ?? array(
					'code'    => 'api-error',
					'message' => 'Score request failed on submit.',
				);
				Betterthread_Score_Store::queue_admin_notice(
					$error['code'] ?? 'api-error',
					$error['message'] ?? 'Score request failed on submit.'
				);
				// Fail open: publish without a score.
				return $commentdata;
			}
			$score = $result['body'];
		}

		$this->pending_score = $score;
		Betterthread_Score_Store::forget( (string) $post_id, $content );

		$enforcement = isset( $score['enforcement'] ) ? (string) $score['enforcement'] : 'shadow';
		$outcome     = isset( $score['outcome'] ) ? (string) $score['outcome'] : 'passed';
		if ( $enforcement === 'enforce' && $outcome === 'failed' ) {
			$this->hold_for_moderation = true;
		}

		return $commentdata;
	}

	/**
	 * @param int|string|WP_Error $approved Approval state.
	 * @param array<string,mixed> $commentdata Comment fields.
	 * @return int|string|WP_Error
	 */
	public function pre_comment_approved( $approved, array $commentdata ) {
		if ( $this->hold_for_moderation ) {
			return 0;
		}
		return $approved;
	}

	/**
	 * @param int        $comment_id Comment ID.
	 * @param int|string $approved   Approval state.
	 */
	public function comment_post( int $comment_id, $approved ): void {
		if ( null === $this->pending_score ) {
			return;
		}
		Betterthread_Score_Store::save_comment_meta( $comment_id, $this->pending_score );
		$this->pending_score       = null;
		$this->hold_for_moderation = false;
	}
}

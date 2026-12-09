<?php
/**
 * Keep the originality index in step with public comments.
 *
 * @package BetterThread
 */

declare(strict_types=1);

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class Betterthread_Comment_Index {

	public function register(): void {
		// Insert does not fire transition_comment_status. A comment created
		// already approved would never be indexed without this hook.
		add_action( 'wp_insert_comment', array( $this, 'on_insert_comment' ), 20, 2 );
		add_action( 'transition_comment_status', array( $this, 'on_comment_status' ), 20, 3 );
		add_action( 'edit_comment', array( $this, 'on_edit_comment' ), 20 );
		add_action( 'delete_comment', array( $this, 'on_delete_comment' ), 20 );
		add_action( 'transition_post_status', array( $this, 'on_post_status' ), 20, 3 );
		add_action( 'admin_init', array( $this, 'backfill_public_comments' ) );
	}

	/**
	 * @param int        $comment_id Comment ID.
	 * @param WP_Comment $comment    Comment.
	 */
	public function on_insert_comment( int $comment_id, WP_Comment $comment ): void {
		if ( 'approved' === wp_get_comment_status( $comment ) ) {
			$this->put( $comment );
		}
	}

	/**
	 * Index comments that were already public before this version.
	 */
	public function backfill_public_comments(): void {
		if ( ! current_user_can( 'manage_options' ) || ! Betterthread_Settings::is_enabled() ) {
			return;
		}
		if ( get_option( 'betterthread_index_sync_version' ) === BETTERTHREAD_VERSION ) {
			return;
		}

		$comments = get_comments(
			array(
				'status' => 'approve',
				'type'   => 'comment',
			)
		);
		if ( is_array( $comments ) ) {
			foreach ( $comments as $comment ) {
				if ( $comment instanceof WP_Comment ) {
					$this->put( $comment );
				}
			}
		}

		update_option( 'betterthread_index_sync_version', BETTERTHREAD_VERSION, false );
	}

	/**
	 * @param string     $new_status New status name.
	 * @param string     $old_status Previous status name.
	 * @param WP_Comment $comment    Comment.
	 */
	public function on_comment_status( string $new_status, string $old_status, WP_Comment $comment ): void {
		if ( 'approved' === $new_status ) {
			$this->put( $comment );
			return;
		}
		if ( 'approved' === $old_status ) {
			$this->delete( (int) $comment->comment_ID );
		}
	}

	public function on_edit_comment( int $comment_id ): void {
		$comment = get_comment( $comment_id );
		if ( $comment instanceof WP_Comment && 'approved' === wp_get_comment_status( $comment ) ) {
			$this->put( $comment );
		}
	}

	public function on_delete_comment( int $comment_id ): void {
		$this->delete( $comment_id );
	}

	/**
	 * @param string  $new_status New post status.
	 * @param string  $old_status Previous post status.
	 * @param WP_Post $post       Post.
	 */
	public function on_post_status( string $new_status, string $old_status, WP_Post $post ): void {
		if ( $new_status === $old_status || ! Betterthread_Settings::is_enabled() ) {
			return;
		}

		$comments = get_comments(
			array(
				'post_id' => $post->ID,
				'status'  => 'approve',
				'type'    => 'comment',
			)
		);
		if ( ! is_array( $comments ) ) {
			return;
		}

		foreach ( $comments as $comment ) {
			if ( ! $comment instanceof WP_Comment ) {
				continue;
			}
			if ( 'publish' === $new_status ) {
				$this->put( $comment );
			} elseif ( 'publish' === $old_status ) {
				$this->delete( (int) $comment->comment_ID );
			}
		}
	}

	private function put( WP_Comment $comment ): void {
		if ( ! Betterthread_Settings::is_enabled() || ! $this->is_native_comment( $comment ) ) {
			return;
		}
		if ( 'approved' !== wp_get_comment_status( $comment ) ) {
			return;
		}

		$post = get_post( (int) $comment->comment_post_ID );
		if ( ! $post instanceof WP_Post || ! is_post_publicly_viewable( $post ) ) {
			return;
		}
		if ( '' !== $post->post_password && ! current_user_can( 'moderate_comments' ) && ! wp_doing_cron() && post_password_required( $post ) ) {
			return;
		}

		$comment_text = Betterthread_Text::comment_for_api( (string) $comment->comment_content );
		if ( $comment_text === '' ) {
			return;
		}

		$client = new Betterthread_Api_Client();
		$result = $client->put_comment(
			(string) $comment->comment_ID,
			array(
				'commentText' => $comment_text,
				'contextText' => Betterthread_Text::post_context( $post ),
				'contextId'   => (string) $post->ID,
			)
		);
		$this->notice_on_failure( $result, 'Could not add the comment to the originality index.' );
	}

	private function delete( int $comment_id ): void {
		if ( ! Betterthread_Settings::is_enabled() || $comment_id <= 0 ) {
			return;
		}

		$client = new Betterthread_Api_Client();
		$result = $client->delete_comment( (string) $comment_id );
		$this->notice_on_failure( $result, 'Could not remove the comment from the originality index.' );
	}

	private function is_native_comment( WP_Comment $comment ): bool {
		$type = (string) $comment->comment_type;
		return $type === '' || $type === 'comment';
	}

	/**
	 * @param array{ok:bool,status:int,body:?array<string,mixed>,error:?array{code?:string,message?:string}} $result
	 */
	private function notice_on_failure( array $result, string $fallback ): void {
		if ( $result['ok'] ) {
			return;
		}
		$code = $result['error']['code'] ?? 'api-error';
		if ( 'original-off' === $code ) {
			return;
		}
		Betterthread_Score_Store::queue_admin_notice(
			$code,
			$result['error']['message'] ?? $fallback
		);
	}
}

<?php
/**
 * wp-admin settings, notices, and scores column.
 *
 * @package BetterThread
 */

declare(strict_types=1);

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class Betterthread_Admin {

	public function register(): void {
		add_action( 'admin_menu', array( $this, 'add_menu' ) );
		add_action( 'admin_init', array( $this, 'register_settings' ) );
		add_action( 'admin_init', array( $this, 'add_privacy_policy' ) );
		add_action( 'admin_notices', array( $this, 'render_notices' ) );
		add_action( 'admin_post_betterthread_test_connection', array( $this, 'handle_test_connection' ) );
		add_filter( 'manage_edit-comments_columns', array( $this, 'comments_columns' ) );
		add_action( 'manage_comments_custom_column', array( $this, 'comments_column_content' ), 10, 2 );
		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_admin' ) );
	}

	public function enqueue_admin( string $hook ): void {
		if ( 'settings_page_betterthread' !== $hook && 'edit-comments.php' !== $hook ) {
			return;
		}
		wp_enqueue_style(
			'betterthread-admin',
			BETTERTHREAD_PLUGIN_URL . 'assets/css/admin.css',
			array(),
			BETTERTHREAD_VERSION
		);
	}

	public function add_menu(): void {
		add_options_page(
			__( 'The Better Thread: Comment Scoring', 'betterthread' ),
			__( 'The Better Thread: Comment Scoring', 'betterthread' ),
			'manage_options',
			'betterthread',
			array( $this, 'render_settings_page' )
		);
	}

	public function add_privacy_policy(): void {
		if ( ! function_exists( 'wp_add_privacy_policy_content' ) ) {
			return;
		}

		$content  = '<p>';
		$content .= sprintf(
			/* translators: 1: comment text field name, 2: post text field name, 3: privacy policy URL, 4: terms URL */
			__( 'This plugin requires a The Better Thread account. When scoring a comment, and again when a public comment is indexed, it sends the comment text (%1$s) and the post text (%2$s) to The Better Thread. See the <a href="%3$s">privacy policy</a> and <a href="%4$s">terms</a>.', 'betterthread' ),
			'commentText',
			'contextText',
			esc_url( 'https://www.thebetterthread.com/privacy' ),
			esc_url( 'https://www.thebetterthread.com/terms' )
		);
		$content .= '</p>';

		wp_add_privacy_policy_content(
			__( 'The Better Thread: Comment Scoring', 'betterthread' ),
			wp_kses_post( $content )
		);
	}

	public function register_settings(): void {
		register_setting(
			'betterthread_settings_group',
			Betterthread_Settings::OPTION_KEY,
			array(
				'type'              => 'array',
				'sanitize_callback' => array( Betterthread_Settings::class, 'sanitize' ),
				'default'           => array(
					'enabled'      => false,
					'api_key'      => '',
					'api_base_url' => '',
				),
			)
		);
	}

	public function render_settings_page(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			return;
		}
		$settings = Betterthread_Settings::all();
		$policy   = null;
		if ( Betterthread_Settings::is_enabled() ) {
			$client = new Betterthread_Api_Client();
			$result = $client->get_policies();
			if ( $result['ok'] ) {
				$policy = $result['body'];
			}
		}
		?>
		<div class="wrap betterthread-settings">
			<h1><?php echo esc_html__( 'The Better Thread: Comment Scoring', 'betterthread' ); ?></h1>
			<p><?php echo esc_html__( 'Score and coach native WordPress comments. Paste your site API key from The Better Thread portal. Plan limits are enforced by The Better Thread service, not this plugin.', 'betterthread' ); ?></p>

			<form method="post" action="options.php">
				<?php settings_fields( 'betterthread_settings_group' ); ?>
				<table class="form-table" role="presentation">
					<tr>
						<th scope="row"><?php echo esc_html__( 'Enable', 'betterthread' ); ?></th>
						<td>
							<label>
								<input type="checkbox" name="<?php echo esc_attr( Betterthread_Settings::OPTION_KEY ); ?>[enabled]" value="1" <?php checked( $settings['enabled'] ); ?> />
								<?php echo esc_html__( 'Score comments with The Better Thread', 'betterthread' ); ?>
							</label>
						</td>
					</tr>
					<tr>
						<th scope="row"><label for="betterthread-api-base-url"><?php echo esc_html__( 'API base URL', 'betterthread' ); ?></label></th>
						<td>
							<input
								type="url"
								class="regular-text"
								id="betterthread-api-base-url"
								name="<?php echo esc_attr( Betterthread_Settings::OPTION_KEY ); ?>[api_base_url]"
								value="<?php echo esc_attr( $settings['api_base_url'] ); ?>"
								placeholder="https://api.example.com"
							/>
							<p class="description"><?php echo esc_html__( 'Origin only, without a trailing slash. The plugin calls /v1 on this host.', 'betterthread' ); ?></p>
						</td>
					</tr>
					<tr>
						<th scope="row"><label for="betterthread-api-key"><?php echo esc_html__( 'API key', 'betterthread' ); ?></label></th>
						<td>
							<input
								type="password"
								class="regular-text"
								id="betterthread-api-key"
								name="<?php echo esc_attr( Betterthread_Settings::OPTION_KEY ); ?>[api_key]"
								value=""
								autocomplete="off"
								placeholder="<?php echo $settings['api_key'] !== '' ? esc_attr__( '•••••••• (saved)', 'betterthread' ) : ''; ?>"
							/>
							<p class="description"><?php echo esc_html__( 'Leave blank to keep the saved key. The key never leaves your server.', 'betterthread' ); ?></p>
						</td>
					</tr>
				</table>
				<?php submit_button( __( 'Save settings', 'betterthread' ) ); ?>
			</form>

			<?php if ( is_array( $policy ) ) : ?>
				<h2><?php echo esc_html__( 'Current policy', 'betterthread' ); ?></h2>
				<p class="description"><?php echo esc_html__( 'Read from GET /v1/policies. Change thresholds and shadow mode in The Better Thread portal.', 'betterthread' ); ?></p>
				<pre class="betterthread-policy"><?php echo esc_html( wp_json_encode( $policy, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES ) ); ?></pre>
			<?php endif; ?>

			<h2><?php echo esc_html__( 'Test connection', 'betterthread' ); ?></h2>
			<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
				<input type="hidden" name="action" value="betterthread_test_connection" />
				<?php wp_nonce_field( 'betterthread_test_connection' ); ?>
				<?php submit_button( __( 'Test connection', 'betterthread' ), 'secondary', 'submit', false ); ?>
			</form>
		</div>
		<?php
	}

	public function handle_test_connection(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'Forbidden', 'betterthread' ) );
		}
		check_admin_referer( 'betterthread_test_connection' );

		$client = new Betterthread_Api_Client();
		$result = $client->get_policies();
		if ( $result['ok'] ) {
			add_settings_error(
				'betterthread',
				'betterthread_test_ok',
				__( 'Connection succeeded. Policies loaded.', 'betterthread' ),
				'success'
			);
		} else {
			$message = $result['error']['message'] ?? __( 'Connection failed.', 'betterthread' );
			$code    = $result['error']['code'] ?? 'api-error';
			add_settings_error(
				'betterthread',
				'betterthread_test_fail',
				sprintf(
					/* translators: 1: error code, 2: error message */
					__( 'Connection failed (%1$s): %2$s', 'betterthread' ),
					$code,
					$message
				),
				'error'
			);
		}
		set_transient( 'settings_errors', get_settings_errors(), 30 );
		wp_safe_redirect( admin_url( 'options-general.php?page=betterthread' ) );
		exit;
	}

	public function render_notices(): void {
		settings_errors( 'betterthread' );

		$stored = get_transient( 'settings_errors' );
		if ( is_array( $stored ) ) {
			foreach ( $stored as $error ) {
				if ( ! is_array( $error ) || ( $error['setting'] ?? '' ) !== 'betterthread' ) {
					continue;
				}
				printf(
					'<div class="notice notice-%1$s is-dismissible"><p>%2$s</p></div>',
					esc_attr( $error['type'] ?? 'info' ),
					esc_html( (string) ( $error['message'] ?? '' ) )
				);
			}
			delete_transient( 'settings_errors' );
		}

		$notices = Betterthread_Score_Store::consume_admin_notices();
		foreach ( $notices as $notice ) {
			printf(
				'<div class="notice notice-warning is-dismissible"><p><strong>%1$s</strong> %2$s</p></div>',
				esc_html__( 'The Better Thread:', 'betterthread' ),
				esc_html(
					sprintf(
						/* translators: 1: error code, 2: message */
						__( 'Comment published without a score (%1$s): %2$s', 'betterthread' ),
						$notice['code'] ?? 'error',
						$notice['message'] ?? ''
					)
				)
			);
		}
	}

	/**
	 * @param array<string,string> $columns Columns.
	 * @return array<string,string>
	 */
	public function comments_columns( array $columns ): array {
		$columns['betterthread_score'] = __( 'The Better Thread', 'betterthread' );
		return $columns;
	}

	/**
	 * @param string $column     Column key.
	 * @param string $comment_id Comment ID.
	 */
	public function comments_column_content( string $column, string $comment_id ): void {
		if ( 'betterthread_score' !== $column ) {
			return;
		}
		$score = Betterthread_Score_Store::get_comment_score( (int) $comment_id );
		if ( null === $score['outcome'] ) {
			echo '&mdash;';
			return;
		}
		$label = $score['outcome'];
		if ( $score['enforcement'] ) {
			$label .= ' / ' . $score['enforcement'];
		}
		printf(
			'<span class="betterthread-score-badge betterthread-score-%1$s">%2$s</span>',
			esc_attr( sanitize_html_class( (string) $score['outcome'] ) ),
			esc_html( $label )
		);
	}
}

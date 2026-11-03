<?php
/**
 * wp-admin settings, notices, and scores column.
 *
 * @package RiFlow
 */

declare(strict_types=1);

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class Riflow_Admin {

	public function register(): void {
		add_action( 'admin_menu', array( $this, 'add_menu' ) );
		add_action( 'admin_init', array( $this, 'register_settings' ) );
		add_action( 'admin_notices', array( $this, 'render_notices' ) );
		add_action( 'admin_post_riflow_test_connection', array( $this, 'handle_test_connection' ) );
		add_filter( 'manage_edit-comments_columns', array( $this, 'comments_columns' ) );
		add_action( 'manage_comments_custom_column', array( $this, 'comments_column_content' ), 10, 2 );
		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_admin' ) );
	}

	public function enqueue_admin( string $hook ): void {
		if ( 'settings_page_riflow' !== $hook && 'edit-comments.php' !== $hook ) {
			return;
		}
		wp_enqueue_style(
			'riflow-admin',
			RIFLOW_PLUGIN_URL . 'assets/css/admin.css',
			array(),
			RIFLOW_VERSION
		);
	}

	public function add_menu(): void {
		add_options_page(
			__( 'RiFlow', 'riflow' ),
			__( 'RiFlow', 'riflow' ),
			'manage_options',
			'riflow',
			array( $this, 'render_settings_page' )
		);
	}

	public function register_settings(): void {
		register_setting(
			'riflow_settings_group',
			Riflow_Settings::OPTION_KEY,
			array(
				'type'              => 'array',
				'sanitize_callback' => array( Riflow_Settings::class, 'sanitize' ),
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
		$settings = Riflow_Settings::all();
		$policy   = null;
		if ( Riflow_Settings::is_enabled() ) {
			$client = new Riflow_Api_Client();
			$result = $client->get_policies();
			if ( $result['ok'] ) {
				$policy = $result['body'];
			}
		}
		?>
		<div class="wrap riflow-settings">
			<h1><?php echo esc_html__( 'RiFlow', 'riflow' ); ?></h1>
			<p><?php echo esc_html__( 'Score and coach native WordPress comments. Paste your site API key from the RiFlow portal. Plan limits are enforced by the RiFlow service, not this plugin.', 'riflow' ); ?></p>

			<form method="post" action="options.php">
				<?php settings_fields( 'riflow_settings_group' ); ?>
				<table class="form-table" role="presentation">
					<tr>
						<th scope="row"><?php echo esc_html__( 'Enable', 'riflow' ); ?></th>
						<td>
							<label>
								<input type="checkbox" name="<?php echo esc_attr( Riflow_Settings::OPTION_KEY ); ?>[enabled]" value="1" <?php checked( $settings['enabled'] ); ?> />
								<?php echo esc_html__( 'Score comments with RiFlow', 'riflow' ); ?>
							</label>
						</td>
					</tr>
					<tr>
						<th scope="row"><label for="riflow-api-base-url"><?php echo esc_html__( 'API base URL', 'riflow' ); ?></label></th>
						<td>
							<input
								type="url"
								class="regular-text"
								id="riflow-api-base-url"
								name="<?php echo esc_attr( Riflow_Settings::OPTION_KEY ); ?>[api_base_url]"
								value="<?php echo esc_attr( $settings['api_base_url'] ); ?>"
								placeholder="https://api.example.com"
							/>
							<p class="description"><?php echo esc_html__( 'Origin only, without a trailing slash. The plugin calls /v1 on this host.', 'riflow' ); ?></p>
						</td>
					</tr>
					<tr>
						<th scope="row"><label for="riflow-api-key"><?php echo esc_html__( 'API key', 'riflow' ); ?></label></th>
						<td>
							<input
								type="password"
								class="regular-text"
								id="riflow-api-key"
								name="<?php echo esc_attr( Riflow_Settings::OPTION_KEY ); ?>[api_key]"
								value=""
								autocomplete="off"
								placeholder="<?php echo $settings['api_key'] !== '' ? esc_attr__( '•••••••• (saved)', 'riflow' ) : ''; ?>"
							/>
							<p class="description"><?php echo esc_html__( 'Leave blank to keep the saved key. The key never leaves your server.', 'riflow' ); ?></p>
						</td>
					</tr>
				</table>
				<?php submit_button( __( 'Save settings', 'riflow' ) ); ?>
			</form>

			<?php if ( is_array( $policy ) ) : ?>
				<h2><?php echo esc_html__( 'Current policy', 'riflow' ); ?></h2>
				<p class="description"><?php echo esc_html__( 'Read from GET /v1/policies. Change thresholds and shadow mode in the RiFlow portal.', 'riflow' ); ?></p>
				<pre class="riflow-policy"><?php echo esc_html( wp_json_encode( $policy, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES ) ); ?></pre>
			<?php endif; ?>

			<h2><?php echo esc_html__( 'Test connection', 'riflow' ); ?></h2>
			<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
				<input type="hidden" name="action" value="riflow_test_connection" />
				<?php wp_nonce_field( 'riflow_test_connection' ); ?>
				<?php submit_button( __( 'Test connection', 'riflow' ), 'secondary', 'submit', false ); ?>
			</form>
		</div>
		<?php
	}

	public function handle_test_connection(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'Forbidden', 'riflow' ) );
		}
		check_admin_referer( 'riflow_test_connection' );

		$client = new Riflow_Api_Client();
		$result = $client->get_policies();
		if ( $result['ok'] ) {
			add_settings_error(
				'riflow',
				'riflow_test_ok',
				__( 'Connection succeeded. Policies loaded.', 'riflow' ),
				'success'
			);
		} else {
			$message = $result['error']['message'] ?? __( 'Connection failed.', 'riflow' );
			$code    = $result['error']['code'] ?? 'api-error';
			add_settings_error(
				'riflow',
				'riflow_test_fail',
				sprintf(
					/* translators: 1: error code, 2: error message */
					__( 'Connection failed (%1$s): %2$s', 'riflow' ),
					$code,
					$message
				),
				'error'
			);
		}
		set_transient( 'settings_errors', get_settings_errors(), 30 );
		wp_safe_redirect( admin_url( 'options-general.php?page=riflow' ) );
		exit;
	}

	public function render_notices(): void {
		settings_errors( 'riflow' );

		$stored = get_transient( 'settings_errors' );
		if ( is_array( $stored ) ) {
			foreach ( $stored as $error ) {
				if ( ! is_array( $error ) || ( $error['setting'] ?? '' ) !== 'riflow' ) {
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

		$notices = Riflow_Score_Store::consume_admin_notices();
		foreach ( $notices as $notice ) {
			printf(
				'<div class="notice notice-warning is-dismissible"><p><strong>%1$s</strong> %2$s</p></div>',
				esc_html__( 'RiFlow:', 'riflow' ),
				esc_html(
					sprintf(
						/* translators: 1: error code, 2: message */
						__( 'Comment published without a score (%1$s): %2$s', 'riflow' ),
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
		$columns['riflow_score'] = __( 'RiFlow', 'riflow' );
		return $columns;
	}

	/**
	 * @param string $column     Column key.
	 * @param string $comment_id Comment ID.
	 */
	public function comments_column_content( string $column, string $comment_id ): void {
		if ( 'riflow_score' !== $column ) {
			return;
		}
		$score = Riflow_Score_Store::get_comment_score( (int) $comment_id );
		if ( null === $score['outcome'] ) {
			echo '&mdash;';
			return;
		}
		$label = $score['outcome'];
		if ( $score['enforcement'] ) {
			$label .= ' / ' . $score['enforcement'];
		}
		printf(
			'<span class="riflow-score-badge riflow-score-%1$s">%2$s</span>',
			esc_attr( sanitize_html_class( (string) $score['outcome'] ) ),
			esc_html( $label )
		);
	}
}

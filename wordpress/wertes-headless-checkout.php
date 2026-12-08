<?php
/**
 * Plugin Name: Wertes headless checkout
 * Description: Sends customers back to the Next.js shop after payment and serves the customer account to it. Sends them to https://wertes.vercel.app unless wp-config.php defines WERTES_FRONTEND_URL, e.g. define( 'WERTES_FRONTEND_URL', 'https://wertes.pl' );
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! defined( 'WERTES_FRONTEND_URL' ) ) {
	define( 'WERTES_FRONTEND_URL', 'https://wertes.vercel.app' );
}

const WERTES_ACCOUNT_COOKIE        = 'wertes_account';
const WERTES_ACCOUNT_TOKENS_META   = 'wertes_account_tokens';
const WERTES_ACCOUNT_LIFETIME_DAYS = 30;
const WERTES_PASSWORD_MIN_LENGTH   = 8;
const WERTES_SIGN_IN_ATTEMPTS      = 5;
const WERTES_SIGN_IN_LOCKOUT       = 15 * MINUTE_IN_SECONDS;
const WERTES_RESET_LINK_INTERVAL   = 5 * MINUTE_IN_SECONDS;
const WERTES_REGISTRATIONS_PER_HOUR = 20;
const WERTES_REGISTRATIONS_KEY     = 'wertes_registrations_this_hour';
const WERTES_VARIATIONS_IN_PAGE    = 500;
const WERTES_ORDERS_SHOWN          = 50;
const WERTES_ADDRESS_FIELDS        = array( 'first_name', 'last_name', 'company', 'nip', 'phone', 'address_1', 'postcode', 'city' );
const WERTES_REQUIRED_FIELDS       = array( 'first_name', 'last_name', 'phone', 'address_1', 'postcode', 'city' );

add_filter( 'woocommerce_get_checkout_order_received_url', 'wertes_frontend_order_confirmation_url', 10, 2 );
add_filter( 'woocommerce_get_endpoint_url', 'wertes_frontend_password_reset_url', 10, 2 );
add_action( 'woocommerce_store_api_checkout_order_processed', 'wertes_assign_order_to_signed_in_customer' );
add_action( 'rest_api_init', 'wertes_register_account_routes' );
add_action( 'rest_api_init', 'wertes_register_ean_route' );
add_filter( 'woocommerce_get_children', 'wertes_list_sold_out_variations_to_frontend', 10, 3 );
add_filter( 'woocommerce_ajax_variation_threshold', 'wertes_render_every_variation_in_product_page' );
add_filter( 'woocommerce_get_myaccount_page_permalink', 'wertes_frontend_account_url' );
add_filter( 'pre_option_woocommerce_feature_email_improvements_enabled', 'wertes_enable_modern_email_layout' );
add_filter( 'pre_option_woocommerce_email_header_image', 'wertes_email_logo_url' );
add_filter( 'woocommerce_email_header_image_url', 'wertes_frontend_home_url' );
add_filter( 'woocommerce_email_format_string', 'wertes_name_frontend_in_email_text' );
add_filter( 'woocommerce_email_footer_text', 'wertes_email_footer_text' );
add_filter( 'woocommerce_email_order_items_args', 'wertes_list_email_items_by_code' );
add_filter( 'woocommerce_email_styles', 'wertes_email_styles' );

function wertes_frontend_url( $path ) {
	return untrailingslashit( WERTES_FRONTEND_URL ) . $path;
}

function wertes_frontend_order_confirmation_url( $url, $order ) {
	$query = http_build_query(
		array(
			'id'    => $order->get_id(),
			'key'   => $order->get_order_key(),
			'email' => $order->get_billing_email(),
		)
	);
	return wertes_frontend_url( '/zamowienie/?' . $query );
}

function wertes_frontend_password_reset_url( $url, $endpoint ) {
	if ( 'lost-password' !== $endpoint ) {
		return $url;
	}
	return wertes_frontend_url( '/konto/nowe-haslo/' );
}

function wertes_frontend_account_url() {
	return wertes_frontend_url( '/konto/' );
}

function wertes_enable_modern_email_layout() {
	return 'yes';
}

function wertes_email_logo_url() {
	return wertes_frontend_url( '/mail-logo.png' );
}

function wertes_frontend_home_url() {
	return WERTES_FRONTEND_URL;
}

function wertes_name_frontend_in_email_text( $text ) {
	$wordpress_host = wp_parse_url( home_url(), PHP_URL_HOST );
	$frontend_host  = wp_parse_url( WERTES_FRONTEND_URL, PHP_URL_HOST );
	return str_replace( $wordpress_host, $frontend_host, $text );
}

function wertes_email_footer_text() {
	return '<a href="tel:+48780531108">780 531 108</a> · <a href="mailto:biuro@wertes.pl">biuro@wertes.pl</a> · pon.–pt. 8–16<br>'
		. 'Wertes Jarosław Kowalczyk · Wiązowa 12, 87-800 Włocławek';
}

function wertes_list_email_items_by_code( $args ) {
	$args['show_image'] = false;
	$args['show_sku']   = true;
	return $args;
}

function wertes_email_styles( $css ) {
	$tape_url = wertes_frontend_url( '/mail-tape.png' );
	return $css . '
#inner_wrapper { border-radius: 0; }
#template_header_image img { width: 132px; }
#body_content_inner, .text, .address-title, .order-item-data, .address { color: #1a1a18; font-family: Barlow, Arial, sans-serif; font-size: 15px; }
h1 { color: #1a1a18; font-family: "Barlow Condensed", "Arial Narrow", Arial, sans-serif; font-size: 44px; font-weight: 700; letter-spacing: 0; line-height: 95%; text-transform: uppercase; }
h2 { color: #1a1a18; font-family: Barlow, Arial, sans-serif; font-size: 17px; font-weight: 600; margin: 32px 0 12px; padding-bottom: 8px; border-bottom: 2px solid #1a1a18; }
h2.email-order-detail-heading span { color: #55554f; }
a, h2.email-order-detail-heading span a { color: #1a1a18; }
.email-order-item-meta { color: #55554f; }
#body_content .email-order-details .order-totals-total td { font-family: "Barlow Condensed", "Arial Narrow", Arial, sans-serif; font-size: 32px; }
#body_content .email-order-details .order-totals-total .includes_tax { display: block; white-space: nowrap; font-family: Barlow, Arial, sans-serif; font-size: 13px; font-weight: 400; color: #55554f; }
#body_content_inner p a.link { display: inline-block; padding: 14px 28px; background-color: #fece00; color: #1a1a18; font-family: "Barlow Condensed", "Arial Narrow", Arial, sans-serif; font-size: 17px; font-weight: 700; text-decoration: none; text-transform: uppercase; }
.email-additional-content p { text-align: left; }
#template_footer #credit { border-top: 0; padding: 32px; background: #ffffff url(' . esc_url( $tape_url ) . ') repeat-x 0 0; color: #55554f; font-family: Barlow, Arial, sans-serif; font-size: 13px; text-align: left; }
#template_footer #credit a { color: #1a1a18; }
';
}

function wertes_list_sold_out_variations_to_frontend( $children, $product, $visible_only ) {
	$is_frontend_listing_variations = $visible_only && $product->is_type( 'variable' ) && WC()->is_store_api_request();
	if ( ! $is_frontend_listing_variations ) {
		return $children;
	}
	return $product->get_children();
}

function wertes_render_every_variation_in_product_page() {
	return WERTES_VARIATIONS_IN_PAGE;
}

function wertes_assign_order_to_signed_in_customer( $order ) {
	$user_id = wertes_signed_in_user_id();
	if ( 0 === $user_id ) {
		return;
	}
	$order->set_customer_id( $user_id );
	$order->save();
}

function wertes_register_account_routes() {
	$routes = array(
		'/konto'                    => array( 'GET', 'wertes_show_account' ),
		'/konto/zamowienia'         => array( 'GET', 'wertes_list_orders' ),
		'/konto/adres'              => array( 'POST', 'wertes_save_address' ),
		'/konto/logowanie'          => array( 'POST', 'wertes_sign_in' ),
		'/konto/wylogowanie'        => array( 'POST', 'wertes_sign_out' ),
		'/konto/rejestracja'        => array( 'POST', 'wertes_register' ),
		'/konto/haslo/przypomnienie' => array( 'POST', 'wertes_send_password_reset' ),
		'/konto/haslo/nowe'         => array( 'POST', 'wertes_set_new_password' ),
		'/zamowienie'               => array( 'GET', 'wertes_show_placed_order' ),
	);
	foreach ( $routes as $path => list( $method, $callback ) ) {
		register_rest_route(
			'wertes/v1',
			$path,
			array(
				'methods'             => $method,
				'callback'            => $callback,
				'permission_callback' => '__return_true',
			)
		);
	}
}

function wertes_register_ean_route() {
	register_rest_route(
		'wertes/v1',
		'/ean/(?P<ean>\d{8,14})',
		array(
			'methods'             => 'GET',
			'callback'            => 'wertes_find_sku_by_ean',
			'permission_callback' => '__return_true',
		)
	);
}

function wertes_find_sku_by_ean( WP_REST_Request $request ) {
	$product_ids = get_posts(
		array(
			'post_type'      => array( 'product', 'product_variation' ),
			'post_status'    => 'publish',
			'meta_key'       => 'ean',
			'meta_value'     => $request->get_param( 'ean' ),
			'fields'         => 'ids',
			'posts_per_page' => 1,
			'no_found_rows'  => true,
		)
	);
	if ( empty( $product_ids ) ) {
		return wertes_unknown_ean_error();
	}
	$sku = wc_get_product( $product_ids[0] )->get_sku();
	if ( '' === $sku ) {
		return wertes_unknown_ean_error();
	}
	return new WP_REST_Response( array( 'sku' => $sku ) );
}

function wertes_unknown_ean_error() {
	return new WP_Error( 'wertes_unknown_ean', 'Nie ma produktu z tym kodem EAN.', array( 'status' => 404 ) );
}

function wertes_show_account() {
	$user_id = wertes_signed_in_user_id();
	if ( 0 === $user_id ) {
		return wertes_signed_out_error();
	}
	return wertes_private_response( wertes_account_of( $user_id ) );
}

function wertes_list_orders() {
	$user_id = wertes_signed_in_user_id();
	if ( 0 === $user_id ) {
		return wertes_signed_out_error();
	}
	$orders = wc_get_orders(
		array(
			'customer_id' => $user_id,
			'limit'       => WERTES_ORDERS_SHOWN,
			'orderby'     => 'date',
			'order'       => 'DESC',
		)
	);
	$summaries = array();
	foreach ( $orders as $order ) {
		$summaries[] = array(
			'id'     => $order->get_id(),
			'number' => $order->get_order_number(),
			'date'   => $order->get_date_created()->date( 'c' ),
			'status' => wc_get_order_status_name( $order->get_status() ),
			'totalGrosze' => (int) round( (float) $order->get_total() * 100 ),
			'key'    => $order->get_order_key(),
			'email'  => $order->get_billing_email(),
		);
	}
	return wertes_private_response( $summaries );
}

function wertes_show_placed_order( WP_REST_Request $request ) {
	$order          = wc_get_order( absint( $request->get_param( 'id' ) ) );
	$key            = (string) $request->get_param( 'key' );
	$email          = (string) $request->get_param( 'email' );
	$is_known_order = $order instanceof WC_Order
		&& hash_equals( $order->get_order_key(), $key )
		&& 0 === strcasecmp( $order->get_billing_email(), $email );
	if ( ! $is_known_order ) {
		return new WP_Error( 'wertes_unknown_order', 'Nie ma takiego zamówienia.', array( 'status' => 404 ) );
	}
	return wertes_private_response(
		array(
			'id'            => $order->get_id(),
			'number'        => $order->get_order_number(),
			'status'        => $order->get_status(),
			'paymentMethod' => $order->get_payment_method(),
			'totals'        => array( 'total_price' => (string) round( (float) $order->get_total() * 100 ) ),
		)
	);
}

function wertes_save_address( WP_REST_Request $request ) {
	$user_id = wertes_signed_in_user_id();
	if ( 0 === $user_id ) {
		return wertes_signed_out_error();
	}
	$address = array();
	foreach ( WERTES_ADDRESS_FIELDS as $field ) {
		$address[ $field ] = sanitize_text_field( (string) $request->get_param( $field ) );
	}
	foreach ( WERTES_REQUIRED_FIELDS as $field ) {
		if ( '' === $address[ $field ] ) {
			return new WP_Error( 'wertes_missing_field', 'Uzupełnij wszystkie wymagane pola.', array( 'status' => 400 ) );
		}
	}
	foreach ( $address as $field => $value ) {
		update_user_meta( $user_id, 'billing_' . $field, $value );
	}
	return wertes_private_response( wertes_account_of( $user_id ) );
}

function wertes_sign_in( WP_REST_Request $request ) {
	$login        = (string) $request->get_param( 'login' );
	$failures_key = wertes_sign_in_failures_key( $login );
	$failures     = (int) get_transient( $failures_key );
	if ( $failures >= WERTES_SIGN_IN_ATTEMPTS ) {
		$message = sprintf( 'Za dużo prób logowania. Spróbuj za %d minut albo ustaw nowe hasło.', WERTES_SIGN_IN_LOCKOUT / MINUTE_IN_SECONDS );
		return new WP_Error( 'wertes_too_many_sign_ins', $message, array( 'status' => 429 ) );
	}
	set_transient( $failures_key, $failures + 1, WERTES_SIGN_IN_LOCKOUT );
	$user = wp_authenticate( $login, (string) $request->get_param( 'password' ) );
	if ( is_wp_error( $user ) ) {
		return new WP_Error( 'wertes_wrong_credentials', 'Nieprawidłowy e-mail albo hasło.', array( 'status' => 401 ) );
	}
	delete_transient( $failures_key );
	wertes_start_session( $user->ID );
	return wertes_private_response( wertes_account_of( $user->ID ) );
}

function wertes_sign_in_failures_key( $login ) {
	$user = wertes_find_user_by_login( $login );
	if ( false === $user ) {
		return 'wertes_sign_in_failures_' . md5( strtolower( sanitize_user( $login ) ) );
	}
	return wertes_sign_in_failures_key_of_user( $user->ID );
}

function wertes_sign_in_failures_key_of_user( $user_id ) {
	return 'wertes_sign_in_failures_' . $user_id;
}

function wertes_find_user_by_login( $login ) {
	$normalized_login = sanitize_user( $login );
	$user             = get_user_by( 'login', $normalized_login );
	if ( false === $user ) {
		$user = get_user_by( 'email', $normalized_login );
	}
	return $user;
}

function wertes_sign_out() {
	$session = wertes_session_from_cookie();
	if ( null !== $session ) {
		$tokens = wertes_live_tokens( $session['user_id'] );
		unset( $tokens[ $session['token_hash'] ] );
		update_user_meta( $session['user_id'], WERTES_ACCOUNT_TOKENS_META, $tokens );
	}
	wertes_set_session_cookie( '', time() - HOUR_IN_SECONDS );
	return wertes_private_response( array( 'signedOut' => true ) );
}

function wertes_register( WP_REST_Request $request ) {
	$email = sanitize_email( (string) $request->get_param( 'email' ) );
	if ( ! is_email( $email ) ) {
		return new WP_Error( 'wertes_invalid_email', 'Podaj poprawny adres e-mail.', array( 'status' => 400 ) );
	}
	if ( email_exists( $email ) ) {
		return new WP_Error( 'wertes_email_taken', 'Konto z tym adresem już istnieje. Zaloguj się albo ustaw nowe hasło.', array( 'status' => 409 ) );
	}
	if ( true !== $request->get_param( 'termsAccepted' ) ) {
		return new WP_Error( 'wertes_terms_not_accepted', 'Zaakceptuj regulamin sklepu i politykę prywatności.', array( 'status' => 400 ) );
	}
	$registrations = (int) get_transient( WERTES_REGISTRATIONS_KEY );
	if ( $registrations >= WERTES_REGISTRATIONS_PER_HOUR ) {
		return new WP_Error( 'wertes_too_many_registrations', 'Zakładanie kont jest chwilowo wstrzymane. Spróbuj za godzinę albo zamów bez konta.', array( 'status' => 429 ) );
	}
	wertes_pass_terms_consent_to_theme_registration_check();
	$user_id = wc_create_new_customer( $email );
	if ( is_wp_error( $user_id ) ) {
		return new WP_Error( 'wertes_registration_failed', wp_strip_all_tags( $user_id->get_error_message() ), array( 'status' => 400 ) );
	}
	set_transient( WERTES_REGISTRATIONS_KEY, $registrations + 1, HOUR_IN_SECONDS );
	wertes_start_session( $user_id );
	return wertes_private_response( wertes_account_of( $user_id ) );
}

function wertes_pass_terms_consent_to_theme_registration_check() {
	$_POST['terms'] = 'on';
}

function wertes_send_password_reset( WP_REST_Request $request ) {
	$user = wertes_find_user_by_login( (string) $request->get_param( 'login' ) );
	if ( false !== $user ) {
		wertes_send_reset_link_unless_just_sent( $user );
	}
	return wertes_private_response( array( 'sent' => true ) );
}

function wertes_send_reset_link_unless_just_sent( WP_User $user ) {
	$just_sent_key = 'wertes_reset_link_sent_' . $user->ID;
	if ( false !== get_transient( $just_sent_key ) ) {
		return;
	}
	$key = get_password_reset_key( $user );
	if ( is_wp_error( $key ) ) {
		return;
	}
	set_transient( $just_sent_key, 1, WERTES_RESET_LINK_INTERVAL );
	WC()->mailer();
	do_action( 'woocommerce_reset_password_notification', $user->user_login, $key );
}

function wertes_set_new_password( WP_REST_Request $request ) {
	$password = (string) $request->get_param( 'password' );
	if ( strlen( $password ) < WERTES_PASSWORD_MIN_LENGTH ) {
		return new WP_Error( 'wertes_short_password', sprintf( 'Hasło musi mieć co najmniej %d znaków.', WERTES_PASSWORD_MIN_LENGTH ), array( 'status' => 400 ) );
	}
	$checked_user = check_password_reset_key( (string) $request->get_param( 'key' ), (string) $request->get_param( 'login' ) );
	if ( is_wp_error( $checked_user ) ) {
		return wertes_expired_reset_link_error();
	}
	reset_password( $checked_user, $password );
	delete_user_meta( $checked_user->ID, WERTES_ACCOUNT_TOKENS_META );
	delete_transient( wertes_sign_in_failures_key_of_user( $checked_user->ID ) );
	wertes_start_session( $checked_user->ID );
	return wertes_private_response( wertes_account_of( $checked_user->ID ) );
}

function wertes_account_of( $user_id ) {
	$user    = get_userdata( $user_id );
	$address = array();
	foreach ( WERTES_ADDRESS_FIELDS as $field ) {
		$address[ $field ] = (string) get_user_meta( $user_id, 'billing_' . $field, true );
	}
	return array(
		'email'   => $user->user_email,
		'address' => $address,
	);
}

function wertes_start_session( $user_id ) {
	$token      = bin2hex( random_bytes( 32 ) );
	$expires_at = time() + WERTES_ACCOUNT_LIFETIME_DAYS * DAY_IN_SECONDS;
	$tokens     = wertes_live_tokens( $user_id );

	$tokens[ hash( 'sha256', $token ) ] = $expires_at;
	update_user_meta( $user_id, WERTES_ACCOUNT_TOKENS_META, $tokens );
	wertes_set_session_cookie( $user_id . '.' . $token, $expires_at );
}

function wertes_signed_in_user_id() {
	$session = wertes_session_from_cookie();
	if ( null === $session ) {
		return 0;
	}
	$tokens        = wertes_live_tokens( $session['user_id'] );
	$token_is_live = isset( $tokens[ $session['token_hash'] ] );
	if ( ! $token_is_live ) {
		return 0;
	}
	return $session['user_id'];
}

function wertes_session_from_cookie() {
	if ( ! isset( $_COOKIE[ WERTES_ACCOUNT_COOKIE ] ) ) {
		return null;
	}
	$parts = explode( '.', sanitize_text_field( wp_unslash( $_COOKIE[ WERTES_ACCOUNT_COOKIE ] ) ) );
	if ( 2 !== count( $parts ) ) {
		return null;
	}
	return array(
		'user_id'    => (int) $parts[0],
		'token_hash' => hash( 'sha256', $parts[1] ),
	);
}

function wertes_live_tokens( $user_id ) {
	$tokens = get_user_meta( $user_id, WERTES_ACCOUNT_TOKENS_META, true );
	if ( ! is_array( $tokens ) ) {
		return array();
	}
	$live_tokens = array();
	foreach ( $tokens as $token_hash => $expires_at ) {
		if ( $expires_at > time() ) {
			$live_tokens[ $token_hash ] = $expires_at;
		}
	}
	return $live_tokens;
}

function wertes_set_session_cookie( $value, $expires_at ) {
	setcookie(
		WERTES_ACCOUNT_COOKIE,
		$value,
		array(
			'expires'  => $expires_at,
			'path'     => '/',
			'secure'   => is_ssl(),
			'httponly' => true,
			'samesite' => 'Lax',
		)
	);
}

function wertes_private_response( $body ) {
	$response = new WP_REST_Response( $body );
	$response->header( 'Cache-Control', 'private, no-store' );
	return $response;
}

function wertes_signed_out_error() {
	return new WP_Error( 'wertes_signed_out', 'Zaloguj się, żeby zobaczyć konto.', array( 'status' => 401 ) );
}

function wertes_expired_reset_link_error() {
	return new WP_Error( 'wertes_expired_reset_link', 'Link do zmiany hasła wygasł. Poproś o nowy.', array( 'status' => 400 ) );
}

<?php
/**
 * Workspace persistence and native Global Styles integration.
 *
 * @package pigment
 */

namespace Pigment;

use WP_Error;
use WP_Theme_JSON;
use WP_Theme_JSON_Resolver;

const DESIGN_TYPE = 'wp_global_styles';

/**
 * Encode JSON safely for post storage, preserving object and array shapes.
 *
 * @param mixed $value Value to encode.
 * @return string Encoded JSON.
 */
function encode_document( $value ): string {
	return (string) wp_json_encode( $value, JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP );
}

/**
 * Validate a user-layer document, without silently discarding unknown properties.
 *
 * @param mixed $json Candidate JSON document.
 * @return object|WP_Error Validated document or an error.
 */
function parse_document( $json ) {
	if ( ! is_string( $json ) || strlen( $json ) > 1048576 ) {
		return new WP_Error( 'pigment_document_size', __( 'Design must be JSON under 1 MB.', 'pigment' ), array( 'status' => 400 ) );
	}
	try {
		$value = json_decode( $json, false, 64, JSON_THROW_ON_ERROR );
	} catch ( \JsonException $error ) {
		return new WP_Error( 'pigment_invalid_json', __( 'Invalid design JSON.', 'pigment' ), array( 'status' => 400 ) );
	}
	if ( ! is_object( $value ) || ! isset( $value->version ) || ! is_int( $value->version ) || WP_Theme_JSON::LATEST_SCHEMA !== $value->version || ! isset( $value->settings, $value->styles ) || ! is_object( $value->settings ) || ! is_object( $value->styles ) || array_diff( array_keys( get_object_vars( $value ) ), array( 'version', 'settings', 'styles' ) ) ) {
		return new WP_Error( 'pigment_invalid_document', __( 'Use the current theme.json version with settings and styles objects only. Theme file metadata is not a Global Styles override.', 'pigment' ), array( 'status' => 400 ) );
	}
	// Guard the stylesheet embedding boundary even for raw JSON imports.
	if ( preg_match( '~</?(?:style|script)(?:[\s>/]|$)~i', wp_json_encode( $value, JSON_UNESCAPED_SLASHES ) ) ) {
		return new WP_Error( 'pigment_unsafe_document', __( 'HTML style or script tags are not permitted in design documents.', 'pigment' ), array( 'status' => 400 ) );
	}
	return $value;
}

/**
 * List native Global Styles records for the active theme, using core's taxonomy.
 *
 * @param string $status Post status.
 * @return array Native posts.
 */
function native_design_posts( string $status ): array {
	return get_posts(
		array(
			'post_type'   => DESIGN_TYPE,
			'post_status' => $status,
			'numberposts' => -1,
			'orderby'     => 'date',
			'order'       => 'DESC',
			// phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_tax_query -- Use the same theme ownership as the core resolver.
			'tax_query'   => array(
				array(
					'taxonomy' => 'wp_theme',
					'field'    => 'name',
					'terms'    => get_stylesheet(),
				),
			),
		)
	);
}

/**
 * Read a native style record without exposing its storage marker.
 *
 * @param \WP_Post|null $post Native post.
 * @param string        $status Document lifecycle status.
 * @return array Design record.
 */
function native_design_record( $post, string $status ): array {
	$raw      = $post ? json_decode( $post->post_content ) : null;
	$document = (object) array(
		'version'  => WP_Theme_JSON::LATEST_SCHEMA,
		'settings' => (object) ( $raw->settings ?? array() ),
		'styles'   => (object) ( $raw->styles ?? array() ),
	);
	if ( isset( $raw->version ) && WP_Theme_JSON::LATEST_SCHEMA !== $raw->version ) {
		$migrated           = ( new WP_Theme_JSON( json_decode( encode_document( $raw ), true ), 'custom' ) )->get_raw_data();
		$document->settings = (object) ( $migrated['settings'] ?? array() );
		$document->styles   = (object) ( $migrated['styles'] ?? array() );
	}
	// Core's REST round trip can encode empty style objects as lists.
	// Restore only known object groups, leaving presets and unknown keys intact.
	foreach ( array( 'background', 'blocks', 'border', 'color', 'dimensions', 'elements', 'filter', 'outline', 'spacing', 'typography' ) as $group ) {
		if ( array() === ( $document->styles->{$group} ?? null ) ) {
			$document->styles->{$group} = new \stdClass();
		}
	}

	$id       = (int) ( $post->ID ?? 0 );
	$revision = hash( 'sha256', encode_document( array( get_stylesheet(), $id, $status, $post->post_title ?? '', $post->post_content ?? '' ) ) );
	return array(
		'id'       => $id,
		'name'     => $post->post_title ?? __( 'Live design', 'pigment' ),
		'status'   => $status,
		'document' => encode_document( $document ),
		'revision' => $revision,
		'modified' => $post->post_modified_gmt ?? '',
	);
}

/** Get the actual persisted native user layer, not the merged theme. */
function live_design(): array {
	$id = WP_Theme_JSON_Resolver::get_user_global_styles_post_id();
	return native_design_record( $id ? get_post( $id ) : null, 'live' );
}

/**
 * Retrieve a draft restricted to the active theme; never permit implicit live writes.
 *
 * @param int $id Draft identifier.
 * @return array|WP_Error Draft or an error.
 */
function get_design( int $id ) {
	$post = get_post( $id );
	if ( $post && 'draft' === $post->post_status && DESIGN_TYPE === $post->post_type ) {
		$themes = wp_get_object_terms( $id, 'wp_theme', array( 'fields' => 'names' ) );
		if ( ! is_wp_error( $themes ) && in_array( get_stylesheet(), $themes, true ) ) {
			return native_design_record( $post, 'draft' );
		}
	}
	return new WP_Error( 'pigment_not_found', __( 'Draft not found for this theme.', 'pigment' ), array( 'status' => 404 ) );
}

/**
 * Retrieve either editing target, including the live design for canvas access.
 *
 * @param int $id Design identifier.
 * @return array|WP_Error Design or error.
 */
function get_design_record( int $id ) {
	$live = live_design();
	return $id && $id === $live['id'] ? $live : get_design( $id );
}

/**
 * Write native Global Styles through its REST controller for live changes and publication.
 *
 * @param int    $id Native post ID.
 * @param object $doc Validated style document.
 * @param string $name Design name.
 * @return true|WP_Error Success or error.
 */
function write_native_styles( int $id, $doc, string $name ) {
	$request = new \WP_REST_Request( 'POST', '/wp/v2/global-styles/' . $id );
	$request->set_header( 'Content-Type', 'application/json' );
	$request->set_body(
		encode_document(
			(object) array(
				'title'    => $name,
				'styles'   => $doc->styles,
				'settings' => $doc->settings,
			)
		)
	);
	$result = rest_do_request( $request );
	if ( $result->is_error() ) {
		return $result->as_error();
	}
	wp_clean_theme_json_cache();
	return true;
}

/**
 * Resolve an alternative user layer through the native rendering engine.
 *
 * @param object $document Validated user-layer document.
 * @return array Resolved configuration and stylesheet.
 */
function resolve_design( $document ): array {
	$base = resolve_user_layer( $document );
	return array(
		'config'               => $base->get_raw_data(),
		'css'                  => preview_stylesheet( $base ),
		'viewportMediaQueries' => wp_get_viewport_media_queries( $base->get_settings()['viewport'] ?? null ),
	);
}

/**
 * Include variation rules normally emitted when WordPress renders each block.
 * Client-side BlockPreview does not run those front-end render hooks.
 * Keep the internal theme JSON option isolated here.
 *
 * @param WP_Theme_JSON $theme Resolved candidate theme.
 * @return string Preview CSS.
 */
function preview_stylesheet( WP_Theme_JSON $theme ): string {
	return $theme->get_stylesheet(
		array( 'variables', 'styles', 'presets' ),
		null,
		array( 'include_block_style_variations' => true )
	);
}

/**
 * Resolve a candidate user layer with native WordPress inheritance.
 *
 * @param object $document Candidate user layer.
 * @return WP_Theme_JSON Resolved theme JSON.
 */
function resolve_user_layer( $document ): WP_Theme_JSON {
	$base = WP_Theme_JSON_Resolver::get_merged_data( 'theme' );
	$base->merge( new WP_Theme_JSON( native_preview_data( $document ), 'custom' ) );
	return $base;
}

/**
 * Apply the same capability-dependent CSS sanitisation as native Global Styles.
 *
 * @param object $document Validated user-layer document.
 * @return array Native user-layer data.
 */
function native_preview_data( $document ): array {
	$raw = json_decode( encode_document( $document ), true );
	return current_user_can( 'unfiltered_html' ) ? $raw : WP_Theme_JSON::remove_insecure_properties( $raw, 'custom' );
}

/**
 * Persist a native design. The explicit target prevents a stale draft edit
 * from becoming a live write after publication.
 *
 * @param array $request Design name, document, status and expected revision.
 * @return array|WP_Error Saved design or an error.
 */
function save_design( array $request ) {
	$id     = (int) ( $request['id'] ?? 0 );
	$status = $request['status'] ?? 'draft';
	if ( ! in_array( $status, array( 'draft', 'live' ), true ) ) {
		return new WP_Error( 'pigment_status', __( 'Choose a valid design status.', 'pigment' ), array( 'status' => 400 ) );
	}
	$doc = parse_document( $request['document'] ?? null );
	if ( is_wp_error( $doc ) ) {
		return $doc;
	}
	$name = sanitize_text_field( (string) ( $request['name'] ?? '' ) );
	if ( '' === $name || strlen( $name ) > 200 ) {
		return new WP_Error( 'pigment_name', __( 'Enter a design name of up to 200 bytes.', 'pigment' ), array( 'status' => 400 ) );
	}
	wp_clean_theme_json_cache();
	if ( $id || 'live' === $status ) {
		$existing = 'live' === $status ? live_design() : get_design( $id );
		if ( is_wp_error( $existing ) ) {
			return $existing;
		}
		$revision = $request['revision'] ?? null;
		if ( ! $id || $existing['id'] !== $id || $existing['revision'] !== $revision ) {
			return new WP_Error( 'pigment_conflict', __( 'The design changed. Reload before saving.', 'pigment' ), array( 'status' => 409 ) );
		}
	} else {
		// Core exposes updates, but not creation, through its Global Styles REST API.
		// Start with a native empty draft, then use the same core write path as edits.
		$empty = (object) array(
			'version'                     => WP_Theme_JSON::LATEST_SCHEMA,
			'settings'                    => new \stdClass(),
			'styles'                      => new \stdClass(),
			'isGlobalStylesUserThemeJSON' => true,
		);
		$id    = wp_insert_post(
			wp_slash(
				array(
					'post_type'    => DESIGN_TYPE,
					'post_status'  => 'draft',
					'post_title'   => $name,
					'post_content' => encode_document( $empty ),
				)
			),
			true
		);
		if ( is_wp_error( $id ) ) {
			return $id;
		}
		$terms = wp_set_object_terms( $id, get_stylesheet(), 'wp_theme' );
		if ( is_wp_error( $terms ) ) {
			wp_delete_post( $id, true );
			return $terms;
		}
	}
	$result = write_native_styles( $id, $doc, $name );
	if ( is_wp_error( $result ) ) {
		if ( empty( $request['id'] ) ) {
			wp_delete_post( $id, true );
		}
		return $result;
	}
	return 'live' === $status ? live_design() : get_design( $id );
}

/** List native drafts for the active theme. */
function list_style_drafts(): array {
	$drafts = array();
	foreach ( native_design_posts( 'draft' ) as $post ) {
		$drafts[] = native_design_record( $post, 'draft' );
	}
	return $drafts;
}

/** Shared installed-runtime theme context for the editor and agents. */
function theme_context(): array {
	$base      = WP_Theme_JSON_Resolver::get_merged_data( 'theme' );
	$selectors = array();
	foreach ( \WP_Block_Type_Registry::get_instance()->get_all_registered() as $name => $block ) {
		$selector = $block->selectors['root'] ?? $block->supports['__experimentalSelector'] ?? null;
		if ( is_string( $selector ) && '' !== $selector ) {
			$selectors[ $name ] = $selector;
		}
	}
	$media_queries = wp_get_viewport_media_queries( $base->get_settings()['viewport'] ?? null );
	$preset_flags  = array();
	foreach ( WP_Theme_JSON::PRESETS_METADATA as $preset ) {
		if ( is_array( $preset['prevent_override'] ?? null ) ) {
			$preset_flags[ implode( '/', $preset['path'] ) ] = $preset['prevent_override'];
		}
	}
	return array(
		'theme'           => get_stylesheet(),
		'themeName'       => wp_get_theme()->get( 'Name' ),
		'home'            => home_url( '/' ),
		'version'         => WP_Theme_JSON::LATEST_SCHEMA,
		'canUseCustomCSS' => current_user_can( 'unfiltered_html' ),
		'live'            => live_design(),
		'base'            => $base->get_raw_data(),
		'blocks'          => array_keys( \WP_Block_Type_Registry::get_instance()->get_all_registered() ),
		'schema'          => array(
			'styles'               => WP_Theme_JSON::VALID_STYLES,
			'settings'             => WP_Theme_JSON::VALID_SETTINGS,
			'elements'             => array_keys( WP_Theme_JSON::ELEMENTS ),
			'elementStates'        => WP_Theme_JSON::VALID_ELEMENT_PSEUDO_SELECTORS,
			'presetFlags'          => $preset_flags,
			'previewSelectors'     => array(
				'elements' => WP_Theme_JSON::ELEMENTS,
				'blocks'   => $selectors,
			),
			'blockStates'          => defined( 'WP_Theme_JSON::VALID_BLOCK_PSEUDO_SELECTORS' ) ? WP_Theme_JSON::VALID_BLOCK_PSEUDO_SELECTORS : array(),
			'breakpoints'          => array_keys( $media_queries ),
			'viewportMediaQueries' => $media_queries,
		),
	);
}


/**
 * Read a path without conflating an absent declaration with null or false.
 *
 * @param mixed $document Document or subtree to inspect.
 * @param array $path     Ordered property keys.
 * @return array Declaration presence and JSON value.
 */
function declared_value( $document, array $path ): array {
	foreach ( $path as $key ) {
		if ( is_object( $document ) && property_exists( $document, $key ) ) {
			$document = $document->{$key};
		} elseif ( is_array( $document ) && array_key_exists( $key, $document ) ) {
			$document = $document[ $key ];
		} else {
			return array(
				'present'   => false,
				'valueJson' => 'null',
			);
		}
	}
	return array(
		'present'   => true,
		'valueJson' => encode_document( $document ),
	);
}

/**
 * Read native layer declarations, not browser CSS cascade or inferred inheritance.
 *
 * @param array $path Ordered property keys under styles or settings.
 * @param int   $id   Draft identifier, or zero for published styles.
 * @return array|WP_Error Layer declarations or an error.
 */
function style_provenance( array $path, int $id = 0 ) {
	if ( count( $path ) < 2 || count( $path ) > 16 || ! in_array( $path[0], array( 'styles', 'settings' ), true ) ) {
		return new WP_Error( 'pigment_invalid_path', __( 'Use a path under settings or styles.', 'pigment' ), array( 'status' => 400 ) );
	}
	foreach ( $path as $key ) {
		if ( ! is_string( $key ) || '' === $key || strlen( $key ) > 200 ) {
			return new WP_Error( 'pigment_invalid_path', __( 'Invalid style path.', 'pigment' ), array( 'status' => 400 ) );
		}
	}
	$live   = live_design();
	$target = $id ? get_design( $id ) : $live;
	if ( is_wp_error( $target ) ) {
		return $target;
	}
	$document = parse_document( $target['document'] );
	if ( is_wp_error( $document ) ) {
		return $document;
	}
	$layers       = array(
		'default'                   => WP_Theme_JSON_Resolver::get_core_data()->get_raw_data(),
		'blocks'                    => WP_Theme_JSON_Resolver::get_block_data()->get_raw_data(),
		'theme'                     => WP_Theme_JSON_Resolver::get_theme_data()->get_raw_data(),
		$id ? 'draft' : 'published' => $document,
	);
	$declarations = array();
	foreach ( $layers as $origin => $layer ) {
		$declarations[] = array_merge( array( 'origin' => $origin ), declared_value( $layer, $path ) );
	}
	$resolved = ( $id ? resolve_user_layer( $document ) : WP_Theme_JSON_Resolver::get_merged_data() )->get_raw_data();
	return array(
		'target'    => $id ? 'draft' : 'published',
		'path'      => $path,
		'revision'  => $target['revision'],
		'layers'    => $declarations,
		'published' => declared_value( json_decode( $live['document'] ), $path ),
		'resolved'  => declared_value( $resolved, $path ),
	);
}

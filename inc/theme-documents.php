<?php
/**
 * Lossless theme source document boundary, independent of Global Styles.
 *
 * @package pigment
 */

namespace Pigment;

/**
 * Inspect a theme source document without migrating or sanitising its contents.
 *
 * This validates the envelope only. Native compatibility and safe rendering
 * require separate checks before the document can be used in a preview.
 *
 * @param string $source Original JSON source.
 * @return array|\WP_Error Source and declared document.
 */
function import_theme_document( string $source ) {
	if ( strlen( $source ) > 1048576 ) {
		return new \WP_Error( 'pigment_document_size', __( 'Theme document must be under 1 MB.', 'pigment' ), array( 'status' => 400 ) );
	}
	try {
		$document = json_decode( $source, false, 64, JSON_THROW_ON_ERROR );
	} catch ( \JsonException $error ) {
		return new \WP_Error( 'pigment_invalid_json', __( 'Invalid theme JSON.', 'pigment' ), array( 'status' => 400 ) );
	}
	if ( ! is_object( $document ) || ! isset( $document->version ) || ! is_int( $document->version ) || $document->version < 1 ) {
		return new \WP_Error( 'pigment_invalid_document', __( 'Theme JSON must be an object with a positive integer version.', 'pigment' ), array( 'status' => 400 ) );
	}
	foreach ( array( 'settings', 'styles' ) as $key ) {
		if ( property_exists( $document, $key ) && ! is_object( $document->{$key} ) ) {
			return new \WP_Error( 'pigment_invalid_document', __( 'Theme settings and styles must be objects.', 'pigment' ), array( 'status' => 400 ) );
		}
	}
	return array(
		'source'   => $source,
		'document' => $document,
		'revision' => hash( 'sha256', $source ),
	);
}

/**
 * Export unchanged source verbatim; do not export resolved styles.
 *
 * @param string $source Original or explicitly edited JSON source.
 * @return string|\WP_Error Theme file contents.
 */
function export_theme_document( string $source ) {
	$result = import_theme_document( $source );
	return is_wp_error( $result ) ? $result : $result['source'];
}

/**
 * Read the active theme's declared source, never merged parent or user styles.
 *
 * @return array|\WP_Error Source snapshot or error.
 */
function active_theme_document() {
	$path = get_stylesheet_directory() . '/theme.json';
	if ( ! is_file( $path ) || ! is_readable( $path ) ) {
		return new \WP_Error( 'pigment_theme_source_missing', __( 'The active theme has no readable theme.json file.', 'pigment' ), array( 'status' => 404 ) );
	}
	$source = file_get_contents( $path, false, null, 0, 1048577 ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Read bounded local source bytes without normalisation.
	if ( false === $source ) {
		return new \WP_Error( 'pigment_theme_source_unreadable', __( 'Could not read theme.json.', 'pigment' ), array( 'status' => 500 ) );
	}
	return theme_source_snapshot( $source );
}

/**
 * Return a transport-safe snapshot without serialising decoded numeric values.
 *
 * @param string $source Original source.
 * @return array|\WP_Error Source snapshot or error.
 */
function theme_source_snapshot( string $source ) {
	$result = import_theme_document( $source );
	if ( is_wp_error( $result ) ) {
		return $result;
	}
	return array(
		'source'   => $result['source'],
		'revision' => $result['revision'],
		'version'  => $result['document']->version,
	);
}

/**
 * Validate an explicit replacement against the supplied source revision.
 *
 * This is a stateless edit, not a persisted concurrency guarantee.
 *
 * @param string $source Original source.
 * @param string $revision Expected source hash.
 * @param string $replacement New source.
 * @return array|\WP_Error Updated snapshot or error.
 */
function replace_theme_source( string $source, string $revision, string $replacement ) {
	$current = theme_source_snapshot( $source );
	if ( is_wp_error( $current ) ) {
		return $current;
	}
	if ( $current['revision'] !== $revision ) {
		return new \WP_Error( 'pigment_conflict', __( 'Theme source revision does not match.', 'pigment' ), array( 'status' => 409 ) );
	}
	return theme_source_snapshot( $replacement );
}

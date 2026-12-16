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

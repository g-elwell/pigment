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
	return read_theme_source( get_stylesheet_directory() . '/theme.json' );
}

/**
 * Read a bounded local theme source.
 *
 * @param string $path Theme JSON file path.
 * @return array|\WP_Error Source snapshot or error.
 */
function read_theme_source( string $path ) {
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
 * Upgrade a declared file with the native schema migration, preserving JSON
 * object/list shape and metadata outside the changed declarations.
 *
 * @param object $source Declared theme document.
 * @return object|\WP_Error Current-schema source or unsupported schema error.
 */
function migrate_theme_source( object $source ) {
	if ( \WP_Theme_JSON::LATEST_SCHEMA === $source->version ) {
		return $source;
	}
	if ( $source->version > \WP_Theme_JSON::LATEST_SCHEMA || ! is_callable( array( '\WP_Theme_JSON_Schema', 'migrate' ) ) ) {
		return new \WP_Error( 'pigment_theme_schema', __( 'This theme JSON schema is not supported by the installed WordPress version.', 'pigment' ), array( 'status' => 400 ) );
	}
	$before = json_decode( encode_document( $source ), true );
	$after  = \WP_Theme_JSON_Schema::migrate( $before, 'theme' );
	if ( \WP_Theme_JSON::LATEST_SCHEMA !== ( $after['version'] ?? null ) ) {
		return new \WP_Error( 'pigment_theme_schema', __( 'WordPress could not migrate this theme JSON schema.', 'pigment' ), array( 'status' => 400 ) );
	}
	$result = apply_native_export_delta( $source, $before, $after );
	if ( isset( $result->{'$schema'} ) ) {
		$result->{'$schema'} = 'https://schemas.wp.org/trunk/theme.json';
	}
	return $result;
}

/**
 * Read the declared parent source independently of runtime filters and defaults.
 * A child export remains a child file; it must not replace the parent file.
 *
 * @return object|\WP_Error Parent source, empty when no parent file exists.
 */
function transfer_parent_source() {
	$empty = (object) array( 'version' => \WP_Theme_JSON::LATEST_SCHEMA );
	if ( ! is_child_theme() ) {
		return $empty;
	}
	$path = get_template_directory() . '/theme.json';
	if ( ! is_file( $path ) ) {
		return $empty;
	}
	$source = read_theme_source( $path );
	if ( is_wp_error( $source ) ) {
		return $source;
	}
	return migrate_theme_source( json_decode( $source['source'] ) );
}

/**
 * Resolve a declared parent/child pair at theme origin using WordPress merging.
 *
 * @param object $parent_source Declared parent.
 * @param object $child Declared child or standalone theme.
 * @return \WP_Theme_JSON Theme-origin configuration.
 */
function transfer_theme_tree( object $parent_source, object $child ): \WP_Theme_JSON {
	$tree = new \WP_Theme_JSON( json_decode( encode_document( $parent_source ), true ), 'theme' );
	$tree->merge( new \WP_Theme_JSON( json_decode( encode_document( $child ), true ), 'theme' ) );
	return $tree;
}

/**
 * Identify asset dependencies without attempting to copy files or rewrite URLs.
 *
 * @param object $document Exported declarations.
 * @return string[] Human-readable portability warnings.
 */
function theme_asset_warnings( object $document ): array {
	$relative = false;
	$external = false;
	$inspect  = static function ( $value ) use ( &$inspect, &$relative, &$external ) {
		if ( is_object( $value ) || is_array( $value ) ) {
			foreach ( $value as $entry ) {
				$inspect( $entry );
			}
		} elseif ( is_string( $value ) ) {
			$relative = $relative || false !== strpos( $value, 'file:./' );
			$external = $external || (bool) preg_match( '~(?:https?://|/wp-content/|url\(\s*[\x22\x27]?//)~i', $value );
		}
	};
	$inspect( $document->settings ?? new \stdClass() );
	$inspect( $document->styles ?? new \stdClass() );
	$warnings = array();
	if ( $relative ) {
		$warnings[] = __( 'Theme-relative assets are referenced by this JSON. Keep the original theme files, including fonts and images, alongside the export.', 'pigment' );
	}
	if ( $external ) {
		$warnings[] = __( 'This JSON references absolute asset URLs or site paths. Those assets are not bundled; review and update their locations before distributing the theme.', 'pigment' );
	}
	return $warnings;
}

/**
 * Preserve explicit preset shorthand when core normalises it to a CSS variable.
 * Native re-resolution below still checks the complete resulting document.
 *
 * @param mixed $exported Exported declaration.
 * @param mixed $user Explicit user declaration.
 * @return mixed Declaration with equivalent shorthand retained.
 */
function preserve_transfer_preset_references( $exported, $user ) {
	if ( is_object( $exported ) && is_object( $user ) ) {
		foreach ( get_object_vars( $user ) as $key => $value ) {
			if ( property_exists( $exported, $key ) ) {
				$exported->{$key} = preserve_transfer_preset_references( $exported->{$key}, $value );
			}
		}
	} elseif ( is_array( $exported ) && is_array( $user ) ) {
		foreach ( $user as $key => $value ) {
			if ( array_key_exists( $key, $exported ) ) {
				$exported[ $key ] = preserve_transfer_preset_references( $exported[ $key ], $value );
			}
		}
	} elseif ( is_string( $user ) && preg_match( '/^var:preset\\|([a-z0-9-]+)\\|([a-z0-9-]+)$/D', $user, $parts ) && 'var(--wp--preset--' . $parts[1] . '--' . $parts[2] . ')' === $exported ) {
		return $user;
	}
	return $exported;
}

/**
 * Export the selected user declarations into the active theme source.
 *
 * Use core's theme/custom merge and flattened preset representation, without
 * resolving core defaults, registered blocks, or runtime theme filters.
 *
 * @param string $json Selected user-layer JSON.
 * @return array|\WP_Error Download or error.
 */
function export_selected_theme( string $json ) {
	$user = parse_document( $json );
	if ( is_wp_error( $user ) ) {
		return $user;
	}
	$source = active_theme_document();
	if ( is_wp_error( $source ) ) {
		return $source;
	}
	$original = migrate_theme_source( json_decode( $source['source'] ) );
	if ( is_wp_error( $original ) ) {
		return $original;
	}
	$parent_source = transfer_parent_source();
	if ( is_wp_error( $parent_source ) ) {
		return $parent_source;
	}
	if ( empty( get_object_vars( $user->settings ) ) && empty( get_object_vars( $user->styles ) ) ) {
		return array(
			'source'   => $source['source'],
			'warnings' => theme_asset_warnings( $original ),
		);
	}
	$base   = transfer_theme_tree( $parent_source, $original );
	$before = $base->get_data();
	$base->merge( new \WP_Theme_JSON( native_preview_data( $user ), 'custom' ) );
	$after = $base->get_data();
	foreach ( array( 'settings', 'styles' ) as $key ) {
		$previous = $before[ $key ] ?? array();
		$next     = $after[ $key ] ?? array();
		if ( $previous !== $next ) {
			$original->{$key} = apply_native_export_delta( $original->{$key} ?? new \stdClass(), $previous, $next );
		}
	}
	foreach ( array( 'settings', 'styles' ) as $key ) {
		if ( isset( $original->{$key} ) ) {
			$original->{$key} = preserve_transfer_preset_references( $original->{$key}, $user->{$key} );
		}
	}
	// A child file must still work when WordPress merges it with the same
	// parent. Fail closed if the user layer cannot be represented at theme origin.
	$reloaded = transfer_theme_tree( $parent_source, $original )->get_data();
	foreach ( array( 'settings', 'styles' ) as $key ) {
		if ( ! theme_declarations_equal( json_decode( wp_json_encode( $after[ $key ] ?? array() ) ), json_decode( wp_json_encode( $reloaded[ $key ] ?? array() ) ) ) ) {
			return new \WP_Error( 'pigment_export_unrepresentable', __( 'The selected overrides cannot be exported as theme declarations without changing native resolution.', 'pigment' ), array( 'status' => 400 ) );
		}
	}
	return array(
		'source'   => wp_json_encode( $original, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE ) . "\n",
		'warnings' => theme_asset_warnings( $original ),
	);
}

/**
 * Transfer native merge differences onto source without replacing untouched keys.
 * Lists are atomic; native core has already decided their merged contents.
 *
 * @param mixed $source Original declaration.
 * @param array $before Native baseline.
 * @param array $after Native merged result.
 * @return object Updated declaration.
 */
function apply_native_export_delta( $source, array $before, array $after ): object {
	$result = is_object( $source ) ? clone $source : new \stdClass();
	foreach ( $before as $key => $value ) {
		if ( ! array_key_exists( $key, $after ) ) {
			unset( $result->{$key} );
		}
	}
	foreach ( $after as $key => $value ) {
		if ( array_key_exists( $key, $before ) && $before[ $key ] === $value ) {
			continue;
		}
		if ( is_array( $value ) && ! array_is_list( $value ) ) {
			$result->{$key} = apply_native_export_delta( $result->{$key} ?? new \stdClass(), is_array( $before[ $key ] ?? null ) ? $before[ $key ] : array(), $value );
		} else {
			$result->{$key} = $value;
		}
	}
	return $result;
}

/**
 * Discover native whole-theme variations as editable user-layer documents.
 *
 * @return array Available design starting points.
 */
function native_design_variations(): array {
	$variations = array_map(
		static fn( $variation ) => ( new \WP_Theme_JSON( $variation, 'theme' ) )->get_data(),
		\WP_Theme_JSON_Resolver::get_style_variations( 'theme' )
	);
	return design_variation_candidates( $variations );
}

/**
 * Convert discovered variations without creating database records.
 *
 * @param array $variations Native variation data.
 * @return array Editable candidates.
 */
function design_variation_candidates( array $variations ): array {
	$result = array();
	foreach ( $variations as $variation ) {
		if ( ! empty( $variation['blockTypes'] ) || ! empty( $variation['templateTypes'] ) ) {
			continue;
		}
		$name = $variation['title'] ?? '';
		if ( ! is_string( $name ) || '' === trim( $name ) ) {
			continue;
		}
		$document = (object) array(
			'version'  => $variation['version'] ?? \WP_Theme_JSON::LATEST_SCHEMA,
			'settings' => (object) ( $variation['settings'] ?? array() ),
			'styles'   => (object) ( $variation['styles'] ?? array() ),
		);
		$json     = encode_document( $document );
		if ( ! is_wp_error( parse_document( $json ) ) ) {
			$result[] = array(
				'name'     => $name,
				'document' => $json,
			);
		}
	}
	return $result;
}

/**
 * Export explicit user declarations as a native theme style variation.
 *
 * @param string $json Selected user-layer JSON.
 * @param string $name Variation title.
 * @return array|\WP_Error Download or error.
 */
function export_selected_variation( string $json, string $name ) {
	$user = parse_document( $json );
	if ( is_wp_error( $user ) ) {
		return $user;
	}
	$title = sanitize_text_field( $name );
	if ( '' === $title || strlen( $title ) > 200 ) {
		return new \WP_Error( 'pigment_name', __( 'Enter a variation title of up to 200 bytes.', 'pigment' ), array( 'status' => 400 ) );
	}
	$before    = json_decode( encode_document( $user ), true );
	$data      = native_preview_data( $user );
	$variation = (object) array(
		'version'  => $user->version,
		'title'    => $title,
		'settings' => apply_native_export_delta( $user->settings, $before['settings'], $data['settings'] ?? array() ),
		'styles'   => apply_native_export_delta( $user->styles, $before['styles'], $data['styles'] ?? array() ),
	);
	$slug      = sanitize_title( $title );
	return array(
		'source'   => wp_json_encode( $variation, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE ) . "\n",
		'filename' => ( '' !== $slug ? $slug : 'variation' ) . '.json',
		'warnings' => theme_asset_warnings( $variation ),
	);
}

/**
 * Import a portable whole-theme variation as an unsaved design candidate.
 *
 * @param string $source Uploaded JSON.
 * @return array|\WP_Error Candidate or validation error.
 */
function import_style_variation( string $source ) {
	$import = import_theme_document( $source );
	if ( is_wp_error( $import ) ) {
		return $import;
	}
	$variation = migrate_theme_source( $import['document'] );
	if ( is_wp_error( $variation ) ) {
		return $variation;
	}
	if ( array_diff( array_keys( get_object_vars( $variation ) ), array( '$schema', 'version', 'title', 'settings', 'styles' ) ) || ! is_string( $variation->title ?? null ) ) {
		return new \WP_Error( 'pigment_variation_format', __( 'Choose a named global style variation, not a full theme or block variation.', 'pigment' ), array( 'status' => 400 ) );
	}
	$name = sanitize_text_field( $variation->title );
	if ( '' === $name || strlen( $name ) > 200 ) {
		return new \WP_Error( 'pigment_name', __( 'Enter a variation title of up to 200 bytes.', 'pigment' ), array( 'status' => 400 ) );
	}
	$json = encode_document(
		(object) array(
			'version'  => $variation->version,
			'settings' => $variation->settings ?? new \stdClass(),
			'styles'   => $variation->styles ?? new \stdClass(),
		)
	);
	$user = parse_document( $json );
	if ( is_wp_error( $user ) ) {
		return $user;
	}
	return array(
		'name'     => $name,
		'document' => $json,
	);
}

/**
 * Compare JSON declarations independently of object member ordering.
 *
 * @param mixed $left First declaration.
 * @param mixed $right Second declaration.
 * @return bool Whether declarations match.
 */
function theme_declarations_equal( $left, $right ): bool {
	if ( is_object( $left ) && is_object( $right ) ) {
		$a = get_object_vars( $left );
		$b = get_object_vars( $right );
		if ( count( $a ) !== count( $b ) ) {
			return false;
		}
		foreach ( $a as $key => $value ) {
			if ( ! array_key_exists( $key, $b ) || ! theme_declarations_equal( $value, $b[ $key ] ) ) {
				return false;
			}
		}
		return true;
	}
	if ( is_array( $left ) && is_array( $right ) ) {
		if ( count( $left ) !== count( $right ) ) {
			return false;
		}
		foreach ( $left as $key => $value ) {
			if ( ! array_key_exists( $key, $right ) || ! theme_declarations_equal( $value, $right[ $key ] ) ) {
				return false;
			}
		}
		return true;
	}
	return $left === $right;
}

/**
 * Extract changed declarations; final native export must prove representability.
 *
 * @param object $base Active declarations.
 * @param object $target Imported declarations.
 * @return object Candidate overrides.
 */
function theme_import_delta( object $base, object $target ): object {
	$result = new \stdClass();
	foreach ( get_object_vars( $target ) as $key => $value ) {
		if ( property_exists( $base, $key ) && theme_declarations_equal( $base->{$key}, $value ) ) {
			continue;
		}
		$result->{$key} = is_object( $value ) && is_object( $base->{$key} ?? null ) ? theme_import_delta( $base->{$key}, $value ) : $value;
	}
	return $result;
}

/**
 * Import a theme file only when its declarations round trip on the active base.
 *
 * @param string $source Uploaded theme JSON.
 * @return array|\WP_Error Unsaved candidate or compatibility error.
 */
function import_selected_theme( string $source ) {
	$import = import_theme_document( $source );
	if ( is_wp_error( $import ) ) {
		return $import;
	}
	$active = active_theme_document();
	if ( is_wp_error( $active ) ) {
		return $active;
	}
	$target = migrate_theme_source( $import['document'] );
	$base   = migrate_theme_source( json_decode( $active['source'] ) );
	if ( is_wp_error( $target ) ) {
		return $target;
	}
	if ( is_wp_error( $base ) ) {
		return $base;
	}
	$user   = (object) array(
		'version'  => $target->version,
		'settings' => theme_import_delta( $base->settings ?? new \stdClass(), $target->settings ?? new \stdClass() ),
		'styles'   => theme_import_delta( $base->styles ?? new \stdClass(), $target->styles ?? new \stdClass() ),
	);
	$json   = encode_document( $user );
	$export = export_selected_theme( $json );
	if ( is_wp_error( $export ) ) {
		return $export;
	}
	$reloaded = migrate_theme_source( json_decode( $export['source'] ) );
	if ( is_wp_error( $reloaded ) ) {
		return $reloaded;
	}
	if ( ! theme_declarations_equal( $target, $reloaded ) ) {
		return new \WP_Error( 'pigment_import_baseline', __( 'This file cannot be represented as overrides of the active theme without losing declarations. Update the theme files separately before importing.', 'pigment' ), array( 'status' => 400 ) );
	}
	return array( 'document' => $json );
}

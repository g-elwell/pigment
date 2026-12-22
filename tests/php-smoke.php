<?php
// Offline unit smoke test; intentionally does not load or simulate WordPress rendering.
class WP_Error {
	public function __construct( public $code, public $message, public $data ) {}
}
class WP_Theme_JSON { const LATEST_SCHEMA = 3; }
function is_wp_error( $value ) { return $value instanceof WP_Error; }
function __( $text, $domain = '' ) { return $text; }
function wp_json_encode( $value, $flags = 0 ) { return json_encode( $value, $flags ); }
function wp_json_file_decode( $path, $options = array() ) { return json_decode( file_get_contents( $path ), $options['associative'] ?? false ); }
function wp_parse_url( $url ) { return parse_url( $url ); }
function home_url( $path ) { return 'https://example.test' . $path; }
function remove_query_arg( $name, $url ) { return $url; }
require __DIR__ . '/../inc/designs.php';
require __DIR__ . '/../inc/preview.php';
function check( $value, $message ) { if ( ! $value ) { throw new RuntimeException( $message ); } echo "PASS: $message\n"; }
$valid = '{"version":3,"settings":{},"styles":{"unknown":{"value":1}}}';
check( is_object( Pigment\parse_document( $valid ) ) && ! ( Pigment\parse_document( $valid ) instanceof WP_Error ), 'Valid user layer accepted' );
check( Pigment\parse_document( '{"version":3,"settings":[],"styles":{}}' ) instanceof WP_Error, 'Invalid object shape rejected' );
check( Pigment\parse_document( '{"version":2,"settings":{},"styles":{}}' ) instanceof WP_Error, 'Older schema rejected rather than silently modified' );
check( Pigment\parse_document( '{"version":3,"settings":{},"styles":{"css":"</style><script>"}}' ) instanceof WP_Error, 'Style-tag escape rejected' );
check( Pigment\parse_document( str_repeat( 'a', 1048577 ) ) instanceof WP_Error, 'Oversized document rejected' );
check( is_string( Pigment\preview_url( 'https://example.test/article/' ) ), 'Same-site public URL accepted' );
foreach ( array( 'https://other.test/article/', 'https://example.test/wp-admin/', 'https://example.test/wp-json/wp/v2/posts', 'https://example.test/?rest_route=/wp/v2/posts', 'https://example.test/?action=delete', 'https://example.test/%2e%2e/wp-admin/', 'https://user@example.test/article/', 'http://example.test/article/' ) as $url ) {
	check( Pigment\preview_url( $url ) instanceof WP_Error, 'Rejected ' . $url );
}
function get_current_user_id() { return 1; }
function get_stylesheet() { return 'example-theme'; }
function get_user_meta( $user, $key, $single ) { return $GLOBALS['canvas_meta'] ?? ''; }
function rest_ensure_response( $value ) { return $value; }
require __DIR__ . '/../inc/canvas.php';
check( json_encode( Pigment\read_canvas( 0 ) ) === '{}', 'Missing canvas returns a non-null JSON object' );
$GLOBALS['canvas_meta'] = 'invalid';
check( Pigment\read_canvas( 0 ) instanceof WP_Error, 'Invalid saved canvas is not silently overwritten' );
unset( $GLOBALS['canvas_meta'] );
$frame = array( 'id' => 'one', 'source' => 'composition', 'renderer' => 'editor', 'width' => 390, 'height' => 844, 'x' => 32, 'y' => 32, 'name' => 'Example', 'block' => '', 'record' => '', 'post' => '', 'url' => '', 'markup' => '<!-- wp:paragraph /-->' );
$canvas = array( 'version' => 1, 'mode' => 'canvas', 'zoom' => 50, 'active' => 'one', 'frames' => array( $frame ) );
check( Pigment\validate_canvas( $canvas ) === $canvas, 'Canvas round trip preserves composition markup and viewport' );
$small_zoom = array_replace( $canvas, array( 'zoom' => 5 ) );
check( Pigment\validate_canvas( $small_zoom ) === $small_zoom, 'Small viewport zoom accepted' );
check( Pigment\validate_canvas( array_replace( $canvas, array( 'zoom' => 0 ) ) ) instanceof WP_Error, 'Zero zoom rejected' );
$auto_canvas = array_replace( $canvas, array( 'frames' => array( array_replace( $frame, array( 'heightMode' => 'auto' ) ) ) ) );
check( Pigment\validate_canvas( $auto_canvas ) === $auto_canvas, 'Auto height preference accepted without changing viewport' );
check( Pigment\validate_canvas( array_replace( $canvas, array( 'frames' => array( array_replace( $frame, array( 'heightMode' => 'invalid' ) ) ) ) ) ) instanceof WP_Error, 'Invalid height mode rejected' );
check( Pigment\validate_canvas( array_replace( $canvas, array( 'frames' => array( $frame, $frame ) ) ) ) instanceof WP_Error, 'Duplicate frame IDs rejected' );
check( Pigment\validate_canvas( array_replace( $canvas, array( 'frames' => array( array_replace( $frame, array( 'width' => 20000 ) ) ) ) ) ) instanceof WP_Error, 'Excessive viewport dimensions rejected' );
check( Pigment\validate_canvas( array_replace( $canvas, array( 'active' => 'missing' ) ) ) instanceof WP_Error, 'Missing active frame rejected' );
check( Pigment\validate_canvas( array_replace( $canvas, array( 'frames' => array(), 'active' => '' ) ) ) === array_replace( $canvas, array( 'frames' => array(), 'active' => '' ) ), 'Empty canvas accepted' );

require __DIR__ . '/../inc/abilities.php';
function wp_register_ability( $name, $args ) { $GLOBALS['registered_pigment_abilities'][ $name ] = $args; }
Pigment\register_abilities();
check( count( $GLOBALS['registered_pigment_abilities'] ) === 14, 'All native server abilities registered' );
foreach ( $GLOBALS['registered_pigment_abilities'] as $name => $args ) {
	check( $args['required_capabilities'] === array( 'edit_theme_options' ) && $args['permission_callback'] === 'wp_is_block_theme' && $args['meta']['show_in_rest'], 'Native capability and block-theme policy: ' . $name );
}
$post = (object) array( 'post_content' => '{"version":3,"settings":{"color":{"palette":[]}},"styles":{"color":[],"typography":{"fontSize":"16px"},"unknown":[]}}' );
$record = Pigment\native_design_record( $post, 'draft' );
$restored = json_decode( $record['document'] );
check( is_object( $restored->styles->color ), 'Empty native colour group remains editable after reset' );
check( $restored->settings->color->palette === array() && $restored->styles->unknown === array() && $restored->styles->typography->fontSize === '16px', 'Native read preserves preset lists, unknown fields and sibling overrides' );
$reapplied = Pigment\apply_style_changes( $restored, array(
	array( 'operation' => 'set', 'path' => array( 'styles', 'color', 'text' ), 'valueJson' => '"#123456"' ),
) );
check( $reapplied->styles->color->text === '#123456', 'Can set the same colour again after reset' );

$document = Pigment\parse_document( '{"version":3,"settings":{"custom":{"unrelated":true}},"styles":{"typography":{"fontSize":"16px"},"color":{"text":"#000"}}}' );
$changed = Pigment\apply_style_changes( $document, array(
	array( 'operation' => 'set', 'path' => array( 'styles', 'typography', 'fontSize' ), 'valueJson' => '"18px"' ),
	array( 'operation' => 'reset', 'path' => array( 'styles', 'color', 'text' ) ),
) );
check( $changed->styles->typography->fontSize === '18px', 'Targeted change applied' );
check( ! isset( $changed->styles->color->text ) && $changed->settings->custom->unrelated === true, 'Reset preserves unrelated values' );
check( $document->styles->typography->fontSize === '16px', 'Patch does not mutate original document' );
check( Pigment\apply_style_changes( $document, array( array( 'operation' => 'set', 'path' => array( 'version', 'bad' ), 'valueJson' => '1' ) ) ) instanceof WP_Error, 'Invalid patch root rejected' );
check( Pigment\apply_style_changes( $document, array( array( 'operation' => 'set', 'path' => array( 'styles', 'color', 'text' ), 'valueJson' => 'not-json' ) ) ) instanceof WP_Error, 'Invalid patch JSON rejected' );

require __DIR__ . '/../inc/site-preview.php';
$cookie = Pigment\sign_site_preview( 42, 1600, 'session-a', 'secret' );
check( Pigment\verify_site_preview( $cookie, 'session-a', 'secret', 1000 ) === 42, 'Preview signature accepted' );
check( Pigment\verify_site_preview( $cookie, 'session-b', 'secret', 1000 ) === 0, '[PREVIEW-001] Other browser login session rejected' );
foreach ( array( ' ' . $cookie, $cookie . "\n", '<b>' . $cookie . '</b>', $cookie . '.', strtoupper( $cookie ) ) as $malformed_cookie ) {
	check( Pigment\verify_site_preview( $malformed_cookie, 'session-a', 'secret', 1000 ) === 0, 'Malformed signed preview rejected without normalisation' );
}
check( Pigment\verify_site_preview( $cookie, 'session-a', 'secret', 1600 ) === 0, '[PREVIEW-001] Expired preview rejected' );
check( Pigment\verify_site_preview( str_replace( '42.', '43.', $cookie ), 'session-a', 'secret', 1000 ) === 0, '[PREVIEW-001] Tampered draft ID rejected' );
check( Pigment\verify_site_preview( Pigment\sign_site_preview( 42, 99999, 'session-a', 'secret' ), 'session-a', 'secret', 1000 ) === 0, 'Overlong preview lifetime rejected' );
$source = json_decode( '{"styles":{"color":{"text":null,"background":false}}}' );
check( Pigment\declared_value( $source, array( 'styles', 'color', 'text' ) ) === array( 'present' => true, 'valueJson' => 'null' ), '[DISCOVERY-001] Declared null is not missing' );
check( Pigment\declared_value( $source, array( 'styles', 'color', 'background' ) ) === array( 'present' => true, 'valueJson' => 'false' ), '[DISCOVERY-001] Declared false preserved' );
check( Pigment\declared_value( $source, array( 'styles', 'color', 'missing' ) ) === array( 'present' => false, 'valueJson' => 'null' ), '[DISCOVERY-001] Missing declaration distinguished' );

$initial = Pigment\initial_canvas();
check( $initial['active'] === 'style-guide-editor' && $initial['mode'] === 'canvas' && $initial['zoom'] === 35 && count( $initial['frames'] ) === 10, 'Server initial canvas opens on the editor style guide' );
$expected_frames = array(
	array_replace( Pigment\canvas_frame( 'style-guide-editor' ), array( 'name' => 'Style guide – Editor', 'source' => 'style-book', 'renderer' => 'editor', 'width' => 960, 'height' => 1500, 'x' => 32, 'y' => 32, 'heightMode' => 'fixed' ) ),
	array_replace( Pigment\canvas_frame( 'typography' ), array( 'name' => 'Typography', 'source' => 'block', 'block' => 'core/heading', 'width' => 640, 'height' => 600, 'x' => 1056, 'y' => 32 ) ),
	array_replace( Pigment\canvas_frame( 'button-default' ), array( 'name' => 'Button – Default', 'source' => 'block', 'block' => 'core/button', 'width' => 420, 'height' => 200, 'x' => 1056, 'y' => 696, 'previewState' => array( 'state' => '', 'target' => array( 'elements', 'button' ) ) ) ),
	array_replace( Pigment\canvas_frame( 'button-hover' ), array( 'name' => 'Button – Hover', 'source' => 'block', 'block' => 'core/button', 'width' => 420, 'height' => 200, 'x' => 1540, 'y' => 696, 'previewState' => array( 'state' => ':hover', 'target' => array( 'elements', 'button' ) ) ) ),
	array_replace( Pigment\canvas_frame( 'image' ), array( 'name' => 'Image', 'source' => 'block', 'block' => 'core/image', 'width' => 560, 'height' => 420, 'x' => 1056, 'y' => 960 ) ),
	array_replace( Pigment\canvas_frame( 'quote' ), array( 'name' => 'Quote', 'source' => 'block', 'block' => 'core/quote', 'width' => 480, 'height' => 420, 'x' => 1680, 'y' => 960 ) ),
	array_replace( Pigment\canvas_frame( 'style-guide-frontend' ), array( 'name' => 'Style guide – Front end', 'source' => 'style-book', 'renderer' => 'frontend', 'width' => 960, 'height' => 1500, 'x' => 32, 'y' => 1600, 'heightMode' => 'fixed' ) ),
	array_replace( Pigment\canvas_frame( 'homepage' ), array( 'name' => 'Homepage – Desktop', 'source' => 'url', 'renderer' => 'frontend', 'width' => 1280, 'height' => 900, 'x' => 1056, 'y' => 1600, 'heightMode' => 'fixed' ) ),
	array_replace( Pigment\canvas_frame( 'homepage-tablet' ), array( 'name' => 'Homepage – Tablet', 'source' => 'url', 'renderer' => 'frontend', 'width' => 768, 'height' => 1024, 'x' => 1056, 'y' => 2564, 'heightMode' => 'fixed' ) ),
	array_replace( Pigment\canvas_frame( 'homepage-mobile' ), array( 'name' => 'Homepage – Mobile', 'source' => 'url', 'renderer' => 'frontend', 'width' => 390, 'height' => 844, 'x' => 1888, 'y' => 2564, 'heightMode' => 'fixed' ) ),
);
check( $initial['frames'] === $expected_frames, '[CANVAS-005] Server default matches browser responsive viewports, guides and starter specimens' );
check( Pigment\validate_canvas( $initial ) === $initial, 'Server default canvas is valid' );
$changes = array(
	array( 'operation' => 'add-frame', 'frameId' => 'desktop', 'frame' => array( 'source' => 'composition', 'name' => 'Card', 'width' => 1200, 'markup' => '<!-- wp:paragraph /-->' ) ),
	array( 'operation' => 'add-frame', 'frameId' => 'mobile', 'frame' => array( 'source' => 'composition', 'name' => 'Card mobile', 'width' => 390, 'markup' => '<!-- wp:paragraph /-->' ) ),
	array( 'operation' => 'set-view', 'view' => array( 'active' => 'mobile', 'mode' => 'canvas' ) ),
);
$board = Pigment\apply_canvas_changes( $initial, $changes );
check( count( $board['frames'] ) === 12 && $board['frames'][11]['width'] === 390 && $board['active'] === 'mobile', 'Agent creates responsive composition frames' );
check( $board['frames'][10]['markup'] === $board['frames'][11]['markup'] && count( $initial['frames'] ) === 10, 'Composition markup preserved; original canvas unchanged' );
$moved = Pigment\apply_canvas_changes( $board, array( array( 'operation' => 'update-frame', 'frameId' => 'mobile', 'frame' => array( 'x' => 1300 ) ) ) );
check( $moved['frames'][10] === $board['frames'][10] && $moved['frames'][11]['markup'] === $board['frames'][11]['markup'] && $moved['frames'][11]['x'] === 1300, 'Frame patch preserves unrelated content' );
$removed = Pigment\apply_canvas_changes( $moved, array( array( 'operation' => 'remove-frame', 'frameId' => 'mobile' ) ) );
check( count( $removed['frames'] ) === 11 && $removed['active'] === $initial['active'], 'Removing active frame chooses a valid fallback' );
check( Pigment\apply_canvas_changes( $board, $changes ) instanceof WP_Error, 'Duplicate frame rejected' );
check( Pigment\apply_canvas_changes( $board, array( array( 'operation' => 'update-frame', 'frameId' => 'mobile', 'frame' => array( 'id' => 'different' ) ) ) ) instanceof WP_Error, 'Frame identity is immutable' );
check( Pigment\apply_canvas_changes( $board, array( array( 'operation' => 'update-frame', 'frameId' => 'missing', 'frame' => array( 'width' => 400 ) ) ) ) instanceof WP_Error, 'Unknown frame rejected' );
check( Pigment\apply_canvas_changes( $board, array( array( 'operation' => 'update-frame', 'frameId' => 'mobile', 'frame' => array( 'width' => 10000 ) ) ) ) instanceof WP_Error, 'Invalid viewport rejected' );
check( Pigment\valid_preview_state( array( 'state' => ':any-link', 'target' => array( 'elements', 'button' ) ) ), 'Native any-link state accepted' );
check( Pigment\valid_preview_state( array( 'state' => ':focus', 'target' => array( 'elements', 'textInput' ) ) ), 'Native camel-case element accepted' );
$preview_state = array( 'state' => ':hover', 'target' => array( 'blocks', 'core/button', 'elements', 'button' ) );
$pinned = Pigment\apply_canvas_changes( $board, array( array( 'operation' => 'update-frame', 'frameId' => 'mobile', 'frame' => array( 'previewState' => $preview_state ) ) ) );
check( $pinned['frames'][11]['previewState'] === $preview_state && $pinned['frames'][11]['markup'] === $board['frames'][11]['markup'] && $pinned['frames'][10] === $board['frames'][10], '[CANVAS-004] Preview state is isolated frame metadata and preserves markup' );
foreach ( array( null, array( 'state' => ':hover', 'target' => array() ), array( 'state' => ':hover', 'target' => array( 'elements', 'a,body' ) ), array( 'state' => ':unknown', 'target' => array( 'elements', 'button' ) ), array( 'state' => ':hover', 'target' => array( 'blocks', 'core/button', 'unexpected' ) ) ) as $invalid_state ) {
	check( Pigment\apply_canvas_changes( $board, array( array( 'operation' => 'update-frame', 'frameId' => 'mobile', 'frame' => array( 'previewState' => $invalid_state ) ) ) ) instanceof WP_Error, 'Invalid preview state rejected' );
}
function wp_slash( $value ) { return addslashes( $value ); }
function add_user_meta( $user, $key, $value, $unique ) {
	if ( isset( $GLOBALS['canvas_meta'] ) ) { return false; }
	$GLOBALS['canvas_meta'] = stripslashes( $value );
	return true;
}
function update_user_meta( $user, $key, $value, $previous ) {
	if ( $GLOBALS['canvas_meta'] !== $previous ) { return false; }
	$GLOBALS['canvas_meta'] = stripslashes( $value );
	return true;
}
unset( $GLOBALS['canvas_meta'] );
$first = Pigment\get_canvas_snapshot( 0 );
check( $first['canvas'] === $initial && ! isset( $GLOBALS['canvas_meta'] ), 'Reading default canvas does not persist it' );
$saved = Pigment\save_canvas( 0, $board, $first['revision'] );
check( $saved['canvas'] === $board && $saved['revision'] !== $first['revision'], 'Canvas save returns new revision' );
check( Pigment\save_canvas( 0, $initial, $first['revision'] ) instanceof WP_Error, 'Stale browser or agent cannot overwrite newer canvas' );
check( Pigment\save_canvas( 0, $initial ) instanceof WP_Error, 'Unversioned write rejected' );
check( Pigment\save_canvas( 0, $moved, $saved['revision'] )['canvas'] === $moved, 'Current revision can update canvas' );

check( $first['stored'] === false && $saved['stored'] === true, 'Snapshot distinguishes unsaved default from a persisted canvas' );
check( Pigment\validate_canvas( array_replace( $canvas, array( 'frames' => array( 'named' => $frame ) ) ) ) instanceof WP_Error, 'Non-list frames rejected' );
$GLOBALS['canvas_meta'] = array( 'corrupt' => true );
check( Pigment\get_canvas_snapshot( 0 ) instanceof WP_Error, 'Corrupted non-string metadata rejected without overwrite' );

require __DIR__ . '/../inc/theme-documents.php';
$theme_source = <<<'JSON'
{
  "$schema": "https://schemas.wp.org/wp/6.6/theme.json",
  "version": 2,
  "settings": {"appearanceTools":false,"custom":{"empty":{},"list":[],"zero":0,"nullable":null}},
  "styles": {"color":{"text":"var:preset|color|brand"}},
  "customTemplates": [{"name":"landing","title":"Landing","postTypes":["page"]}],
  "futureProperty": {"keep":true}
}
JSON;
$theme_import = Pigment\import_theme_document( $theme_source );
check( ! is_wp_error( $theme_import ) && 2 === $theme_import['document']->version, 'Theme source accepts older schema without migration' );
check( $theme_source === Pigment\export_theme_document( $theme_source ), 'Theme source exports byte-for-byte including metadata and unknown properties' );
check( is_object( $theme_import['document']->settings->custom->empty ) && array() === $theme_import['document']->settings->custom->list, 'Theme source preserves object and array shape' );
check( '{"version":3}' === Pigment\export_theme_document( '{"version":3}' ), 'Sparse theme document is not expanded' );
check( '{"version":99,"future":true}' === Pigment\export_theme_document( '{"version":99,"future":true}' ), 'Future version remains portable without claiming runtime support' );
foreach ( array( 'null', '[]', '{}', '{"version":"3"}', '{"version":0}', '{"version":3,"styles":[]}', '{"version":3,' ) as $invalid_theme ) {
	check( is_wp_error( Pigment\import_theme_document( $invalid_theme ) ), 'Malformed theme envelope rejected: ' . $invalid_theme );
}
check( is_wp_error( Pigment\import_theme_document( str_repeat( 'a', 1048577 ) ) ), 'Oversized theme source rejected' );

$theme_snapshot = Pigment\theme_source_snapshot( $theme_source );
check( $theme_snapshot['source'] === $theme_source && $theme_snapshot['revision'] === hash( 'sha256', $theme_source ), 'Transport preserves original source bytes' );

$original_styles = json_decode( '{"color":{"text":"#111","unknown":true},"custom":{"empty":{},"list":[]}}' );
$native_before = array( 'color' => array( 'text' => '#111' ) );
$native_after = array( 'color' => array( 'text' => '#222' ) );
$exported_styles = Pigment\apply_native_export_delta( $original_styles, $native_before, $native_after );
check( '#222' === $exported_styles->color->text && true === $exported_styles->color->unknown && is_object( $exported_styles->custom->empty ) && array() === $exported_styles->custom->list, 'Export delta preserves untouched source declarations and shape' );
check( '#111' === $original_styles->color->text, 'Export delta does not mutate original document' );
$palette = json_decode( '{"palette":[{"slug":"a"},{"slug":"b"}]}' );
$updated_palette = Pigment\apply_native_export_delta( $palette, array( 'palette' => array( array( 'slug' => 'a' ), array( 'slug' => 'b' ) ) ), array( 'palette' => array( array( 'slug' => 'c' ) ) ) );
check( 1 === count( $updated_palette->palette ) && 'c' === $updated_palette->palette[0]['slug'], 'Native merged lists replace rather than merge by index' );

$candidates = Pigment\design_variation_candidates(
	array(
		array( 'version' => 3, 'title' => 'Dark', 'styles' => array( 'color' => array( 'text' => '#fff' ) ) ),
		array( 'version' => 3, 'title' => 'Section', 'blockTypes' => array( 'core/group' ) ),
		array( 'version' => 3, 'title' => 'Template', 'templateTypes' => array( 'page' ) ),
		array( 'version' => 99, 'title' => 'Future' ),
		array( 'version' => 3, 'title' => 'Unsafe', 'styles' => array( 'css' => '</style>' ) ),
	)
);
check( 1 === count( $candidates ) && 'Dark' === $candidates[0]['name'], 'Only compatible global variation candidates are offered' );
$candidate = json_decode( $candidates[0]['document'] );
check( is_object( $candidate->settings ) && '#fff' === $candidate->styles->color->text && ! isset( $candidate->title ), 'Variation converts to native user document without metadata' );

function sanitize_text_field( $value ) { return trim( strip_tags( $value ) ); }
function sanitize_title( $value ) { return strtolower( str_replace( ' ', '-', $value ) ); }
function current_user_can( $capability ) { return true; }
$variation = Pigment\export_selected_variation( '{"version":3,"settings":{"custom":{"empty":{},"list":[],"zero":0}},"styles":{"color":{"text":"var:preset|color|brand"}}}', 'Soft Light' );
$variation_doc = json_decode( $variation['source'] );
check( 'soft-light.json' === $variation['filename'] && 'Soft Light' === $variation_doc->title && 3 === $variation_doc->version, 'Variation uses native title, version and filename' );
check( is_object( $variation_doc->settings->custom->empty ) && array() === $variation_doc->settings->custom->list && 0 === $variation_doc->settings->custom->zero, 'Variation preserves explicit object shape and zero' );
check( 'var:preset|color|brand' === $variation_doc->styles->color->text && ! isset( $variation_doc->customTemplates ), 'Variation preserves preset references without theme metadata' );
check( is_wp_error( Pigment\export_selected_variation( '{}', 'Soft Light' ) ), 'Invalid variation design rejected' );
check( is_wp_error( Pigment\export_selected_variation( '{"version":3,"settings":{},"styles":{}}', ' ' ) ), 'Blank variation title rejected' );

$imported_variation = Pigment\import_style_variation( $variation['source'] );
check( 'Soft Light' === $imported_variation['name'], 'Exported variation imports with its original title' );
check( is_object( json_decode( $imported_variation['document'] )->settings->custom->empty ), 'Variation round trip preserves nested empty object' );
foreach ( array( '{"version":3,"title":"Full","customTemplates":[]}', '{"version":3,"title":"Block","blockTypes":["core/group"]}', '{"version":99,"title":"Future"}', '{"version":3,"title":"Unsafe","styles":{"css":"</style>"}}', '{"version":3,"title":" "}', '{"version":3,"title":"Bad","settings":[]}' ) as $invalid_variation ) {
	check( is_wp_error( Pigment\import_style_variation( $invalid_variation ) ), 'Invalid variation import rejected' );
}

foreach ( array( 'list-style-variations', 'import-style-variation', 'export-style-variation', 'export-theme', 'import-theme' ) as $transfer_name ) {
	$transfer_ability = $GLOBALS['registered_pigment_abilities'][ 'pigment/' . $transfer_name ];
	check( true === $transfer_ability['meta']['annotations']['readonly'] && is_callable( $transfer_ability['execute_callback'] ), 'Transfer ability is read-only and callable: ' . $transfer_name );
}
$import_callback = $GLOBALS['registered_pigment_abilities']['pigment/import-style-variation']['execute_callback'];
check( $import_callback( array( 'source' => $variation['source'] ) ) === $imported_variation, 'Import ability reuses variation service' );

$import_base = json_decode( '{"color":{"text":"#111","background":"#fff"},"spacing":{"padding":["a","b"]},"custom":{"enabled":true}}' );
$import_target = json_decode( '{"color":{"background":"#fff","text":"#222"},"spacing":{"padding":["c"]},"custom":{"enabled":false}}' );
$import_delta = Pigment\theme_import_delta( $import_base, $import_target );
check( Pigment\theme_declarations_equal( $import_delta, json_decode( '{"color":{"text":"#222"},"spacing":{"padding":["c"]},"custom":{"enabled":false}}' ) ), 'Theme import delta retains explicit changed declarations and atomic lists' );
check( Pigment\theme_declarations_equal( json_decode( '{"a":1,"b":{}}' ), json_decode( '{"b":{},"a":1}' ) ), 'Theme declaration comparison ignores object member order' );
check( ! Pigment\theme_declarations_equal( json_decode( '{"a":[]}' ), json_decode( '{"a":{}}' ) ), 'Theme declaration comparison preserves object and list distinctions' );
check( ! Pigment\theme_declarations_equal( json_decode( '{"a":false}' ), json_decode( '{"a":0}' ) ), 'Theme declaration comparison preserves scalar types' );

$theme_import_callback = $GLOBALS['registered_pigment_abilities']['pigment/import-theme']['execute_callback'];
check( is_wp_error( $theme_import_callback( array( 'source' => '{}' ) ) ), 'Theme import ability validates through shared service' );
$create_schema = $GLOBALS['registered_pigment_abilities']['pigment/create-style-draft']['input_schema'];
check( isset( $create_schema['properties']['document'] ) && array( 'name' ) === $create_schema['required'], 'Explicit draft document is optional for backwards compatibility' );

check( is_wp_error( Pigment\migrate_theme_source( (object) array( 'version' => 99 ) ) ), 'Future theme schema is never silently downgraded' );
check( is_wp_error( Pigment\migrate_theme_source( (object) array( 'version' => 2 ) ) ), 'Legacy migration fails closed when the native migration API is unavailable' );
check( array() === Pigment\theme_asset_warnings( json_decode( '{"$schema":"https://schemas.wp.org/trunk/theme.json","styles":{"color":{"text":"#123456"}}}' ) ), 'Schema URI is not an asset dependency' );
$asset_doc = json_decode( '{"settings":{"typography":{"fontFamilies":[{"fontFace":[{"src":["file:./fonts/a.woff2","https://example.test/wp-content/uploads/b.woff2"]}]}]}},"styles":{"css":"background-image:url(/wp-content/uploads/image.png)"}}' );
check( 2 === count( Pigment\theme_asset_warnings( $asset_doc ) ), 'Asset warnings are deduplicated by portability concern' );
check( is_array( $variation['warnings'] ) && array() === $variation['warnings'], 'Variation export exposes warnings alongside untouched source' );

$preset_export = json_decode( '{"color":{"text":"var(--wp--preset--color--brand)","background":"#123456"}}' );
$preset_user = json_decode( '{"color":{"text":"var:preset|color|brand","background":"var:preset|color|other"}}' );
$preset_export = Pigment\preserve_transfer_preset_references( $preset_export, $preset_user );
check( 'var:preset|color|brand' === $preset_export->color->text && '#123456' === $preset_export->color->background, 'Only equivalent native preset references retain original shorthand' );

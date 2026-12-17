import { test, expect } from '@playwright/test';
import { openWorkspace } from '../workspace.mjs';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

test( 'Exported theme renders on clean WordPress without Pigment or user overrides', async ( { page } ) => {
	test.setTimeout( 480000 );
	const admin = await openWorkspace( page );
	const result = await admin.evaluate( async () => {
		const api = window.wp.apiFetch;
		const { version } = await api( { path: '/pigment/v1/bootstrap' } );
		const document = {
			version,
			settings: {
				color: { palette: [ { slug: 'transfer-accent', name: 'Transfer accent', color: '#123456' } ] },
				viewport: { mobile: '600px', tablet: '900px' },
			},
			styles: {
				color: { text: 'var:preset|color|transfer-accent' },
				typography: { fontSize: '19px' },
				blocks: { 'core/paragraph': {
					spacing: { margin: { top: '17px' } },
					color: { text: '#112233' },
					'@mobile': { color: { text: '#445566' } },
					'@tablet': { color: { text: '#778899' } },
				} },
			},
		};
		const data = { document: JSON.stringify( document ) };
		const resolved = await api( { path: '/pigment/v1/resolve', method: 'POST', data } );
		const exported = await api( {
			path: '/pigment/v1/theme-export',
			method: 'POST',
			data,
		} );
		const sample = async ( width ) => {
			const frame = window.document.createElement( 'iframe' );
			frame.style.cssText = 'position:fixed;left:-10000px;border:0;width:' + width + 'px;height:200px';
			try {
				const loaded = new Promise( done => frame.addEventListener( 'load', done, { once: true } ) );
				frame.srcdoc = '<!doctype html><html><head></head><body><div><p class="wp-block-paragraph">Export probe</p></div></body></html>';
				window.document.body.appendChild( frame );
				await loaded;
				const style = frame.contentDocument.createElement( 'style' );
				style.textContent = resolved.css;
				frame.contentDocument.head.appendChild( style );
				const body = frame.contentWindow.getComputedStyle( frame.contentDocument.body );
				const paragraph = frame.contentWindow.getComputedStyle( frame.contentDocument.querySelector( 'p' ) );
				return { body: body.color, size: body.fontSize, colour: paragraph.color, margin: paragraph.marginTop };
			} finally {
				frame.remove();
			}
		};
		const previews = [];
		for ( const width of [ 600, 601, 900, 901 ] ) {
			previews.push( await sample( width ) );
		}
		return { exported, previews };

	} );
	const { exported, previews } = result;
	const source = JSON.parse( exported.source );
	expect( previews.map( probe => probe.colour ) ).toEqual( [ 'rgb(68, 85, 102)', 'rgb(119, 136, 153)', 'rgb(119, 136, 153)', 'rgb(17, 34, 51)' ] );
	expect( source.settings.color.palette ).toContainEqual( { slug: 'transfer-accent', name: 'Transfer accent', color: '#123456' } );
	expect( source.styles.color.text ).toBe( 'var:preset|color|transfer-accent' );
	expect( source.styles.blocks[ 'core/paragraph' ].spacing.margin.top ).toBe( '17px' );
	// Compare identical non-layout wrappers so core first-child flow margin
	// resets do not override the paragraph's own declaration in only one probe.
	expect( previews.map( probe => probe.margin ) ).toEqual( [ '17px', '17px', '17px', '17px' ] );

	// A separate browser context is a separate disposable Playground installation.
	// Use the exported bytes, not a reconstruction of the expected theme document.
	const cleanContext = await page.context().browser().newContext( { viewport: { width: 1440, height: 1000 } } );
	try {
		const clean = await cleanContext.newPage();
		const blueprintUrl = 'https://pigment-standalone.invalid/blueprint.json';
		const blueprint = {
			preferredVersions: { php: '8.3', wp: '7.2' },
			landingPage: '/',
			steps: [
				{ step: 'installTheme', themeData: { resource: 'wordpress.org/themes', slug: 'twentytwentyfive' }, options: { activate: true } },
				{ step: 'writeFile', path: '/wordpress/wp-content/themes/twentytwentyfive/theme.json', data: exported.source },
				{ step: 'runPHP', code: `<?php
require '/wordpress/wp-load.php';
if ( ! empty( get_option( 'active_plugins' ) ) ) { throw new RuntimeException( 'Expected no active plugins' ); }
if ( 'twentytwentyfive' !== get_stylesheet() ) { throw new RuntimeException( 'Incorrect active theme' ); }
$user = WP_Theme_JSON_Resolver::get_user_data()->get_raw_data();
if ( ! empty( $user['styles'] ) || ! empty( $user['settings'] ) ) { throw new RuntimeException( 'Expected no user style overrides' ); }
$id = wp_insert_post( array( 'post_title' => 'Export verification', 'post_type' => 'page', 'post_status' => 'publish', 'post_content' => '<!-- wp:html --><div><p id="transfer-probe" class="wp-block-paragraph">Export probe</p></div><!-- /wp:html -->' ), true );
if ( is_wp_error( $id ) ) { throw new RuntimeException( $id->get_error_message() ); }
update_option( 'show_on_front', 'page' );
update_option( 'page_on_front', $id );
` },
			],
		};
		await cleanContext.route( blueprintUrl, route => route.fulfill( { json: blueprint, headers: { 'access-control-allow-origin': '*' } } ) );
		await clean.goto( 'https://playground.wordpress.net/?blueprint-url=' + encodeURIComponent( blueprintUrl ), { waitUntil: 'domcontentloaded' } );
		let front;
		await expect.poll( async () => {
			for ( const frame of clean.frames() ) {
				if ( await frame.locator( '#transfer-probe' ).count().catch( () => 0 ) ) {
					front = frame;
					return true;
				}
			}
			return false;
		}, { timeout: 180000 } ).toBe( true );
		await expect( front.locator( 'body' ) ).toHaveCSS( 'color', 'rgb(18, 52, 86)' );
		await expect( front.locator( 'body' ) ).toHaveCSS( 'font-size', '19px' );
		await expect( front.locator( '#transfer-probe' ) ).toHaveCSS( 'margin-top', '17px' );
		const installed = await front.evaluate( async () => {
			const probes = [];
			for ( const width of [ 600, 601, 900, 901 ] ) {
				const frame = document.createElement( 'iframe' );
				frame.style.cssText = 'position:fixed;left:-10000px;border:0;width:' + width + 'px;height:200px';
				try {
					const loaded = new Promise( done => frame.addEventListener( 'load', done, { once: true } ) );
					frame.src = location.href;
					document.body.appendChild( frame );
					await loaded;
					const body = frame.contentWindow.getComputedStyle( frame.contentDocument.body );
					const paragraph = frame.contentWindow.getComputedStyle( frame.contentDocument.querySelector( '#transfer-probe' ) );
					probes.push( { body: body.color, size: body.fontSize, colour: paragraph.color, margin: paragraph.marginTop } );
				} finally {
					frame.remove();
				}
			}
			return probes;
		} );
		expect( installed ).toEqual( previews );
	} finally {
		await cleanContext.close();
	}
} );

/**
 * Build a test-only bundle from the same immutable plugin artifact. Python is
 * already used by the repository's canonical bundle builder. No fixture is
 * installed into the published demo or exposed through a production endpoint.
 */
async function compatibilityBundle() {
	const candidate = process.env.PLAYGROUND_CANDIDATE_BUNDLE;
	const ref = process.env.PLAYGROUND_BUILD_REF;
	if ( ! candidate && ! /^[a-f0-9]{40}$/.test( ref || '' ) ) {
		throw new Error( 'Set PLAYGROUND_BUILD_REF or PLAYGROUND_CANDIDATE_BUNDLE.' );
	}
	const source = candidate ? readFileSync( candidate ) : await ( async () => {
		const response = await fetch( `https://raw.githubusercontent.com/g-elwell/pigment/${ ref }/playground.zip` );
		if ( ! response.ok ) {
			throw new Error( 'Could not fetch immutable Playground bundle: ' + response.status );
		}
		return Buffer.from( await response.arrayBuffer() );
	} )();
	const blueprint = {
		preferredVersions: { php: '8.3', wp: '7.2' },
		landingPage: '/',
		login: true,
		steps: [
			{ step: 'installTheme', themeData: { resource: 'wordpress.org/themes', slug: 'twentytwentyfive' }, options: { activate: true } },
			{ step: 'mkdir', path: '/wordpress/wp-content/themes/transfer-child' },
			{ step: 'writeFile', path: '/wordpress/wp-content/themes/transfer-child/style.css', data: '/*\nTheme Name: Transfer Child\nTemplate: twentytwentyfive\nVersion: 1.0\n*/' },
			{ step: 'writeFile', path: '/wordpress/wp-content/themes/transfer-child/theme.json', data: JSON.stringify( {
				version: 2,
				settings: { typography: { fontSizes: [ { slug: 'transfer-size', name: 'Transfer size', size: '19px' } ] } },
				styles: { typography: { fontSize: 'var:preset|font-size|transfer-size' } },
			} ) },
			{ step: 'mkdir', path: '/wordpress/wp-content/themes/transfer-child/styles' },
			{ step: 'writeFile', path: '/wordpress/wp-content/themes/transfer-child/styles/transfer.json', data: JSON.stringify( {
				version: 2,
				title: 'Transfer variation',
				settings: { color: { palette: [ { slug: 'transfer-variation', name: 'Transfer variation', color: '#135724' } ] } },
				styles: { color: { text: 'var:preset|color|transfer-variation' } },
			} ) },
			{ step: 'activateTheme', themeFolderName: 'transfer-child' },
			{ step: 'installPlugin', pluginData: { resource: 'bundled', path: '/pigment.zip' }, options: { activate: true } },
			{ step: 'runPHP', code: `<?php
require '/wordpress/wp-load.php';
wp_set_current_user( 1 );
function require_transfer( $condition, $message ) {
	if ( ! $condition ) { throw new RuntimeException( $message ); }
}
require_transfer( is_child_theme() && 'transfer-child' === get_stylesheet(), 'Expected child theme' );
$parent_path = get_template_directory() . '/theme.json';
$parent_before = file_get_contents( $parent_path );
$child_path = get_stylesheet_directory() . '/theme.json';
$child_before = file_get_contents( $child_path );
$empty = '{"version":3,"settings":{},"styles":{}}';
$unchanged = Pigment\\export_selected_theme( $empty );
require_transfer( ! is_wp_error( $unchanged ) && $unchanged['source'] === $child_before, 'Unedited legacy export must preserve original bytes' );
$legacy = json_decode( $child_before );
$legacy->styles->color = (object) array( 'text' => '#246813' );
$imported = Pigment\\import_selected_theme( wp_json_encode( $legacy ) );
require_transfer( ! is_wp_error( $imported ), is_wp_error( $imported ) ? $imported->get_error_message() : 'Legacy child import' );
$draft = json_decode( $imported['document'] );
require_transfer( 3 === $draft->version && '#246813' === $draft->styles->color->text, 'Legacy child migrated to current user document' );
require_transfer( empty( get_object_vars( $draft->settings ) ), 'Do not materialise inherited settings' );
$exported = Pigment\\export_selected_theme( $imported['document'] );
require_transfer( ! is_wp_error( $exported ), is_wp_error( $exported ) ? $exported->get_error_message() : 'Legacy child export' );
$output = json_decode( $exported['source'] );
require_transfer( 3 === $output->version && false === $output->settings->typography->defaultFontSizes, 'Native v2 migration preserved preset semantics' );
require_transfer( ! isset( $output->settings->typography->fontFamilies ), 'Child export must not copy inherited fonts' );
require_transfer( $parent_before === file_get_contents( $parent_path ) && $child_before === file_get_contents( $child_path ), 'Export must not write theme files' );
$variations = Pigment\\native_design_variations();
$found = array_values( array_filter( $variations, static fn( $variation ) => 'Transfer variation' === $variation['name'] ) );
require_transfer( 1 === count( $found ), 'Native variation discovery' );
$variation = json_decode( $found[0]['document'] );
require_transfer( is_array( $variation->settings->color->palette ) && 'transfer-variation' === $variation->settings->color->palette[0]->slug, 'Native variation presets must be flattened, not origin maps' );
$old_variation = Pigment\\import_style_variation( '{"version":2,"title":"Legacy variation","styles":{"color":{"text":"#135724"}}}' );
require_transfer( ! is_wp_error( $old_variation ) && 3 === json_decode( $old_variation['document'] )->version, 'Legacy variation migration' );
$future = Pigment\\import_style_variation( '{"version":99,"title":"Future"}' );
require_transfer( is_wp_error( $future ), 'Future schemas rejected' );
$font_doc = '{"version":3,"settings":{"typography":{"fontFamilies":[{"slug":"transfer-font","name":"Transfer font","fontFamily":"Transfer, sans-serif","fontFace":[{"fontFamily":"Transfer","src":["file:./fonts/local.woff2","https://example.test/wp-content/uploads/font.woff2"]}]}]}},"styles":{}}';
$font_export = Pigment\\export_selected_variation( $font_doc, 'Font transfer' );
require_transfer( ! is_wp_error( $font_export ) && 2 === count( $font_export['warnings'] ), 'Warn about relative and absolute asset dependencies' );
require_transfer( json_decode( $font_export['source'] )->settings->typography->fontFamilies[0]->fontFace[0]->src === array( 'file:./fonts/local.woff2', 'https://example.test/wp-content/uploads/font.woff2' ), 'Preserve original font references' );
// Install only in the disposable test instance. Pigment never writes theme files.
file_put_contents( $child_path, $exported['source'] );
require_once ABSPATH . 'wp-admin/includes/plugin.php';
deactivate_plugins( 'pigment/plugin.php' );
require_transfer( ! is_plugin_active( 'pigment/plugin.php' ), 'Pigment must be inactive' );
$id = wp_insert_post( array( 'post_title' => 'Child transfer verification', 'post_type' => 'page', 'post_status' => 'publish', 'post_content' => '<!-- wp:paragraph --><p id="child-transfer-probe">Child transfer probe</p><!-- /wp:paragraph -->' ), true );
require_transfer( ! is_wp_error( $id ), 'Create probe page' );
update_option( 'show_on_front', 'page' );
update_option( 'page_on_front', $id );
` },
		],
	};
	const script = 'import io,sys,json,zipfile; original=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read())); result=io.BytesIO(); out=zipfile.ZipFile(result,"w",zipfile.ZIP_DEFLATED); out.writestr("blueprint.json",sys.argv[1]); out.writestr("pigment.zip",original.read("pigment.zip")); out.close(); sys.stdout.buffer.write(result.getvalue())';
	return execFileSync( 'python3', [ '-c', script, JSON.stringify( blueprint ) ], { input: source, maxBuffer: 64 * 1024 * 1024 } );
}

test( 'Legacy child themes and native variations transfer without copying inherited data', async ( { page } ) => {
	const bundle = await compatibilityBundle();
	const url = 'https://pigment-compatibility.invalid/playground.zip';
	await page.context().route( url, route => route.fulfill( { body: bundle, contentType: 'application/zip', headers: { 'access-control-allow-origin': '*' } } ) );
	await page.goto( 'https://playground.wordpress.net/?blueprint-url=' + encodeURIComponent( url ), { waitUntil: 'domcontentloaded' } );
	let front;
	await expect.poll( async () => {
		for ( const frame of page.frames() ) {
			if ( await frame.locator( '#child-transfer-probe' ).count().catch( () => 0 ) ) {
				front = frame;
				return true;
			}
		}
		return false;
	}, { timeout: 180000 } ).toBe( true );
	await expect( front.locator( 'body' ) ).toHaveCSS( 'color', 'rgb(36, 104, 19)' );
	await expect( front.locator( 'body' ) ).toHaveCSS( 'font-size', '19px' );
} );

import { test, expect } from '@playwright/test';
import { openWorkspace } from '../workspace.mjs';

test( 'Exported theme renders on clean WordPress without Pigment or user overrides', async ( { page, context } ) => {
	test.setTimeout( 480000 );
	const admin = await openWorkspace( page );
	const exported = await admin.evaluate( async () => {
		const api = window.wp.apiFetch;
		const { version } = await api( { path: '/pigment/v1/bootstrap' } );
		return api( {
			path: '/pigment/v1/theme-export',
			method: 'POST',
			data: {
				document: JSON.stringify( {
					version,
					settings: { color: { palette: [ { slug: 'transfer-accent', name: 'Transfer accent', color: '#123456' } ] } },
					styles: {
						color: { text: 'var:preset|color|transfer-accent' },
						typography: { fontSize: '19px' },
						blocks: { 'core/paragraph': { spacing: { margin: { top: '17px' } } } },
					},
				} ),
			},
		} );
	} );
	const source = JSON.parse( exported.source );
	expect( source.settings.color.palette ).toContainEqual( { slug: 'transfer-accent', name: 'Transfer accent', color: '#123456' } );
	expect( source.styles.color.text ).toBe( 'var:preset|color|transfer-accent' );

	// A separate browser context is a separate disposable Playground installation.
	// Use the exported bytes, not a reconstruction of the expected theme document.
	const cleanContext = await page.context().browser().newContext();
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
$id = wp_insert_post( array( 'post_title' => 'Export verification', 'post_type' => 'page', 'post_status' => 'publish', 'post_content' => '<!-- wp:paragraph --><p id="transfer-probe">Export probe</p><!-- /wp:paragraph -->' ), true );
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
	} finally {
		await cleanContext.close();
	}
} );

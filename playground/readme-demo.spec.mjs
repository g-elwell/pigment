import { test, expect } from '@playwright/test';
import { writeFileSync } from 'node:fs';

test( 'Record the Pigment product walkthrough', async ( { browser }, testInfo ) => {
	test.skip( ! process.env.PLAYGROUND_README_MEDIA, 'Documentation media is opt-in.' );
	const ref = process.env.PLAYGROUND_BUILD_REF;
	const candidate = process.env.PLAYGROUND_CANDIDATE_BUNDLE;
	if ( ! candidate && ! /^[a-f0-9]{40}$/.test( ref || '' ) ) {
		throw new Error( 'Set PLAYGROUND_BUILD_REF or PLAYGROUND_CANDIDATE_BUNDLE.' );
	}
	const bundle = candidate ? 'https://pigment-candidate.invalid/playground.zip' : `https://raw.githubusercontent.com/g-elwell/pigment/${ ref }/playground.zip`;
	const context = await browser.newContext( {
		viewport: { width: 1440, height: 900 },
		recordVideo: { dir: testInfo.outputPath( 'recordings' ), size: { width: 1440, height: 900 } },
	} );
	if ( candidate ) {
		await context.route( bundle, ( route ) => route.fulfill( {
			path: candidate,
			contentType: 'application/zip',
			headers: { 'access-control-allow-origin': '*' },
		} ) );
	}
	const page = await context.newPage();
	const video = page.video();
	const started = Date.now();
	let from;
	let to;
	try {
		await page.goto( `https://playground.wordpress.net/?blueprint-url=${ encodeURIComponent( bundle ) }&dock=minimized`, { waitUntil: 'domcontentloaded' } );
		let admin;
		await expect.poll( async () => {
			for ( const frame of page.frames() ) {
				if ( await frame.locator( '#pigment-root .pigment-preview-card' ).count().catch( () => 0 ) ) {
					admin = frame;
					return true;
				}
			}
			return false;
		}, { timeout: 180000 } ).toBe( true );
		const toolbar = admin.locator( '.pigment-floating-tools' );
		const root = admin.locator( '#pigment-root' );
		const capture = async ( name ) => {
			await admin.evaluate( () => document.fonts.ready );
			await page.waitForTimeout( 1800 ); // Deliberate dwell for the product recording only.
			await root.screenshot( { path: testInfo.outputPath( name + '.png' ), animations: 'disabled' } );
		};
		await expect( admin.frameLocator( 'iframe[title="Front-end preview"]' ).getByRole( 'heading', { name: 'Design with intention.' } ) ).toBeVisible();
		from = ( Date.now() - started ) / 1000;
		await capture( 'focus' );
		await admin.getByRole( 'button', { name: 'Tokens', exact: true } ).click();
		const inspector = admin.locator( '.pigment-inspector' );
		await expect( inspector ).toContainText( 'Tokens' );
		await inspector.getByRole( 'button', { name: 'Colours', exact: true } ).click();
		await expect( inspector.locator( '.pigment-palette-grid' ) ).toBeVisible();
		await capture( 'design-tokens' );
		await inspector.locator( '.pigment-palette-tile' ).first().click();
		await expect( admin.locator( '.pigment-token-detail' ) ).toBeVisible();
		await capture( 'token-edit' );
		await admin.getByRole( 'button', { name: 'Close token editor' } ).click();
		await toolbar.getByRole( 'button', { name: 'Canvas', exact: true } ).press( 'Enter' );
		await expect( admin.locator( '.pigment-frame-name' ) ).toHaveCount( 10 );
		await toolbar.getByRole( 'button', { name: 'Fit', exact: true } ).press( 'Enter' );
		for ( const name of [ 'Homepage – Desktop', 'Homepage – Tablet', 'Homepage – Mobile' ] ) {
			const card = admin.locator( '.pigment-preview-card' ).filter( {
				has: admin.locator( '.pigment-frame-name', { hasText: name } ),
			} );
			await expect( card.frameLocator( 'iframe[title="Front-end preview"]' ).getByRole( 'heading', { name: 'Design with intention.' } ) ).toBeVisible();
		}
		const frontGuide = admin.locator( '.pigment-preview-card' ).filter( {
			has: admin.locator( '.pigment-frame-name', { hasText: 'Style guide – Front end' } ),
		} );
		await expect( frontGuide.frameLocator( 'iframe[title="Front-end preview"]' ).getByRole( 'heading', { name: 'Heading 1', exact: true } ) ).toBeVisible();
		// Show frame configuration rather than repeating the token inspector.
		const frames = admin.getByRole( 'region', { name: 'Frames', exact: true } );
		const desktop = frames.getByRole( 'button', { name: 'Homepage – Desktop', exact: true } );
		await desktop.click();
		await expect( desktop ).toHaveAttribute( 'aria-pressed', 'true' );
		await expect( inspector ).toContainText( 'Preview only' );
		await toolbar.getByRole( 'button', { name: 'Fit', exact: true } ).press( 'Enter' );
		await capture( 'canvas' );
		const catalogue = admin.locator( '.pigment-style-targets' );
		// Show native element states: Twenty Twenty-Five defines button
		// hover/focus primarily at the element level.
		await catalogue.getByRole( 'button', { name: 'Elements', exact: true } ).click();
		await catalogue.locator( '#pigment-targets-elements' ).getByRole( 'button', { name: 'button', exact: true } ).click();
		await toolbar.getByRole( 'button', { name: 'Isolate', exact: true } ).press( 'Enter' );
		const isolate = admin.locator( '.pigment-isolate' );
		await expect( isolate.getByRole( 'heading', { name: 'Button', exact: true } ) ).toBeVisible();
		const hover = isolate.getByRole( 'button', { name: 'hover', exact: true } );
		await expect( hover ).toBeVisible();
		await hover.click();
		await expect( hover ).toHaveAttribute( 'aria-pressed', 'true' );
		const normalButton = isolate.locator( '.pigment-specimen' ).filter( { has: admin.getByRole( 'button', { name: 'Default', exact: true } ) } ).frameLocator( 'iframe' ).locator( '.wp-block-button__link' ).first();
		const hoverButton = isolate.locator( '.pigment-specimen' ).filter( { has: admin.getByRole( 'button', { name: 'hover', exact: true } ) } ).frameLocator( 'iframe' ).locator( '.wp-block-button__link' ).first();
		await expect( hoverButton ).toHaveAttribute( 'data-pigment-preview-state', /hover/ );
		const appearance = ( locator ) => locator.evaluate( ( node ) => {
			const css = node.ownerDocument.defaultView.getComputedStyle( node );
			return [ css.backgroundColor, css.color, css.opacity, css.outlineColor, css.outlineStyle, css.outlineWidth ];
		} );
		await expect.poll( () => appearance( hoverButton ) ).not.toEqual( await appearance( normalButton ) );
		await capture( 'block-styles' );
		await admin.locator( '.pigment-design-switcher-toggle' ).click();
		await expect( admin.locator( '.pigment-design-switcher-toggle' ) ).toHaveAttribute( 'aria-expanded', 'true' );
		await capture( 'design-switcher' );
		to = ( Date.now() - started ) / 1000;
	} finally {
		await context.close();
	}
	await video.saveAs( testInfo.outputPath( 'walkthrough.webm' ) );
	writeFileSync( testInfo.outputPath( 'walkthrough-timing.json' ), JSON.stringify( { from, to } ) );
} );

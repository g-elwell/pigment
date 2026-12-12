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
		// Demonstrate genuinely authored native states in a disposable unsaved
		// draft. Keep the unmodified theme in the routine integration test.
		await admin.evaluate( () => {
			const store = window.wp.data.select( 'pigment/design' );
			const actions = window.wp.data.dispatch( 'pigment/design' );
			const live = store.getBootstrap().live;
			actions.openDesign( live, 'Button interaction styles' );
			// Native fluid typography turns literal sizes into viewport-dependent
			// clamp() rules. Use fixed typography in this disposable demo only.
			actions.edit( [ 'settings', 'typography', 'fluid' ], false );
			const path = [ 'styles', 'elements', 'button' ];
			const defaultStyles = {
				color: { background: '#3030e8', text: '#ffffff' },
				typography: { fontSize: '24px', fontWeight: '600' },
				spacing: { padding: { top: '12px', bottom: '12px', left: '24px', right: '24px' } },
				border: { radius: '6px' },
			};
			for ( const [ key, value ] of Object.entries( defaultStyles ) ) {
				for ( const [ property, declaration ] of Object.entries( value ) ) {
					actions.edit( [ ...path, key, property ], declaration );
				}
			}
			for ( const [ state, background ] of [
				[ ':hover', '#5252b8' ],
				[ ':active', '#191960' ],
				[ ':focus', '#3030e8' ],
				[ ':focus-visible', '#3030e8' ],
			] ) {
				actions.edit( [ ...path, state, 'color', 'background' ], background );
				actions.edit( [ ...path, state, 'color', 'text' ], '#ffffff' );
			}
			for ( const state of [ ':focus', ':focus-visible' ] ) {
				for ( const [ key, value ] of Object.entries( { color: '#147d72', style: 'solid', width: '4px', offset: '4px' } ) ) {
					actions.edit( [ ...path, state, 'outline', key ], value );
				}
			}
			// WordPress's native focus cascade can be shared between focus and
			// focus-visible; they need not have different colours.
		} );
		await expect( admin.locator( '.pigment-design-breadcrumb' ) ).toContainText( 'Draft' );
		const catalogue = admin.locator( '.pigment-style-targets' );
		await expect( catalogue ).toBeVisible();
		const elements = catalogue.getByRole( 'button', { name: 'Elements', exact: true } );
		if ( await elements.getAttribute( 'aria-expanded' ) !== 'true' ) {
			await elements.click();
		}
		await catalogue.locator( '#pigment-targets-elements' ).getByRole( 'button', { name: 'button', exact: true } ).click();
		await toolbar.getByRole( 'button', { name: 'Isolate', exact: true } ).press( 'Enter' );
		const isolate = admin.locator( '.pigment-isolate' );
		await expect( isolate.getByRole( 'heading', { name: 'Button', exact: true } ) ).toBeVisible();
		const stateButton = ( name ) => isolate.locator( '.pigment-specimen' ).filter( {
			has: admin.getByRole( 'button', { name, exact: true } ),
		} ).frameLocator( 'iframe' ).locator( '.wp-block-button__link' ).first();
		// A merely different computed property is not sufficient for public
		// media: require the intended, clearly distinguishable native styles.
		await expect( stateButton( 'Default' ) ).toHaveCSS( 'background-color', 'rgb(48, 48, 232)' );
		await expect( stateButton( 'hover' ) ).toHaveCSS( 'background-color', 'rgb(82, 82, 184)' );
		await expect( stateButton( 'active' ) ).toHaveCSS( 'background-color', 'rgb(25, 25, 96)' );
		for ( const name of [ 'focus', 'focus-visible' ] ) {
			const button = stateButton( name );
			await expect( button ).toHaveCSS( 'outline-style', 'solid' );
			await expect( button ).toHaveCSS( 'outline-width', '4px' );
			await expect( button ).toHaveCSS( 'outline-color', 'rgb(20, 125, 114)' );
		}
		await expect( stateButton( 'Default' ) ).toHaveCSS( 'font-size', '24px' );
		const hover = isolate.getByRole( 'button', { name: 'hover', exact: true } );
		await hover.click();
		await expect( hover ).toHaveAttribute( 'aria-pressed', 'true' );
		// Open a real style panel so the screenshot also demonstrates editing.
		const color = inspector.getByRole( 'button', { name: 'Color', exact: true } );
		if ( await color.count() && await color.getAttribute( 'aria-expanded' ) === 'false' ) {
			await color.click();
		}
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

import { test, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const themes = [
	[ 'twentytwentyfive', 'Twenty Twenty-Five' ],
	[ 'ipsum', 'Ipsum' ],
	[ 'suede', 'Suede' ],
	[ 'ollie', 'Ollie' ],
	[ 'metis', 'Mētis' ],
];
const views = [
	[ 'canvas', 'Responsive canvas' ],
	[ 'tokens', 'Design tokens' ],
	[ 'buttons', 'Button states and variations' ],
	[ 'style-guide', 'Native style guide' ],
];

test( 'Capture the native theme comparison gallery', async ( { page }, testInfo ) => {
	test.skip( ! process.env.PLAYGROUND_README_MEDIA, 'Theme gallery is opt-in with README media.' );
	test.setTimeout( 600000 );
	const ref = process.env.PLAYGROUND_BUILD_REF;
	const candidate = process.env.PLAYGROUND_CANDIDATE_BUNDLE;
	if ( ! candidate && ! /^[a-f0-9]{40}$/.test( ref || '' ) ) {
		throw new Error( 'Set PLAYGROUND_BUILD_REF or PLAYGROUND_CANDIDATE_BUNDLE.' );
	}
	const bundle = candidate ? 'https://pigment-candidate.invalid/playground.zip' : 'https://raw.githubusercontent.com/g-elwell/pigment/' + ref + '/playground.zip';
	if ( candidate ) {
		await page.context().route( bundle, ( route ) => route.fulfill( {
			path: candidate,
			contentType: 'application/zip',
			headers: { 'access-control-allow-origin': '*' },
		} ) );
	}
	await page.setViewportSize( { width: 1440, height: 1000 } );
	await page.goto( 'https://playground.wordpress.net/?blueprint-url=' + encodeURIComponent( bundle ) + '&dock=minimized', { waitUntil: 'domcontentloaded' } );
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
	const pigmentURL = admin.url();
	const themesURL = new URL( 'themes.php', pigmentURL ).href;
	const root = admin.locator( '#pigment-root' );
	const toolbar = admin.locator( '.pigment-floating-tools' );
	const inspector = admin.locator( '.pigment-inspector' );
	const cardNamed = ( name ) => admin.locator( '.pigment-preview-card' ).filter( {
		has: admin.locator( '.pigment-frame-name', { hasText: name } ),
	} );
	const gallery = testInfo.outputPath( 'theme-gallery' );
	const markdown = [
		'# Pigment theme gallery',
		'',
		'The same workspace rendered by different native WordPress block themes, using their native homepage templates and shared sample content where supported. These screenshots show each theme’s own design tokens, responsive layouts, button styles and style guide. Interaction states may share an appearance when the theme does not define distinct styles.',
		'',
		'[Back to Pigment](https://github.com/g-elwell/pigment) · [Try the live Playground demo](https://playground.wordpress.net/?blueprint-url=https%3A%2F%2Fraw.githubusercontent.com%2Fg-elwell%2Fpigment%2Fplayground-build%2Fplayground.zip)',
		'',
	];
	for ( const [ slug, label ] of themes ) {
		console.log( 'Capturing theme:', slug );
		await admin.goto( themesURL, { waitUntil: 'domcontentloaded' } );
		const theme = admin.locator( '.theme[data-slug="' + slug + '"]' );
		await expect( theme ).toHaveCount( 1 );
		const activate = theme.locator( 'a.activate' );
		if ( await activate.count() ) {
			const href = await activate.getAttribute( 'href' );
			expect( href ).toBeTruthy();
			await admin.goto( new URL( href, admin.url() ).href, { waitUntil: 'domcontentloaded' } );
		}
		await admin.goto( pigmentURL, { waitUntil: 'domcontentloaded' } );
		await expect( root.locator( '.pigment-preview-card' ).first() ).toBeVisible();
		await expect.poll( () => admin.evaluate( () => window.wp.data.select( 'pigment/design' ).getBootstrap()?.theme ) ).toBe( slug );
		const directory = join( gallery, 'themes', slug );
		mkdirSync( directory, { recursive: true } );
		const capture = async ( name ) => {
			await admin.evaluate( async () => {
				await document.fonts.ready;
				for ( const frame of document.querySelectorAll( '#pigment-root iframe' ) ) {
					try {
						await frame.contentDocument?.fonts.ready;
					} catch {
						// Cross-origin frames cannot expose their font state.
					}
				}
			} );
			await root.screenshot( { path: join( directory, name + '.png' ), animations: 'disabled' } );
		};

		await toolbar.getByRole( 'button', { name: 'Canvas', exact: true } ).press( 'Enter' );
		await toolbar.getByRole( 'button', { name: 'Fit', exact: true } ).press( 'Enter' );
		for ( const [ name, width ] of [ [ 'Homepage – Desktop', 1280 ], [ 'Homepage – Tablet', 768 ], [ 'Homepage – Mobile', 390 ] ] ) {
			const card = cardNamed( name );
			const iframe = card.locator( 'iframe[title="Front-end preview"]' );
			await expect( iframe ).toBeVisible();
			expect( await iframe.evaluate( ( node ) => node.clientWidth ) ).toBe( width );
			const homepageHeading = slug === 'metis' ? 'For Creators in an Unmapped Moment' : 'Design with intention.';
			await expect( card.frameLocator( 'iframe[title="Front-end preview"]' ).getByRole( 'heading', { name: homepageHeading, exact: true } ) ).toBeVisible();
		}
		await expect( cardNamed( 'Style guide – Front end' ).frameLocator( 'iframe' ).locator( 'h1' ) ).toHaveText( 'Heading 1' );
		await expect( cardNamed( 'Style guide – Editor' ).frameLocator( 'iframe' ).locator( 'h1' ) ).toHaveText( 'Heading 1' );
		const frames = admin.getByRole( 'region', { name: 'Frames', exact: true } );
		await frames.getByRole( 'button', { name: 'Homepage – Desktop', exact: true } ).click();
		await expect( inspector ).toContainText( 'Preview only' );
		await capture( 'canvas' );

		await toolbar.getByRole( 'button', { name: 'Focus', exact: true } ).press( 'Enter' );
		await admin.getByRole( 'button', { name: 'Tokens', exact: true } ).click();
		await expect( inspector.getByRole( 'heading', { name: 'Tokens', exact: true } ) ).toBeVisible();
		await inspector.getByRole( 'button', { name: 'Colours', exact: true } ).click();
		await expect( inspector.locator( '.pigment-palette-tile' ).first() ).toBeVisible();
		await capture( 'tokens' );

		const catalogue = admin.locator( '.pigment-style-targets' );
		const blocks = catalogue.getByRole( 'button', { name: 'Blocks', exact: true } );
		if ( await blocks.getAttribute( 'aria-expanded' ) !== 'true' ) {
			await blocks.click();
		}
		await catalogue.getByRole( 'searchbox', { name: 'Search style targets' } ).fill( 'core/button' );
		await catalogue.locator( '#pigment-targets-blocks' ).getByRole( 'button', { name: 'Button', exact: true } ).click();
		await toolbar.getByRole( 'button', { name: 'Isolate', exact: true } ).press( 'Enter' );
		const isolate = admin.locator( '.pigment-isolate' );
		const defaultGroup = isolate.locator( '.pigment-specimen-section' ).first();
		await expect( defaultGroup.getByRole( 'heading', { name: /^Button/ } ) ).toBeVisible();
		const outlineGroup = isolate.locator( '.pigment-specimen-section' ).filter( { has: admin.getByRole( 'heading', { name: /^outline$/i } ) } );
		await expect( outlineGroup ).toBeVisible();
		for ( const group of [ defaultGroup, outlineGroup ] ) {
			const state = ( name ) => group.locator( '.pigment-specimen' ).filter( { has: admin.getByRole( 'button', { name, exact: true } ) } ).frameLocator( 'iframe' ).locator( '.wp-block-button__link' ).first();
			await expect( state( 'Default' ) ).toBeVisible();
			await expect( state( 'hover' ) ).toHaveAttribute( 'data-pigment-preview-state', /hover/ );
			await expect( state( 'focus' ) ).toHaveAttribute( 'data-pigment-preview-state', /focus/ );
			const normal = state( 'Default' );
			const computed = ( locator ) => locator.evaluate( ( node ) => {
				const css = node.ownerDocument.defaultView.getComputedStyle( node );
				return [ css.backgroundColor, css.backgroundImage, css.color, css.opacity, css.borderTopColor, css.borderTopStyle, css.borderTopWidth, css.boxShadow, css.outlineOffset, css.fontFamily, css.fontSize, css.fontWeight ];
			} );
			// BlockPreview is deliberately non-interactive. Temporarily remove only
			// its interaction guard for this native browser reference, not its CSS.
			const normalFrame = group.locator( '.pigment-specimen' ).first().locator( 'iframe' );
			await normalFrame.evaluate( ( frame ) => {
				const container = frame.closest( '.block-editor-block-preview__container' );
				if ( container ) {
					container.setAttribute( 'data-test-interactive-preview', '' );
					const style = frame.ownerDocument.createElement( 'style' );
					style.id = 'pigment-test-interaction-guard';
					style.textContent = '[data-test-interactive-preview]::after { pointer-events: none !important; }';
					frame.ownerDocument.head.append( style );
				}
				for ( let node = frame; node; node = node.parentElement ) {
					if ( node.hasAttribute( 'inert' ) ) {
						node.setAttribute( 'data-test-inert', '' );
						node.removeAttribute( 'inert' );
					}
				}
				frame.style.setProperty( 'pointer-events', 'auto', 'important' );
			} );
			try {
				await normal.hover( { force: true } );
				await expect.poll( () => normal.evaluate( ( node ) => node.matches( ':hover' ) ) ).toBe( true );
				await expect.poll( () => computed( normal ) ).toEqual( await computed( state( 'hover' ) ) );
			} finally {
				await page.mouse.move( 0, 0 );
				await normalFrame.evaluate( ( frame ) => {
					frame.style.setProperty( 'pointer-events', 'none' );
					frame.closest( '[data-test-interactive-preview]' )?.removeAttribute( 'data-test-interactive-preview' );
					frame.ownerDocument.getElementById( 'pigment-test-interaction-guard' )?.remove();
					for ( let node = frame; node; node = node.parentElement ) {
						if ( node.hasAttribute( 'data-test-inert' ) ) {
							node.setAttribute( 'inert', '' );
							node.removeAttribute( 'data-test-inert' );
						}
					}
				} );
			}
		}
		const outlineButton = outlineGroup.locator( '.pigment-specimen' ).first().frameLocator( 'iframe' ).locator( '.wp-block-button__link' ).first();
		await expect( outlineButton.locator( '..' ) ).toHaveClass( /is-style-outline/ );
		const specimens = isolate.locator( '.pigment-specimen' );
		await expect( specimens.first().frameLocator( 'iframe' ).locator( '.wp-block-button__link' ).first() ).toBeVisible();
		for ( const specimen of await specimens.all() ) {
			await expect( specimen.frameLocator( 'iframe' ).locator( '.wp-block-button__link' ).first() ).toBeVisible();
		}
		await capture( 'buttons' );

		await toolbar.getByRole( 'button', { name: 'Focus', exact: true } ).press( 'Enter' );
		await frames.getByRole( 'button', { name: 'Style guide – Front end', exact: true } ).click();
		const guide = cardNamed( 'Style guide – Front end' ).frameLocator( 'iframe[title="Front-end preview"]' );
		await expect( guide.locator( 'h1' ) ).toHaveText( 'Heading 1' );
		await expect( guide.getByText( 'Primary action', { exact: true } ) ).toBeVisible();
		await capture( 'style-guide' );

		markdown.push( '## ' + label + ( slug === 'metis' ? ' (development preview)' : '' ), '' );
		for ( const [ name, title ] of views ) {
			markdown.push( '### ' + title, '', '![' + label + ' — ' + title + '](themes/' + slug + '/' + name + '.png)', '' );
		}
	}
	// The publication job receives a gallery only after every theme and view
	// has been captured. No partial gallery can replace the published version.
	writeFileSync( join( gallery, 'README.md' ), markdown.join( '\n' ) + '\n' );
} );

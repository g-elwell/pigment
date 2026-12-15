import { test, expect } from '@playwright/test';
import { openWorkspace } from './workspace.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const themes = [
	[ 'twentytwentyfive', 'Twenty Twenty-Five' ],
	[ 'ipsum', 'Ipsum' ],
	[ 'suede', 'Suede' ],
	[ 'ollie', 'Ollie' ],
	[ 'metis', 'Mētis' ],
	[ 'prequel', 'Prequel' ],
	[ 'abra', 'Abra' ],
];
const views = [
	[ 'canvas', 'Responsive canvas' ],
	[ 'tokens', 'Design tokens' ],
	[ 'buttons', 'Button states and variations' ],
	[ 'style-guide', 'Native style guide' ],
];

// Chrome DevTools uses this same native pseudo-class mechanism in its Styles
// inspector. Locate the exact specimen in the appropriate browser target,
// including same-process nested documents, and restore the forced state.
async function withNativeHover( page, locator, compare ) {
	const marker = 'data-pigment-test-hover-reference';
	const handle = await locator.elementHandle();
	let frame = await handle.ownerFrame();
	let session;
	let hovered = [];
	try {
		await locator.evaluate( ( node, attribute ) => node.setAttribute( attribute, '' ), marker );
		// A same-process iframe shares its parent's CDP target.
		while ( frame && frame !== page.mainFrame() ) {
			try {
				session = await page.context().newCDPSession( frame );
				break;
			} catch {
				frame = frame.parentFrame();
			}
		}
		session ||= await page.context().newCDPSession( page );
		await session.send( 'DOM.enable' );
		await session.send( 'CSS.enable' );
		const { root } = await session.send( 'DOM.getDocument', { depth: -1, pierce: true } );
		const find = ( node, ancestors = [] ) => {
			const chain = node.nodeType === 9 ? [] : node.nodeType === 1 ? [ ...ancestors, node.nodeId ] : ancestors;
			if ( node.attributes?.some( ( name, index ) => index % 2 === 0 && name === marker ) ) {
				return chain;
			}
			for ( const child of [ ...( node.children || [] ), ...( node.contentDocument ? [ node.contentDocument ] : [] ) ] ) {
				const found = find( child, chain );
				if ( found ) {
					return found;
				}
			}
		};
		hovered = find( root ) || [];
		expect( hovered.length, 'Native CSS reference specimen must be present in the browser target' ).toBeGreaterThan( 0 );
		// Real :hover also applies to the element's ancestors.
		for ( const nodeId of hovered ) {
			await session.send( 'CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [ 'hover' ] } );
		}
		await compare();
	} finally {
		if ( session ) {
			for ( const nodeId of hovered ) {
				await session.send( 'CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] } ).catch( () => {} );
			}
			await session.detach();
		}
		await locator.evaluate( ( node, attribute ) => node.removeAttribute( attribute ), marker );
		await handle.dispose();
	}
}

test( 'Capture the native theme comparison gallery', async ( { page }, testInfo ) => {
	test.skip( ! process.env.PLAYGROUND_README_MEDIA, 'Theme gallery is opt-in with README media.' );
	test.setTimeout( 600000 );
	await page.setViewportSize( { width: 1440, height: 1000 } );
	const admin = await openWorkspace( page, { minimized: true } );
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
		const variationStyle = ( locator ) => locator.evaluate( ( node ) => {
			const css = node.ownerDocument.defaultView.getComputedStyle( node );
			return [ css.backgroundColor, css.backgroundImage, css.borderTopStyle, css.borderTopWidth ];
		} );
		const nativeOutline = await variationStyle( cardNamed( 'Style guide – Front end' ).frameLocator( 'iframe' ).locator( '.is-style-outline .wp-block-button__link' ) );
		const frames = admin.getByRole( 'region', { name: 'Frames', exact: true } );
		await frames.getByRole( 'button', { name: 'Homepage – Desktop', exact: true } ).click();
		await expect( inspector ).toContainText( 'Preview only' );
		await capture( 'canvas' );

		await toolbar.getByRole( 'button', { name: 'Focus', exact: true } ).press( 'Enter' );
		await admin.getByRole( 'button', { name: 'Tokens', exact: true } ).click();
		await expect( inspector.getByRole( 'heading', { name: 'Tokens', exact: true } ) ).toBeVisible();
		await inspector.getByRole( 'button', { name: 'Colours', exact: true } ).click();
		if ( slug === 'abra' ) {
			await expect( inspector.getByRole( 'button', { name: 'Colours', exact: true } ) ).toHaveAttribute( 'aria-expanded', 'true' );
			await expect( inspector.locator( '[data-token-group="theme"]' ) ).toHaveCount( 0 );
		} else {
			await expect( inspector.locator( '.pigment-palette-tile' ).first() ).toBeVisible();
		}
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
		await expect( defaultGroup.getByRole( 'heading', { name: /^fill$/i } ) ).toBeVisible();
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
			// Ask Chromium's own CSS engine to force the native pseudo-state.
			// BlockPreview is intentionally inert and should remain so; pointer
			// hit testing is not the behaviour under test.
			await page.mouse.move( 0, 0 );
			const before = await computed( normal );
			await withNativeHover( page, normal, async () => {
				if ( slug === 'metis' ) {
					// Mētis authors distinct hover styles for both variants.
					await expect.poll( () => computed( normal ) ).not.toEqual( before );
				}
				await expect.poll( async () => {
					return JSON.stringify( await computed( normal ) ) === JSON.stringify( await computed( state( 'hover' ) ) );
				} ).toBe( true );
			} );
		}
		const firstCard = defaultGroup.locator( '.pigment-specimen' ).first();
		const label = firstCard.getByRole( 'button', { name: 'Default', exact: true } );
		await page.mouse.move( 0, 0 );
		await expect( label ).toHaveCSS( 'background-color', 'rgba(0, 0, 0, 0)' );
		await expect( firstCard.getByRole( 'button', { name: 'Add to canvas' } ) ).toHaveText( '' );
		const frame = firstCard.locator( 'iframe' );
		await expect.poll( () => frame.evaluate( ( node ) => Math.abs( node.clientWidth - node.getBoundingClientRect().width ) ) ).toBeLessThan( 1 );
		const button = firstCard.frameLocator( 'iframe' ).locator( '.wp-block-button__link' ).first();
		await expect.poll( () => button.evaluate( ( node ) => {
			const rect = node.getBoundingClientRect();
			return Math.abs( rect.left + rect.right - node.ownerDocument.documentElement.clientWidth );
		} ) ).toBeLessThan( 2 );
		const layout = await firstCard.evaluate( ( card ) => {
			const header = card.firstElementChild.getBoundingClientRect();
			const preview = card.querySelector( 'iframe' ).getBoundingClientRect();
			return { height: header.height, left: preview.left - header.left, top: preview.top - header.bottom };
		} );
		expect( layout.height ).toBeLessThanOrEqual( 36 );
		expect( layout.left ).toBeGreaterThanOrEqual( 12 );
		expect( layout.top ).toBeGreaterThanOrEqual( 12 );
		const outlineButton = outlineGroup.locator( '.pigment-specimen' ).first().frameLocator( 'iframe' ).locator( '.wp-block-button__link' ).first();
		await expect( outlineButton.locator( '..' ) ).toHaveClass( /is-style-outline/ );
		await expect.poll( () => variationStyle( outlineButton ) ).toEqual( nativeOutline );
		const specimens = isolate.locator( '.pigment-specimen' );
		await expect( specimens.first().frameLocator( 'iframe' ).locator( '.wp-block-button__link' ).first() ).toBeVisible();
		for ( const specimen of await specimens.all() ) {
			await expect( specimen.frameLocator( 'iframe' ).locator( '.wp-block-button__link' ).first() ).toBeVisible();
		}
		const hoverLabel = outlineGroup.getByRole( 'button', { name: 'hover', exact: true } );
		const hoverCard = outlineGroup.locator( '.pigment-specimen' ).filter( { has: admin.getByRole( 'button', { name: 'hover', exact: true } ) } );
		const previewArea = hoverCard.locator( ':scope > div' ).last();
		await expect( previewArea ).toBeVisible();
		const point = await previewArea.evaluate( ( area ) => ( {
			x: area.offsetLeft + area.offsetWidth / 2,
			y: area.offsetTop + area.offsetHeight / 2,
		} ) );
		await hoverLabel.click( { position: point } );
		await expect( hoverLabel ).toHaveAttribute( 'aria-pressed', 'true' );
		await expect( inspector ).toContainText( 'Button / Outline / Hover' );
		await page.mouse.move( 0, 0 );
		await capture( 'buttons' );

		await toolbar.getByRole( 'button', { name: 'Focus', exact: true } ).press( 'Enter' );
		await frames.getByRole( 'button', { name: 'Style guide – Front end', exact: true } ).click();
		const guide = cardNamed( 'Style guide – Front end' ).frameLocator( 'iframe[title="Front-end preview"]' );
		await expect( guide.locator( 'h1' ) ).toHaveText( 'Heading 1' );
		await expect( guide.getByText( 'Primary action', { exact: true } ) ).toBeVisible();
		await capture( 'style-guide' );

		markdown.push( '## ' + label + ( [ 'metis', 'prequel', 'abra' ].includes( slug ) ? ' (development preview)' : '' ), '' );
		for ( const [ name, title ] of views ) {
			markdown.push( '### ' + title, '', '![' + label + ' — ' + title + '](themes/' + slug + '/' + name + '.png)', '' );
		}
	}
	// The publication job receives a gallery only after every theme and view
	// has been captured. No partial gallery can replace the published version.
	writeFileSync( join( gallery, 'README.md' ), markdown.join( '\n' ) + '\n' );
} );

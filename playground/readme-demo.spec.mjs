import { test, expect } from '@playwright/test';
import { openWorkspace } from './workspace.mjs';
import { writeFileSync } from 'node:fs';

test( 'Record the Pigment product walkthrough', async ( { browser }, testInfo ) => {
	test.skip( ! process.env.PLAYGROUND_README_MEDIA, 'Documentation media is opt-in.' );
	const context = await browser.newContext( {
		viewport: { width: 1440, height: 900 },
		recordVideo: { dir: testInfo.outputPath( 'recordings' ), size: { width: 1440, height: 900 } },
	} );
	context.setDefaultTimeout( 30000 );
	const page = await context.newPage();
	const video = page.video();
	const started = Date.now();
	let from;
	let to;
	try {
		const admin = await openWorkspace( page, { minimized: true } );
		const toolbar = admin.locator( '.pigment-floating-tools' );
		const root = admin.locator( '#pigment-root' );
		const capture = async ( name ) => {
			await admin.evaluate( async () => { await document.fonts.ready; } );
			console.log( 'Capturing README scene:', name );
			await page.waitForTimeout( 1800 ); // Deliberate dwell for the product recording only.
			await root.screenshot( { path: testInfo.outputPath( name + '.png' ), animations: 'disabled' } );
		};
		const frames = admin.getByRole( 'region', { name: 'Frames', exact: true } );
		const desktop = frames.getByRole( 'button', { name: 'Homepage – Desktop', exact: true } );
		await desktop.click();
		await toolbar.getByRole( 'button', { name: 'Focus', exact: true } ).press( 'Enter' );
		await expect( admin.frameLocator( 'iframe[title="Front-end preview"]' ).getByRole( 'heading', { name: 'Design with intention.' } ) ).toBeVisible();
		from = ( Date.now() - started ) / 1000;
		await capture( 'focus' );
		await admin.getByRole( 'button', { name: 'Tokens', exact: true } ).click();
		const inspector = admin.locator( '.pigment-inspector' );
		await expect( inspector ).toContainText( 'Tokens' );
		await inspector.getByRole( 'button', { name: 'Colours', exact: true } ).click();
		await expect( inspector.locator( '.pigment-palette-tile' ).first() ).toBeVisible();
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
		// Authored changes add an accessible Unsaved changes indicator to the row.
		const elements = catalogue.locator( 'button[aria-controls="pigment-targets-elements"]' );
		if ( await elements.getAttribute( 'aria-expanded' ) !== 'true' ) {
			await elements.click();
		}
		await catalogue.locator( '#pigment-targets-elements' ).getByRole( 'button', { name: /^button(?: Unsaved changes)?$/i } ).click();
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
		const color = inspector.getByRole( 'button', { name: 'Colour', exact: true } );
		if ( await color.count() && await color.getAttribute( 'aria-expanded' ) === 'false' ) {
			await color.click();
		}
		await capture( 'block-styles' );
		await admin.locator( '.pigment-design-switcher-toggle' ).click();
		await expect( admin.locator( '.pigment-design-switcher-toggle' ) ).toHaveAttribute( 'aria-expanded', 'true' );
		await capture( 'design-switcher' );
		const switcher = admin.locator( '.pigment-design-switcher-toggle' );
		const publish = admin.getByRole( 'button', { name: 'Publish design…', exact: true } );
		await expect( publish ).toBeDisabled();
		await switcher.click();
		await expect( switcher ).toHaveAttribute( 'aria-expanded', 'false' );
		const save = admin.getByRole( 'button', { name: 'Save draft', exact: true } );
		await expect( save ).toBeEnabled();
		await save.click();
		await expect( save ).toBeDisabled();
		await switcher.click();
		await expect( publish ).toBeEnabled();
		await publish.click();
		const dialog = admin.getByRole( 'dialog', { name: 'Publish design?' } );
		await expect( dialog ).toContainText( 'Live → Draft' );
		await expect( dialog ).toContainText( 'Draft → Live' );
		await expect( dialog ).toContainText( 'Changes to published styles' );
		await expect( dialog.getByRole( 'button', { name: 'Publish design', exact: true } ) ).toBeEnabled();
		// WordPress renders its modal in a portal outside the application root.
		console.log( 'Capturing README scene: publication-confirmation' );
		await page.waitForTimeout( 1800 );
		await dialog.screenshot( { path: testInfo.outputPath( 'publication-confirmation.png' ), animations: 'disabled' } );
		to = ( Date.now() - started ) / 1000;
	} finally {
		await context.close();
	}
	await video.saveAs( testInfo.outputPath( 'walkthrough.webm' ) );
	writeFileSync( testInfo.outputPath( 'walkthrough-timing.json' ), JSON.stringify( { from, to } ) );
} );

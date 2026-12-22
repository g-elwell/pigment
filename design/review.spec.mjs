import { test, expect } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const manifest = JSON.parse( readFileSync( new URL( './public/manifest.json', import.meta.url ), 'utf8' ) );
for ( const item of manifest ) {
	test( item.title, async ( { page }, info ) => {
		await page.setViewportSize( { width: item.width, height: item.height } );
		const errors = [];
		page.on( 'pageerror', ( error ) => errors.push( error.message ) );
		await page.goto( '/iframe.html?id=' + item.id + '&viewMode=story' );
		await expect( page.locator( '#storybook-root .pigment-ui-scope' ) ).toBeVisible();
		// Storybook always mounts its error UI. Only a visible error is a failure.
		await expect( page.locator( '#error-message:visible, .sb-errordisplay:visible' ) ).toHaveCount( 0 );
		await expect( page.locator( '#storybook-root .pigment-ui-scope' ) ).not.toBeEmpty();
		await page.evaluate( () => document.fonts.ready );
		expect( errors ).toEqual( [] );
		await page.screenshot( { path: info.outputPath( item.id + '.png' ), animations: 'disabled', fullPage: true } );
		const baseline = fileURLToPath( new URL( './baselines/' + info.project.name + '/' + item.id + '.png', import.meta.url ) );
		if ( existsSync( baseline ) || info.config.updateSnapshots === 'all' ) {
			await expect( page ).toHaveScreenshot( [ item.id + '.png' ], { animations: 'disabled', fullPage: true } );
		}
	} );
}
test( '[TOKENS-003] navigation and real token inspector prioritises theme presets', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 1440, height: 900 } );
	await page.goto( '/iframe.html?id=patterns-workspace--desktop&viewMode=story' );
	await page.getByRole( 'button', { name: 'Global', exact: true } ).click();
	await expect( page.locator( '.pigment-inspector' ).getByRole( 'heading', { name: 'Global', exact: true } ) ).toBeVisible();
	await page.getByRole( 'button', { name: 'Tokens', exact: true } ).click();
	await expect( page.locator( '.pigment-inspector' ).getByRole( 'heading', { name: 'Tokens', exact: true } ) ).toBeVisible();
	await page.locator( '.pigment-inspector' ).getByRole( 'button', { name: 'Colours', exact: true } ).click();
	const defaults = page.locator( '.pigment-inspector [data-token-group="default"]' );
	const defaultsTrigger = defaults.locator( ':scope > .pigment-disclosure-trigger' );
	const themeTrigger = page.locator( '.pigment-inspector [data-token-group="theme"] > .pigment-disclosure-trigger' );
	await expect( defaultsTrigger ).toHaveAttribute( 'aria-expanded', 'false' );
	await expect( themeTrigger ).toHaveAttribute( 'aria-expanded', 'true' );
	await expect( defaults ).toHaveClass( /pigment-disclosure/ );
	await expect( defaultsTrigger ).toHaveCSS( 'border-radius', '0px' );
	await expect( defaultsTrigger.locator( '.pigment-disclosure-chevron' ) ).toHaveCSS( 'transform', 'none' );
	await expect( themeTrigger.locator( '.pigment-disclosure-chevron' ) ).toHaveCSS( 'transform', 'matrix(0, 1, -1, 0, 0, 0)' );
	await defaultsTrigger.click();
	await expect( defaults.getByRole( 'button', { name: /Core black/ } ) ).toBeVisible();
	await expect( defaultsTrigger.locator( '.pigment-disclosure-chevron' ) ).toHaveCSS( 'transform', 'matrix(0, 1, -1, 0, 0, 0)' );
	await defaultsTrigger.click();
	await expect( defaultsTrigger.locator( '.pigment-disclosure-chevron' ) ).toHaveCSS( 'transform', 'none' );
	await expect( themeTrigger ).toHaveAttribute( 'aria-expanded', 'true' );
	const ink = page.getByRole( 'button', { name: /Ink/ } ).first();
	await expect( ink.locator( '.pigment-token-preview' ) ).toHaveCSS( 'height', '48px' );
	await expect( ink ).toHaveCSS( 'padding-top', '4px' );
	await ink.click();
	const layers = page.locator( '.pigment-token-detail .pigment-disclosure' ).filter( { has: page.getByRole( 'button', { name: 'Source layers', exact: true } ) } );
	const layersTrigger = layers.getByRole( 'button', { name: 'Source layers', exact: true } );
	await expect( layersTrigger ).toHaveAttribute( 'aria-expanded', 'false' );
	await layersTrigger.click();
	await expect( layersTrigger ).toHaveAttribute( 'aria-expanded', 'true' );
	await expect( layers.locator( '.pigment-token-layers' ) ).toBeVisible();
} );
test( 'mobile gallery exposes previews', async ( { page } ) => {
	await page.setViewportSize( { width: 390, height: 844 } );
	await page.goto( '/review/' );
	await expect( page.getByRole( 'heading', { name: 'Desktop workspace' } ) ).toBeVisible();
	await expect( page.getByRole( 'link', { name: 'Interactive preview' } ) ).toHaveCount( manifest.length );
	expect( await page.evaluate( () => document.documentElement.scrollWidth ) ).toBeLessThanOrEqual( 390 );
} );

test( 'desktop review keeps a desktop viewport on mobile', async ( { page } ) => {
	await page.setViewportSize( { width: 390, height: 844 } );
	await page.goto( '/review/view.html?id=patterns-workspace--desktop' );
	const frame = page.locator( '#stage iframe' );
	await expect( frame ).toBeVisible();
	await expect( page.frameLocator( '#stage iframe' ).locator( '.pigment-ui-scope' ) ).toBeVisible();
	expect( await frame.evaluate( ( element ) => element.contentWindow.innerWidth ) ).toBe( 1440 );
	await page.getByRole( 'button', { name: '100%' } ).click();
	await expect( page.getByRole( 'button', { name: '100%' } ) ).toHaveAttribute( 'aria-pressed', 'true' );
	expect( await page.locator( '#viewport' ).evaluate( ( element ) => element.scrollWidth ) ).toBeGreaterThan( 390 );
} );

test( 'every indexed story is covered by the review manifest', { tag: '@merge' }, async ( { request } ) => {
	const response = await request.get( '/index.json' );
	expect( response.ok() ).toBeTruthy();
	const { entries } = await response.json();
	expect( manifest.map( ( item ) => item.id ).sort() ).toEqual( Object.values( entries ).filter( ( entry ) => entry.type === 'story' ).map( ( entry ) => entry.id ).sort() );
} );

async function expectEndAlignedActions( actions ) {
	await expect( actions ).toHaveCSS( 'display', 'flex' );
	// Chromium can serialise flex-end as flow-end. Compare in the same engine.
	const end = await actions.evaluate( () => {
		const reference = document.createElement( 'div' );
		reference.style.cssText = 'position:fixed;display:flex;justify-content:flex-end';
		document.body.append( reference );
		const value = getComputedStyle( reference ).justifyContent;
		reference.remove();
		return value;
	} );
	await expect( actions ).toHaveCSS( 'justify-content', end );
	await expect.poll( () => actions.evaluate( ( row ) =>
		Math.abs( row.getBoundingClientRect().right - row.lastElementChild.getBoundingClientRect().right )
	) ).toBeLessThan( 1 );
}

test( 'shared frame header and canvas toolbar are interactive', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 1000, height: 620 } );
	await page.goto( '/iframe.html?id=patterns-workspace--canvas-tools&viewMode=story' );
	const frame = page.locator( '.pigment-preview-card' ).first();
	await expect( frame.locator( '.pigment-frame-bar' ) ).toHaveCSS( 'min-height', '38px' );
	await expect( page.locator( '.pigment-floating-tools' ) ).toHaveCSS( 'position', 'absolute' );
	const modes = page.getByRole( 'group', { name: 'Canvas mode' } );
	await expect( modes ).toHaveCSS( 'display', 'grid' );
	await expect( modes ).toHaveCSS( 'border-radius', '12px' );
	await expect( modes.locator( '.pigment-segment-indicator' ) ).toHaveCSS( 'border-radius', '10px' );
	await expect( page.getByRole( 'group', { name: 'Preview renderer' } ) ).toHaveCount( 0 );
	await frame.getByRole( 'button', { name: 'Edit frame' } ).click();
	const dialog = page.getByRole( 'dialog', { name: 'Edit frame' } );
	await dialog.getByText( 'Advanced', { exact: true } ).click();
	const renderer = dialog.getByRole( 'group', { name: 'Preview renderer' } );
	const editor = renderer.getByRole( 'button', { name: 'Editor', exact: true } );
	const frontend = renderer.getByRole( 'button', { name: 'Front end', exact: true } );
	await expect( editor ).toHaveAttribute( 'aria-pressed', 'true' );
	await expect( renderer ).toHaveCSS( 'display', 'grid' );
	const actions = dialog.locator( '.pigment-dialog-actions' );
	await expectEndAlignedActions( actions );
	await expect( actions.getByRole( 'button', { name: 'Cancel' } ) ).toHaveCSS( 'min-height', '32px' );
	await expect( actions.getByRole( 'button', { name: 'Save changes' } ) ).toHaveCSS( 'min-height', '32px' );
	await expect( renderer ).toHaveCSS( 'background-color', 'rgb(233, 233, 238)' );
	await expect( renderer ).toHaveCSS( 'background-image', /linear-gradient/ );
	await expect( editor ).toHaveCSS( 'min-height', '32px' );
	await expect( editor ).toHaveCSS( 'background-color', 'rgba(0, 0, 0, 0)' );
	await frontend.click();
	await expect( frontend ).toHaveAttribute( 'aria-pressed', 'true' );
	await expect( editor ).toHaveAttribute( 'aria-pressed', 'false' );
	await page.keyboard.press( 'Escape' );
	await frame.getByRole( 'button', { name: 'Edit frame' } ).click();
	await dialog.getByText( 'Advanced', { exact: true } ).click();
	await expect( editor ).toHaveAttribute( 'aria-pressed', 'true' );
	await frontend.focus();
	await page.keyboard.press( 'Enter' );
	await dialog.getByRole( 'button', { name: 'Save changes' } ).click();
	await frame.getByRole( 'button', { name: 'Edit frame' } ).click();
	await dialog.getByText( 'Advanced', { exact: true } ).click();
	await expect( frontend ).toHaveAttribute( 'aria-pressed', 'true' );
	await page.keyboard.press( 'Escape' );
	await page.getByRole( 'button', { name: 'Next frame' } ).click();
	await page.locator( '.pigment-preview-card' ).first().getByRole( 'button', { name: 'Edit frame' } ).click();
	await expect( renderer ).toHaveCount( 0 );
	await page.keyboard.press( 'Escape' );
	await page.getByRole( 'button', { name: 'Canvas', exact: true } ).click();
	const zoom = page.locator( '.pigment-zoom span' );
	const initial = parseInt( await zoom.innerText(), 10 );
	await page.getByRole( 'button', { name: 'Zoom out' } ).click();
	await expect( zoom ).toHaveText( Math.max( 1, initial - 10 ) + '%' );
	await page.getByRole( 'button', { name: 'Focus', exact: true } ).click();
	await expect( page.locator( '.pigment-preview-card' ) ).toHaveCount( 1 );
} );


async function expectCentredFocusFrame( stage ) {
	await expect.poll( async () => stage.evaluate( ( node ) => {
		const card = node.querySelector( '.pigment-preview-card' );
		if ( ! card ) {
			return false;
		}
		const { left } = node.getBoundingClientRect();
		const right = left + node.clientWidth;
		const bounds = card.getBoundingClientRect();
		return bounds.width > 0 && bounds.left >= left - 1 &&
			bounds.right <= right + 1 &&
			Math.abs( ( bounds.left + bounds.right - left - right ) / 2 ) <= 2;
	} ) ).toBe( true );
}

test( 'focus is initial on desktop and mobile and frames cycle in both directions', { tag: '@merge' }, async ( { page } ) => {
	for ( const [ width, height ] of [ [ 390, 844 ], [ 1000, 844 ], [ 852, 393 ] ] ) {
		await page.setViewportSize( { width, height } );
		await page.goto( '/iframe.html?id=patterns-workspace--canvas-tools&viewMode=story' );
		const stage = page.locator( '.pigment-stage' );
		const navigation = page.getByRole( 'group', { name: 'Frame navigation' } );
		await expect( stage ).toHaveClass( /is-focus/ );
		await expect( stage ).toHaveCSS( 'padding-bottom', '76px' );
		await expect( stage ).toHaveCSS( 'background-size', 'auto' );
		await expect( stage ).toHaveCSS( 'background-image', 'none' );
		await expect( stage ).toHaveCSS( 'background-color', 'rgb(240, 241, 244)' );
		await expect( stage.locator( '.pigment-board' ) ).toHaveCSS( 'justify-content', 'center' );
		await expect( stage.locator( '.pigment-preview-card' ) ).toHaveCount( 1 );
		await expect( stage.locator( '.pigment-frame-viewport' ) ).toHaveCSS( 'outline-width', '2px' );
		await expect( stage.locator( '.pigment-frame-viewport' ) ).toHaveCSS( 'outline-color', 'rgb(48, 48, 232)' );
		await expect( navigation ).toContainText( '1 / 2' );
		if ( width <= 900 ) {
			for ( const action of await navigation.getByRole( 'button' ).all() ) {
				expect( ( await action.boundingBox() ).width ).toBeGreaterThanOrEqual( 44 );
			}
		}
		await expectCentredFocusFrame( stage );
		await navigation.getByRole( 'button', { name: 'Previous frame' } ).click();
		await expect( navigation ).toContainText( '2 / 2' );
		await expect( stage.locator( '.pigment-frame-name' ) ).toHaveText( 'Home · mobile' );
		await expectCentredFocusFrame( stage );
		await navigation.getByRole( 'button', { name: 'Next frame' } ).click();
		await expect( navigation ).toContainText( '1 / 2' );
		await page.getByRole( 'button', { name: 'Canvas', exact: true } ).click();
		await expect( navigation ).toHaveCount( 0 );
		await expect( stage.locator( '.pigment-preview-card' ) ).toHaveCount( 2 );
		await page.getByRole( 'button', { name: 'Focus', exact: true } ).click();
		await expectCentredFocusFrame( stage );
	}
} );

test( 'mobile layer selection leaves the Layers panel open', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 390, height: 844 } );
	await page.goto( '/iframe.html?id=patterns-workspace--mobile&viewMode=story' );
	await page.locator( '.pigment-mobile-tabs' ).getByRole( 'button', { name: 'Layers', exact: true } ).click();
	const layers = page.locator( '.pigment-left' );
	await layers.getByRole( 'button', { name: 'Home · desktop', exact: true } ).click();
	await expect( layers ).toBeVisible();
	await expect( page.locator( '.pigment-inspector' ) ).toBeHidden();
	await layers.getByRole( 'button', { name: 'Expand frame: Home · desktop' } ).click();
	await layers.getByRole( 'button', { name: 'Hero', exact: true } ).click();
	await expect( layers ).toBeVisible();
	await expect( page.locator( '.pigment-inspector' ) ).toBeHidden();
	await page.locator( '.pigment-mobile-tabs' ).getByRole( 'button', { name: 'Inspect', exact: true } ).click();
	await expect( page.locator( '.pigment-inspector' ).getByRole( 'heading', { name: 'Hero', exact: true } ) ).toBeVisible();
} );


test( 'mobile Tokens shortcut shares the inspector and restores its previous target', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 390, height: 844 } );
	await page.goto( '/iframe.html?id=patterns-workspace--mobile&viewMode=story' );
	const tabs = page.locator( '.pigment-mobile-tabs' );
	const tokens = tabs.getByRole( 'button', { name: 'Tokens', exact: true } );
	const inspect = tabs.getByRole( 'button', { name: 'Inspect', exact: true } );
	const inspector = page.locator( '.pigment-inspector' );
	await tabs.getByRole( 'button', { name: 'Layers', exact: true } ).click();
	const layers = page.locator( '.pigment-left' );
	await layers.getByRole( 'button', { name: 'Expand frame: Home · desktop' } ).click();
	await layers.getByRole( 'button', { name: 'Hero', exact: true } ).click();
	await inspect.click();
	await expect( inspector.getByRole( 'heading', { name: 'Hero', exact: true } ) ).toBeVisible();
	await tokens.click();
	await expect( inspector.getByRole( 'heading', { name: 'Tokens', exact: true } ) ).toBeVisible();
	await expect( tokens ).toHaveAttribute( 'aria-pressed', 'true' );
	await expect( inspect ).toHaveAttribute( 'aria-pressed', 'false' );
	await expect( layers ).toBeHidden();
	await expect( page.locator( '.pigment-canvas' ) ).toBeVisible();
	await tokens.click();
	await expect( inspector ).toBeHidden();
	await tokens.click();
	await expect( inspector.getByRole( 'heading', { name: 'Tokens', exact: true } ) ).toBeVisible();
	await inspect.click();
	await expect( inspector.getByRole( 'heading', { name: 'Hero', exact: true } ) ).toBeVisible();
	await expect( inspect ).toHaveAttribute( 'aria-pressed', 'true' );
	await expect( tokens ).toHaveAttribute( 'aria-pressed', 'false' );
	for ( const button of await tabs.getByRole( 'button' ).all() ) {
		const bounds = await button.boundingBox();
		expect( bounds.width ).toBeGreaterThanOrEqual( 44 );
		expect( bounds.height ).toBeGreaterThanOrEqual( 44 );
	}
} );


test( 'Pigment keeps chrome flat and canvas content isolated', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 1440, height: 900 } );
	await page.goto( '/iframe.html?id=patterns-workspace--studio-properties&viewMode=story' );
	const left = page.locator( '.pigment-left' );
	const right = page.locator( '.pigment-inspector' );
	await expect( left ).toBeVisible();
	await expect( right ).toBeVisible();
	const app = page.locator( '.pigment-app' );
	await expect( app ).toHaveCSS( 'display', 'flex' );
	await expect( app ).toHaveCSS( 'flex-direction', 'column' );
	await expect( app ).toHaveCSS( 'min-width', '0px' );
	await expect( app ).toHaveCSS( 'font-size', '13px' );
	await expect( right.locator( '.pigment-property-search' ).first() ).toHaveCSS( 'padding-top', '12px' );
	await expect( page.locator( '.pigment-header .pigment-brand strong' ) ).toHaveCount( 0 );
	await expect( page.locator( 'svg.pigment-mark' ) ).toBeVisible();
	await expect( page.locator( 'svg.pigment-mark' ) ).toHaveCSS( 'color', 'rgb(48, 48, 232)' );
	const measures = await page.locator( '.pigment-layout' ).evaluate( ( el ) => {
		const l = el.querySelector( '.pigment-left' );
		const r = el.querySelector( '.pigment-inspector' );
		const canvas = el.querySelector( '.pigment-canvas' );
		return { canvas: getComputedStyle( canvas ).backgroundColor, radius: getComputedStyle( l ).borderRadius, gutter: canvas.getBoundingClientRect().left - l.getBoundingClientRect().right, content: getComputedStyle( el.querySelector( '.pigment-story-page' ) ).backgroundColor, control: getComputedStyle( l ).getPropertyValue( '--pigment-control-height' ).trim(), right: r.getBoundingClientRect().width };
	} );
	expect( measures.canvas ).toBe( 'rgb(240, 241, 244)' );
	expect( measures.radius ).toBe( '16px' );
	expect( measures.gutter ).toBeCloseTo( 8, 0 );
	expect( measures.content ).toBe( 'rgb(250, 248, 241)' );
	expect( measures.control ).toBe( '32px' );
	const header = page.locator( '.pigment-header' );
	await expect( header.getByRole( 'group', { name: 'Sidebars' } ) ).toHaveCount( 0 );
	const more = header.locator( '.pigment-design-switcher-toggle' );
	await more.click();
	await page.getByRole( 'button', { name: 'View options', exact: true } ).click();
	const toggles = page.getByRole( 'group', { name: 'Sidebars' } );
	const layers = toggles.getByRole( 'button', { name: 'Layers', exact: true } );
	const inspector = toggles.getByRole( 'button', { name: 'Inspector', exact: true } );
	await expect( page.locator( '.pigment-shell-tools' ) ).toHaveCount( 0 );
	await expect( layers ).toHaveAttribute( 'aria-pressed', 'true' );
	await layers.click();
	await expect( layers ).toHaveAttribute( 'aria-pressed', 'false' );
	await expect( left ).toBeHidden();
	await expect( right ).toBeVisible();
	await layers.click();
	await expect( left ).toBeVisible();
	await inspector.focus();
	await page.keyboard.press( 'Enter' );
	await expect( inspector ).toHaveAttribute( 'aria-pressed', 'false' );
	await expect( right ).toBeHidden();
	await page.keyboard.press( 'Enter' );
	await expect( inspector ).toHaveAttribute( 'aria-pressed', 'true' );
	await expect( right ).toBeVisible();
	await page.keyboard.press( 'Escape' );
	await page.getByRole( 'button', { name: 'Tokens', exact: true } ).click();
	await page.locator( '.pigment-inspector' ).getByRole( 'button', { name: 'Colours', exact: true } ).click();
	await page.getByRole( 'button', { name: /Ink/ } ).first().click();
	await expect( page.getByText( 'Source layers' ) ).toBeVisible();
} );


test( 'workspace panels share material while navigation preserves meaningful state indicators', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 1440, height: 900 } );
	await page.goto( '/iframe.html?id=patterns-workspace--studio-properties&viewMode=story' );
	const nav = page.locator( '.pigment-left' );
	const selected = nav.getByRole( 'button', { name: 'Global', exact: true } );
	const tokens = nav.getByRole( 'button', { name: 'Tokens', exact: true } );
	await expect( nav ).toHaveCSS( 'background-color', 'rgb(255, 255, 255)' );
	await expect( nav ).toHaveCSS( 'border-radius', '16px' );
	await expect( page.locator( '.pigment-inspector' ) ).toHaveCSS( 'border-radius', '16px' );
	await expect( page.locator( '.pigment-header' ) ).toHaveCSS( 'border-radius', '16px' );
	await expect( page.locator( '.pigment-header' ) ).toHaveCSS( 'margin-left', '8px' );
	await expect( selected ).toHaveCSS( 'background-color', 'rgb(231, 231, 235)' );
	await expect( selected ).toHaveCSS( 'color', 'rgb(16, 16, 20)' );
	await expect( selected ).toHaveCSS( 'border-left-width', '0px' );
	await tokens.hover();
	await expect( tokens ).toHaveCSS( 'background-color', 'rgb(238, 239, 242)' );
	await expect( tokens ).toHaveCSS( 'color', 'rgb(16, 16, 20)' );
	await tokens.focus();
	await expect( tokens ).toBeFocused();
	const designSystem = nav.getByRole( 'navigation', { name: 'Design system' } );
	await expect( designSystem.getByText( 'Foundations' ) ).toHaveCount( 0 );
	await expect( designSystem.getByRole( 'heading' ) ).toHaveCount( 0 );
	await expect( designSystem.getByRole( 'button' ) ).toHaveCount( 3 );
	const frames = nav.getByRole( 'region', { name: 'Frames' } );
	await expect( frames.getByRole( 'heading', { name: 'Frames', exact: true } ) ).toBeVisible();
	const add = frames.getByRole( 'button', { name: 'Add frame', exact: true } );
	await expect( add ).toBeVisible();
	await expect( add ).toHaveText( '' );
	await expect( add.locator( 'svg' ) ).toBeVisible();
	await expect( page.locator( '.pigment-floating-tools' ).getByRole( 'button', { name: 'Add frame', exact: true, includeHidden: true } ) ).toHaveCount( 0 );
	const marker = nav.getByRole( 'img', { name: 'Active preview' } );
	await expect( marker ).toHaveCount( 0 );
	await expect( page.locator( '.pigment-header' ) ).toHaveCSS( 'background-color', 'rgb(255, 255, 255)' );
	await expect( page.locator( '.pigment-inspector' ) ).toHaveCSS( 'background-color', 'rgb(255, 255, 255)' );
	const stage = page.locator( '.pigment-stage' );
	await expect( stage ).toHaveCSS( 'background-image', 'none' );
	await expect( stage ).toHaveCSS( 'background-color', 'rgb(240, 241, 244)' );
	await expect( page.locator( 'svg.pigment-mark path' ) ).toBeVisible();
	await expect( page.locator( '.pigment-floating-tools' ) ).toHaveCSS( 'border-radius', '16px' );
	await expect( page.locator( '.pigment-story-page' ).first() ).toHaveCSS( 'background-color', 'rgb(250, 248, 241)' );
	await nav.getByRole( 'button', { name: 'Home · mobile', exact: true } ).click();
	await expect( nav.locator( '.pigment-frame-layer' ).last().locator( '.pigment-layer-row' ) ).toHaveCSS( 'background-color', 'rgb(231, 231, 235)' );
	await tokens.click();
	await expect( tokens ).toHaveCSS( 'background-color', 'rgb(231, 231, 235)' );
	await expect( nav.locator( '.pigment-layer-row.is-active, .pigment-layer-row.contains-selection' ) ).toHaveCount( 0 );
} );

test( 'Pigment mobile sheets preserve canvas and touch targets', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 390, height: 844 } );
	await page.goto( '/iframe.html?id=patterns-workspace--mobile&viewMode=story' );
	await expect( page.locator( '.pigment-sidebar-toggles' ) ).toBeHidden();
	await expectCentredFocusFrame( page.locator( '.pigment-stage' ) );
	const tabs = page.locator( '.pigment-mobile-tabs' );
	await expect( tabs ).toHaveCSS( 'order', '1' );
	for ( const icon of await tabs.locator( '.pigment-chrome-icon' ).all() ) {
		await expect( icon ).toHaveCSS( 'fill', 'none' );
	}
	await expect( page.getByRole( 'button', { name: 'Next frame' } ).locator( '.pigment-chrome-icon' ) ).toHaveCSS( 'fill', 'none' );
	await expect( tabs.getByRole( 'button', { includeHidden: true } ) ).toHaveCount( 4 );
	await expect( tabs.getByRole( 'button', { name: 'Add frame', exact: true, includeHidden: true } ) ).toHaveCount( 0 );
	await expect( page.locator( '.pigment-floating-tools' ).getByRole( 'button', { name: 'Add frame', exact: true, includeHidden: true } ) ).toHaveCount( 0 );
	await tabs.getByRole( 'button', { name: 'Layers', exact: true } ).click();
	await expect( page.locator( '.pigment-left' ).getByRole( 'region', { name: 'Frames' } ).getByRole( 'button', { name: 'Add frame', exact: true } ) ).toBeVisible();
	const row = page.getByRole( 'button', { name: 'Global', exact: true } );
	await expect( row ).toBeVisible();
	expect( ( await row.boundingBox() ).height ).toBeGreaterThanOrEqual( 44 );
	await row.click();
	const inspector = page.locator( '.pigment-inspector' );
	await expect( inspector.getByRole( 'heading', { name: 'Global', exact: true } ) ).toBeVisible();
	const canvas = page.locator( '.pigment-canvas' );
	await expect( canvas ).toBeVisible();
	await expect( inspector ).toHaveCSS( 'position', 'absolute' );
	await expect( inspector ).toHaveCSS( 'border-top-left-radius', '16px' );
	const layout = page.locator( '.pigment-layout' );
	await expect.poll( async () => ( await inspector.boundingBox() ).height / ( await layout.boundingBox() ).height ).toBeGreaterThan( 0.99 );
	const initial = await inspector.boundingBox();
	const nextFrame = canvas.locator( 'button[aria-label="Next frame"]' );
	await expect( canvas ).toHaveAttribute( 'inert', '' );
	await nextFrame.focus();
	await expect( nextFrame ).not.toBeFocused();
	await inspector.getByRole( 'button', { name: 'Show canvas' } ).click();
	await expect.poll( async () => ( await inspector.boundingBox() ).height ).toBeLessThan( initial.height * 0.5 );
	await expect( canvas ).not.toHaveAttribute( 'inert', '' );
	await nextFrame.focus();
	await expect( nextFrame ).toBeFocused();
	await inspector.getByRole( 'button', { name: 'Half height' } ).focus();
	await page.keyboard.press( 'Enter' );
	await expect.poll( async () => ( await inspector.boundingBox() ).height / initial.height ).toBeGreaterThan( 0.5 );
	await inspector.getByRole( 'button', { name: 'Full height' } ).click();
	await expect( canvas ).toHaveAttribute( 'inert', '' );
	await page.setViewportSize( { width: 1440, height: 900 } );
	await expect( canvas ).not.toHaveAttribute( 'inert', '' );
	await expect( inspector.getByRole( 'button', { name: 'Show canvas', includeHidden: true } ) ).toBeHidden();
	await page.setViewportSize( { width: 390, height: 844 } );
	await expect( canvas ).toHaveAttribute( 'inert', '' );
	await inspector.getByRole( 'button', { name: 'Close panel', exact: true } ).click();
	await expect( inspector ).toBeHidden();
	await expect( canvas ).toBeVisible();
	await expect( page.locator( '.pigment-mobile-tabs' ).getByRole( 'button', { name: 'Canvas', exact: true } ) ).toBeFocused();
	await tabs.getByRole( 'button', { name: 'Inspect', exact: true } ).click();
	await expect.poll( async () => ( await inspector.boundingBox() ).height / ( await layout.boundingBox() ).height ).toBeGreaterThan( 0.99 );
} );

test( 'native dialog retains focus and can be dismissed', { tag: '@merge' }, async ( { page } ) => {
	await page.goto( '/iframe.html?id=foundations-interface-tokens--overlays&viewMode=story' );
	const trigger = page.getByRole( 'button', { name: 'Review publication' } );
	await trigger.click();
	await expect( page.getByRole( 'dialog' ) ).toBeVisible();
	await expect( page.getByRole( 'button', { name: 'Publish live' } ) ).toBeDisabled();
	await page.keyboard.press( 'Escape' );
	await expect( page.getByRole( 'dialog' ) ).toBeHidden();
	await expect( trigger ).toBeFocused();
} );

test( 'shared layer disclosure preserves selection and nested block opens inspector', async ( { page } ) => {
	await page.setViewportSize( { width: 1440, height: 900 } );
	await page.goto( '/iframe.html?id=patterns-workspace--studio-properties&viewMode=story' );
	const nav = page.locator( '.pigment-left' );
	const frame = nav.locator( '.pigment-frame-layer' ).first();
	await expect( frame.getByRole( 'button', { name: 'Expand frame: Home · desktop' } ) ).toHaveAttribute( 'aria-expanded', 'false' );
	await expect( frame.getByRole( 'button', { name: 'Heading', exact: true } ) ).toHaveCount( 0 );
	await expect( nav.getByRole( 'button', { name: 'Global', exact: true } ) ).toHaveAttribute( 'aria-pressed', 'true' );
	await frame.getByRole( 'button', { name: 'Expand frame: Home · desktop' } ).click();
	await expect( frame.getByRole( 'button', { name: 'Heading', exact: true } ) ).toHaveCount( 0 );
	await frame.locator( '.pigment-layer-tree li' ).filter( { has: page.getByRole( 'button', { name: 'Hero', exact: true } ) } ).getByRole( 'button', { name: 'Expand block: Hero' } ).click();
	const heading = frame.getByRole( 'button', { name: 'Heading', exact: true } );
	await heading.click();
	await expect( heading ).toHaveAttribute( 'aria-pressed', 'true' );
	await expect( page.locator( '.pigment-inspector' ).getByRole( 'heading', { name: 'Heading', exact: true } ) ).toBeVisible();
} );
test( 'layer row density is consistent with navigation and resists admin list margins', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 1440, height: 900 } );
	await page.goto( '/iframe.html?id=patterns-workspace--studio-properties&viewMode=story' );
	// Storybook does not load WordPress admin's global li margin.
	await page.addStyleTag( { content: 'li { margin-bottom: 6px; }' } );
	const nav = page.locator( '.pigment-left' );
	const frames = nav.locator( '.pigment-frame-layer' );
	const first = frames.first();
	const second = frames.last();
	const rows = frames.locator( '.pigment-layer-row' );
	const global = nav.getByRole( 'button', { name: 'Global', exact: true } );
	await expect( first ).toHaveCSS( 'margin-bottom', '0px' );
	await expect( rows.first() ).toHaveCSS( 'height', '32px' );
	await expect( rows.last() ).toHaveCSS( 'height', '32px' );
	await expect( global ).toHaveCSS( 'height', '32px' );
	const a = await rows.first().boundingBox();
	const b = await rows.last().boundingBox();
	expect( b.y - a.y - a.height ).toBeCloseTo( 2, 0 );
	await first.getByRole( 'button', { name: 'Expand frame: Home · desktop' } ).click();
	await expect( first.locator( '.pigment-layer-tree > li' ).first() ).toHaveCSS( 'margin-bottom', '0px' );
	await expect( first.getByRole( 'button', { name: 'Hero', exact: true } ) ).toHaveCSS( 'height', '32px' );
	await expect( second.getByRole( 'button', { name: 'Home · mobile', exact: true } ) ).toHaveCSS( 'height', '32px' );

	await page.setViewportSize( { width: 390, height: 844 } );
	await page.goto( '/iframe.html?id=patterns-workspace--mobile&viewMode=story' );
	await page.getByRole( 'button', { name: 'Layers', exact: true } ).click();
	const mobileFrame = page.locator( '.pigment-frame-layer' ).first();
	await expect( mobileFrame.locator( '.pigment-layer-name' ).first() ).toHaveCSS( 'min-height', '44px' );
	await expect( mobileFrame.locator( '.pigment-layer-toggle' ).first() ).toHaveCSS( 'min-width', '44px' );
	expect( ( await mobileFrame.locator( '.pigment-layer-row' ).first().boundingBox() ).height ).toBeGreaterThanOrEqual( 44 );
} );

test( 'frame selection and disclosure are independent and accessible', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 1440, height: 900 } );
	await page.goto( '/iframe.html?id=patterns-workspace--studio-properties&viewMode=story' );
	const nav = page.locator( '.pigment-left' );
	const frame = nav.locator( '.pigment-frame-layer' ).first();
	const row = frame.locator( '.pigment-layer-row' ).first();
	const select = frame.getByRole( 'button', { name: 'Home · desktop', exact: true } );
	const disclosure = frame.getByRole( 'button', { name: /^(Expand|Collapse) frame: Home · desktop$/ } );
	const childList = frame.locator( 'ul.pigment-layer-tree' ).first();
	await expect( disclosure ).toHaveAttribute( 'aria-controls', await childList.getAttribute( 'id' ) );
	await expect( childList ).toBeHidden();
	await expect( row ).toHaveCSS( 'display', 'flex' );
	await expect( disclosure ).toHaveCSS( 'width', '24px' );
	await expect( select ).toHaveCSS( 'min-height', '32px' );
	await expect( nav.locator( '.pigment-frame-list > li' ) ).toHaveCount( 2 );
	await select.click();
	await expect( select ).toHaveAttribute( 'aria-pressed', 'true' );
	await expect( row ).toHaveCSS( 'background-color', 'rgb(231, 231, 235)' );
	await expect( disclosure ).toHaveAttribute( 'aria-expanded', 'false' );
	await expect( page.locator( '.pigment-preview-card' ).first() ).toHaveClass( /is-selected/ );
	await nav.getByRole( 'button', { name: 'Global', exact: true } ).click();
	await page.locator( '.pigment-preview-card' ).first().locator( '.pigment-frame-name' ).click();
	await page.getByRole( 'dialog', { name: 'Choose preview content' } ).getByRole( 'button', { name: 'Cancel' } ).click();
	await expect( select ).toHaveAttribute( 'aria-pressed', 'true' );
	await expect( row ).toHaveCSS( 'background-color', 'rgb(231, 231, 235)' );
	await expect( disclosure ).toHaveAttribute( 'aria-expanded', 'false' );
	await disclosure.focus();
	await page.keyboard.press( 'Enter' );
	await expect( disclosure ).toHaveAttribute( 'aria-expanded', 'true' );
	await expect( childList ).toBeVisible();
	await expect( select ).toHaveAttribute( 'aria-pressed', 'true' );
	await page.keyboard.press( 'Space' );
	await expect( childList ).toBeHidden();
	await page.locator( '.pigment-story-page h2' ).first().click();
	await expect( disclosure ).toHaveAttribute( 'aria-expanded', 'false' );
	await expect( select ).toHaveAttribute( 'aria-pressed', 'false' );
	await expect( select ).toHaveAccessibleDescription( 'Contains the selected element' );
	await expect( row ).toHaveCSS( 'background-color', 'rgb(231, 231, 235)' );
	await disclosure.click();
	await frame.getByRole( 'button', { name: 'Expand block: Hero' } ).click();
	await expect( frame.getByRole( 'button', { name: 'Heading', exact: true } ) ).toHaveAttribute( 'aria-pressed', 'true' );
	const leaf = nav.locator( '.pigment-frame-layer' ).last();
	await expect( leaf.locator( '[aria-expanded]' ) ).toHaveCount( 0 );
	await expect( leaf.getByRole( 'button', { name: 'Home · mobile', exact: true } ) ).toBeVisible();
	await expect( nav.getByRole( 'img', { name: 'Active preview' } ) ).toHaveCount( 0 );
} );

test( 'global tabs and inspector disclosures reset on navigation', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 1440, height: 900 } );
	await page.goto( '/iframe.html?id=patterns-workspace--studio-properties&viewMode=story' );
	const inspector = page.locator( '.pigment-inspector' );
	const nav = page.locator( '.pigment-design-system' );
	const styles = inspector.getByRole( 'button', { name: 'Styles', exact: true } );
	const settings = inspector.getByRole( 'button', { name: 'Settings', exact: true } );
	const typography = inspector.getByRole( 'button', { name: 'Typography', exact: true } );
	await expect( styles ).toHaveAttribute( 'aria-pressed', 'true' );
	await expect( typography ).toHaveAttribute( 'aria-expanded', 'false' );
	await typography.click();
	await expect( typography ).toHaveAttribute( 'aria-expanded', 'true' );
	await settings.click();
	await expect( nav.getByRole( 'button', { name: 'Global', exact: true } ) ).toHaveAttribute( 'aria-pressed', 'true' );
	await expect( settings ).toHaveAttribute( 'aria-pressed', 'true' );
	await expect( typography ).toHaveAttribute( 'aria-expanded', 'false' );
	await styles.click();
	await expect( typography ).toHaveAttribute( 'aria-expanded', 'false' );
	await typography.click();
	await nav.getByRole( 'button', { name: 'Tokens', exact: true } ).click();
	await expect( inspector.getByRole( 'button', { name: 'Colours', exact: true } ) ).toHaveAttribute( 'aria-expanded', 'false' );
	await nav.getByRole( 'button', { name: 'Global', exact: true } ).click();
	await expect( typography ).toHaveAttribute( 'aria-expanded', 'false' );
	await page.locator( '.pigment-story-page h2' ).first().click();
	await expect( page.locator( '.pigment-left' ).getByRole( 'button', { name: 'Heading', exact: true } ) ).toHaveCount( 0 );
	await expect( page.getByRole( 'button', { name: 'Expand frame: Home · desktop' } ) ).toHaveAttribute( 'aria-expanded', 'false' );
	await expect( styles ).toHaveAttribute( 'aria-pressed', 'true' );
	await expect( typography ).toHaveAttribute( 'aria-expanded', 'false' );
	await settings.click();
	await expect( settings ).toHaveAttribute( 'aria-pressed', 'true' );
} );

test( 'expanded inspector maintains labelled disclosure and field hierarchy', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 1440, height: 900 } );
	await page.goto( '/iframe.html?id=patterns-workspace--expanded-inspector&viewMode=story' );
	const inspector = page.locator( '.pigment-inspector' );
	const colour = inspector.getByRole( 'button', { name: 'Colour', exact: true } );
	await expect( colour ).toHaveAttribute( 'aria-expanded', 'true' );
	await expect( colour.locator( '.pigment-section-title .pigment-chrome-icon' ) ).toHaveAttribute( 'aria-hidden', 'true' );
	await expect( colour ).toHaveCSS( 'font-size', '14px' );
	await expect( colour ).toHaveCSS( 'font-weight', '600' );
	await expect( inspector.getByText( 'Essentials', { exact: true } ) ).toHaveCount( 0 );
	await expect( inspector.getByText( 'Layout and effects', { exact: true } ) ).toHaveCount( 0 );
	await expect( inspector.getByText( 'Advanced', { exact: true } ) ).toHaveCount( 0 );
	await expect( colour.locator( '.pigment-section-title' ) ).toBeVisible();
	await expect( inspector.locator( '.pigment-disclosure-section' ).first() ).toHaveClass( /is-opened/ );
	await colour.focus();
	await page.keyboard.press( 'Enter' );
	await expect( colour ).toHaveAttribute( 'aria-expanded', 'false' );
	await page.keyboard.press( 'Enter' );
	await expect( colour ).toHaveAttribute( 'aria-expanded', 'true' );
} );

test( 'additional CSS edits the current design override', { tag: '@merge' }, async ( { page }, info ) => {
	for ( const width of [ 1000, 390 ] ) {
		await page.setViewportSize( { width, height: 844 } );
		await page.goto( '/iframe.html?id=patterns-workspace--expanded-inspector&viewMode=story' );
		if ( width === 390 ) {
			await page.locator( '.pigment-mobile-tabs' ).getByRole( 'button', { name: 'Inspect' } ).click();
		}
		const inspector = page.locator( '.pigment-inspector' );
		await inspector.getByRole( 'button', { name: 'Additional CSS', exact: true } ).click();
		const css = inspector.getByRole( 'textbox', { name: 'CSS', exact: true } );
		await expect( css ).toHaveValue( '' );
		await css.fill( '/* Design CSS */\nbody { color: red; }' );
		await css.scrollIntoViewIfNeeded();
		await page.screenshot( { path: info.outputPath( `additional-css-${ width }.png` ), animations: 'disabled' } );
		await inspector.getByRole( 'button', { name: 'Design overrides (JSON)', exact: true } ).click();
		const overrides = inspector.getByRole( 'textbox', { name: 'Overrides only' } );
		expect( JSON.parse( await overrides.inputValue() ).css ).toBe( await css.inputValue() );
		await css.fill( '' );
		await expect.poll( async () => JSON.parse( await overrides.inputValue() ).css ).toBeUndefined();
	}
} );

test( 'property source distinguishes unset, inherited and override and can reset', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 1440, height: 900 } );
	await page.goto( '/iframe.html?id=patterns-workspace--studio-properties&viewMode=story' );
	const inspector = page.locator( '.pigment-inspector' );
	await inspector.getByRole( 'button', { name: 'Typography', exact: true } ).click();
	const size = inspector.locator( '.pigment-field' ).filter( { has: page.getByText( 'Font Size', { exact: true } ) } ).first();
	await expect( size.getByText( 'Inherited', { exact: true } ) ).toBeVisible();
	await size.getByRole( 'button', { name: 'Custom value…' } ).click();
	await size.getByRole( 'spinbutton' ).fill( '24' );
	await size.getByRole( 'button', { name: 'Apply value' } ).click();
	await expect( size ).toHaveAttribute( 'data-source', 'override' );
	await expect( size.locator( '.pigment-property-source' ) ).toHaveCount( 0 );
	await expect( size ).toHaveCSS( 'padding-top', '8px' );
	await expect( size.locator( '.pigment-field-heading' ) ).toHaveCSS( 'display', 'flex' );
	await size.getByRole( 'button', { name: 'Style sources: Font Size' } ).click();
	await expect( size ).toHaveAttribute( 'data-source', 'override' );
	await page.getByRole( 'button', { name: 'Reset to inherited value' } ).click();
	await expect( size.getByText( 'Inherited', { exact: true } ) ).toBeVisible();
	await size.getByRole( 'button', { name: 'Custom value…' } ).click();
	await expect( size.getByRole( 'spinbutton' ) ).toHaveValue( '16' );
	await expect( inspector.locator( '.pigment-property-source.is-unset' ).first() ).toBeVisible();
	await expect( inspector.locator( '.pigment-property-source.is-unset' ).first() ).toHaveText( 'No override' );
} );

test( 'Pigment button colours remain legible at rest, hover and keyboard focus', { tag: '@merge' }, async ( { page } ) => {
	await page.goto( '/iframe.html?id=foundations-interface-tokens--controls&viewMode=story' );
	const button = ( name ) => page.getByRole( 'button', { name, exact: true } );
	const assertColours = async ( locator, foreground, background ) => {
		await expect( locator ).toHaveCSS( 'color', foreground );
		await expect( locator ).toHaveCSS( 'background-color', background );
	};
	const primary = button( 'Publish' );
	const secondary = button( 'Save draft' );
	const selected = button( 'Selected row' );
	await assertColours( primary, 'rgb(255, 255, 255)', 'rgb(23, 23, 27)' );
	await expect( primary ).toHaveCSS( 'background-image', /linear-gradient/ );
	await expect( primary ).toHaveCSS( 'border-radius', '10px' );
	await primary.hover();
	await assertColours( primary, 'rgb(255, 255, 255)', 'rgb(48, 48, 54)' );
	await page.mouse.move( 0, 0 );
	await primary.focus();
	await assertColours( primary, 'rgb(255, 255, 255)', 'rgb(23, 23, 27)' );
	await secondary.hover();
	await assertColours( secondary, 'rgb(16, 16, 20)', 'rgb(238, 239, 242)' );
	await selected.hover();
	await assertColours( selected, 'rgb(23, 23, 27)', 'rgb(222, 222, 227)' );
	await selected.click();
	await expect( selected ).toHaveAttribute( 'aria-pressed', 'false' );
	await assertColours( selected, 'rgb(16, 16, 20)', 'rgb(238, 239, 242)' );
	await expect( button( 'Disabled' ) ).toBeDisabled();
	await expect( button( 'Disabled' ) ).toHaveCSS( 'background-image', 'none' );
} );

test( 'signature fields and native toggle keep material and keyboard semantics', { tag: '@merge' }, async ( { page } ) => {
	await page.emulateMedia( { reducedMotion: 'reduce' } );
	await page.goto( '/iframe.html?id=primitives-controls--inputs&viewMode=story' );
	const input = page.getByRole( 'textbox', { name: 'Text', exact: true } );
	await expect( input ).toHaveCSS( 'background-color', 'rgb(244, 244, 247)' );
	const disabled = page.getByRole( 'textbox', { name: 'Disabled', exact: true } );
	await expect( disabled ).toBeDisabled();
	await expect( disabled ).toHaveCSS( 'background-color', 'rgb(238, 239, 242)' );
	await expect( disabled ).toHaveCSS( 'cursor', 'not-allowed' );
	await input.focus();
	await expect( input ).toHaveCSS( 'background-color', 'rgb(255, 255, 255)' );
	const toggle = page.getByLabel( 'Enabled', { exact: true } );
	const track = page.locator( '.components-form-toggle__track' ).first();
	const thumb = page.locator( '.components-form-toggle__thumb' ).first();
	await expect( toggle ).toBeChecked();
	await expect( track ).toHaveCSS( 'width', '42px' );
	await expect( track ).toHaveCSS( 'height', '24px' );
	await expect( track ).toHaveCSS( 'background-color', 'rgb(23, 23, 27)' );
	await expect( thumb ).toHaveCSS( 'width', '18px' );
	await toggle.focus();
	await page.keyboard.press( 'Space' );
	await expect( toggle ).not.toBeChecked();
	await expect( track ).toHaveCSS( 'background-color', 'rgb(233, 233, 238)' );
	await page.keyboard.press( 'Space' );
	await expect( toggle ).toBeChecked();
} );

test( 'colour field preserves references and separates custom edits from token definitions', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 1100, height: 1100 } );
	await page.goto( '/iframe.html?id=foundations-interface-tokens--colour-fields&viewMode=story' );
	const trigger = page.getByRole( 'button', { name: 'Text colour', exact: true } );
	await expect( trigger ).toContainText( 'Linked token' );
	await trigger.click();
	const chooser = page.getByRole( 'dialog', { name: 'Text colour' } );
	await chooser.getByRole( 'searchbox', { name: 'Search colour tokens' } ).fill( 'moss' );
	await expect( chooser.locator( '.pigment-colour-option' ) ).toHaveCount( 2 );
	await expect( chooser.locator( '.pigment-colour-groups' ) ).toHaveCSS( 'overflow-y', 'auto' );
	for ( const options of await chooser.locator( '.pigment-colour-options' ).all() ) {
		await expect( options ).toHaveCSS( 'overflow-y', 'visible' );
	}
	await chooser.getByRole( 'button', { name: /Moss alternative/ } ).click();
	await expect( page.getByTestId( 'text-value' ) ).toHaveText( 'var:preset|color|moss-alt' );
	await expect( trigger ).toContainText( 'Moss alternative' );
	await trigger.click();
	await chooser.getByRole( 'button', { name: 'Custom', exact: true } ).click();
	await expect( chooser.getByRole( 'textbox', { name: 'CSS colour', exact: true } ) ).toHaveCount( 0 );
	const picker = chooser.locator( '.pigment-colour-picker' );
	await expect( picker ).toHaveCSS( 'justify-content', 'center' );
	await expect.poll( () => picker.evaluate( ( node ) => {
		const outer = node.getBoundingClientRect();
		const inner = node.firstElementChild.getBoundingClientRect();
		return Math.abs( ( inner.left + inner.right - outer.left - outer.right ) / 2 );
	} ) ).toBeLessThanOrEqual( 1 );
	await chooser.getByRole( 'button', { name: 'Enter CSS colour' } ).click();
	const customCss = chooser.getByRole( 'textbox', { name: 'CSS colour', exact: true } );
	await expect( customCss ).toHaveValue( '#44644a' );
	await customCss.fill( 'not-a-colour' );
	await expect( customCss ).toHaveAttribute( 'aria-invalid', 'true' );
	await expect( customCss ).toHaveAccessibleErrorMessage( 'Enter a valid CSS colour or choose a token.' );
	await customCss.fill( '#aabbcc80' );
	await expect( customCss ).not.toHaveAttribute( 'aria-invalid', 'true' );
	await expect( page.getByTestId( 'text-value' ) ).toHaveText( 'var:preset|color|moss-alt' );
	await chooser.getByRole( 'button', { name: 'Apply colour' } ).click();
	await expect( page.getByTestId( 'text-value' ) ).toHaveText( '#aabbcc80' );
	await expect( trigger ).toContainText( 'Custom colour' );
	await expect( page.getByRole( 'button', { name: 'Missing colour' } ) ).toContainText( 'Missing token' );
	const literal = page.locator( '.pigment-colour-inline' );
	await expect( literal.locator( 'legend' ) ).toHaveCSS( 'clip-path', 'none' );
	await expect( literal.getByRole( 'button', { name: 'Tokens', exact: true } ) ).toHaveCount( 0 );
	await literal.getByRole( 'button', { name: 'Enter CSS colour' } ).click();
	const literalCss = literal.getByRole( 'textbox', { name: 'CSS colour', exact: true } );
	await literalCss.fill( 'var(--wp--preset--color--ink)' );
	await expect( literalCss ).toHaveAttribute( 'aria-invalid', 'true' );
	await expect( literalCss ).toHaveAccessibleErrorMessage( 'Enter a colour without a token reference.' );
	await expect( literal.getByRole( 'button', { name: 'Apply colour' } ) ).toBeDisabled();
} );

test( 'mobile colour field uses a dialog and selects a token', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 390, height: 844 } );
	await page.goto( '/iframe.html?id=foundations-interface-tokens--colour-fields&viewMode=story' );
	const trigger = page.getByRole( 'button', { name: 'Border colour', exact: true } );
	await expect( trigger ).toHaveText( 'Choose colour' );
	await expect( trigger ).toHaveAccessibleDescription( 'Choose colour' );
	await expect( trigger ).toHaveCSS( 'min-height', '44px' );
	await expect( trigger.locator( '.pigment-colour-swatch' ) ).toHaveCSS( 'width', '28px' );
	await trigger.click();
	const dialog = page.getByRole( 'dialog', { name: 'Border colour' } );
	await expect( dialog ).toBeVisible();
	await expect( dialog.locator( '.pigment-colour-chooser' ) ).toHaveCSS( 'display', 'grid' );
	await dialog.getByRole( 'button', { name: /Paper/ } ).click();
	await expect( page.getByTestId( 'border-value' ) ).toHaveText( 'var:preset|color|paper' );
	await expect( dialog ).toBeHidden();
} );

test( 'inline colour definitions keep their accessible name without repeating the property label', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 1000, height: 900 } );
	await page.goto( '/iframe.html?id=property-fields-colour--definition&viewMode=story' );
	const literal = page.getByRole( 'group', { name: 'Token value', exact: true } );
	await expect( literal ).toBeVisible();
	await expect( literal.locator( 'legend' ) ).toHaveCSS( 'clip-path', 'inset(50%)' );
	await literal.getByRole( 'button', { name: 'Enter CSS colour' } ).click();
	await expect( literal.getByRole( 'textbox', { name: 'CSS colour', exact: true } ) ).toHaveValue( '#44644a' );
	await expect( literal.getByRole( 'button', { name: 'Apply colour' } ) ).toHaveCSS( 'justify-content', 'center' );
} );

test( 'capture opened desktop and mobile colour overlays for visual review', async ( { page }, info ) => {
	for ( const [ name, width, height ] of [ [ 'desktop', 1100, 1100 ], [ 'mobile', 390, 844 ] ] ) {
		await page.setViewportSize( { width, height } );
		await page.goto( '/iframe.html?id=foundations-interface-tokens--colour-fields&viewMode=story' );
		await page.getByRole( 'button', { name: 'Text colour', exact: true } ).click();
		const dialog = page.getByRole( 'dialog', { name: 'Text colour' } );
		await expect( dialog.getByRole( 'searchbox', { name: 'Search colour tokens' } ) ).toBeVisible();
		await page.evaluate( () => document.fonts.ready );
		await page.screenshot( { path: info.outputPath( name + '-colour-tokens.png' ), animations: 'disabled' } );
		await dialog.getByRole( 'button', { name: 'Custom', exact: true } ).click();
		await expect( dialog.getByRole( 'button', { name: 'Apply colour' } ) ).toBeVisible();
		await page.screenshot( { path: info.outputPath( name + '-colour-custom.png' ), animations: 'disabled' } );
	}
} );

test( 'global styles inspector uses the shared colour picker and native reset', async ( { page } ) => {
	await page.setViewportSize( { width: 1440, height: 900 } );
	await page.goto( '/iframe.html?id=patterns-workspace--studio-properties&viewMode=story' );
	const inspector = page.locator( '.pigment-inspector' );
	await expect( inspector.locator( '.pigment-disclosure-section > .pigment-disclosure-trigger' ).first() ).toHaveText( 'Colour' );
	await inspector.getByRole( 'button', { name: 'Colour', exact: true } ).click();
	const addGradient = inspector.getByRole( 'button', { name: 'Add gradient' } );
	await addGradient.click();
	await inspector.getByRole( 'button', { name: 'Cancel gradient' } ).click();
	await expect( addGradient ).toBeVisible();
	const field = inspector.locator( '.pigment-field' ).filter( { has: page.getByRole( 'button', { name: 'Text', exact: true } ) } );
	await field.getByRole( 'button', { name: 'Text', exact: true } ).click();
	const dialog = page.getByRole( 'dialog', { name: 'Text' } );
	await dialog.getByRole( 'button', { name: 'Tokens', exact: true } ).click();
	await dialog.getByRole( 'button', { name: /Moss/ } ).click();
	await expect( field ).toHaveAttribute( 'data-source', 'override' );
	await expect( field.getByRole( 'button', { name: 'Text', exact: true } ) ).toContainText( 'Moss' );
	await field.getByRole( 'button', { name: 'Style sources: Text', exact: true } ).click();
	await page.getByRole( 'button', { name: 'Reset to inherited value' } ).click();
	await expect( field.getByText( 'Inherited', { exact: true } ) ).toBeVisible();
} );

test( 'shared fields select native presets and edit corners and dimensions deliberately', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 1000, height: 1200 } );
	await page.goto( '/iframe.html?id=foundations-interface-tokens--value-fields&viewMode=story' );
	const radius = page.locator( 'section' ).filter( { has: page.getByRole( 'heading', { name: 'Border radius', exact: true } ) } );
	await radius.getByRole( 'combobox', { name: 'Radius', exact: true } ).selectOption( 'var:preset|border-radius|rounded' );
	await expect( page.getByTestId( 'radius-value' ) ).toHaveText( '"var:preset|border-radius|rounded"' );
	await radius.getByRole( 'button', { name: 'Custom value…' } ).click();
	await expect( radius.getByRole( 'spinbutton', { name: 'Radius', exact: true } ) ).toHaveValue( '24' );
	await radius.getByRole( 'spinbutton', { name: 'Radius', exact: true } ).fill( '12' );
	await radius.getByRole( 'button', { name: 'Apply value' } ).click();
	await expect( page.getByTestId( 'radius-value' ) ).toHaveText( '"12px"' );
	await radius.getByRole( 'button', { name: 'Corners' } ).click();
	await radius.getByRole( 'combobox', { name: 'Top left' } ).selectOption( 'var:preset|border-radius|soft' );
	await expect( page.getByTestId( 'radius-value' ) ).toHaveText( '{"topLeft":"var:preset|border-radius|soft","topRight":"12px","bottomRight":"12px","bottomLeft":"12px"}' );
	await page.getByRole( 'radio', { name: 'Heading', exact: true } ).click();
	await expect( page.getByTestId( 'size-value' ) ).toHaveText( 'var:preset|font-size|heading' );
} );

test( 'native font presets use the inspector palette and one visible label', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 1000, height: 900 } );
	await page.goto( '/iframe.html?id=property-fields-typography--font-size&viewMode=story' );
	const group = page.getByRole( 'radiogroup', { name: 'Font size' } );
	const body = group.getByRole( 'radio', { name: 'Body', exact: true } );
	const large = group.getByRole( 'radio', { name: 'Large', exact: true } );
	await expect( group ).toBeVisible();
	await expect( page.locator( '.components-font-size-picker__header' ) ).toHaveCSS( 'clip-path', 'inset(50%)' );
	await expect( body ).toHaveAttribute( 'aria-checked', 'true' );
	await expect( body ).toHaveCSS( 'color', 'rgb(23, 23, 27)' );
	await expect.poll( () => group.evaluate( ( node ) => getComputedStyle( node, '::before' ).backgroundColor ) ).toBe( 'rgb(231, 231, 235)' );
	await large.click();
	await expect( large ).toHaveAttribute( 'aria-checked', 'true' );
	await expect( page.getByTestId( 'catalogue-value' ) ).toHaveText( '"var:preset|font-size|large"' );
	await page.setViewportSize( { width: 390, height: 844 } );
	await expect( large ).toHaveCSS( 'min-height', '44px' );
} );

test( 'numeric property controls keep accessible names and unclipped units', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 1000, height: 900 } );
	await page.goto( '/iframe.html?id=property-fields-typography--line-height&viewMode=story' );
	const field = page.locator( '.pigment-field' );
	const number = field.getByRole( 'spinbutton', { name: 'Line height', exact: true } );
	const units = field.getByRole( 'combobox', { name: 'Select unit' } );
	await expect( number ).toHaveValue( '1.5' );
	await expect( units ).toHaveValue( '' );
	await expect( units ).toHaveCSS( 'min-width', '64px' );
	const label = field.locator( 'label' ).filter( { hasText: /^Line height$/ } );
	expect( ( await label.boundingBox() ).width ).toBeLessThanOrEqual( 1 );
	await number.fill( '1.8' );
	await expect( page.getByTestId( 'catalogue-value' ) ).toHaveText( '"1.5"' );
	await field.getByRole( 'button', { name: 'Apply value' } ).click();
	await expect( page.getByTestId( 'catalogue-value' ) ).toHaveText( '"1.8"' );

	await page.goto( '/iframe.html?id=property-fields-spacing--linked&viewMode=story' );
	const apply = page.getByRole( 'button', { name: 'Apply value', exact: true } );
	await expect( apply ).toBeDisabled();
	await expect( apply ).toHaveCSS( 'justify-content', 'center' );
} );

test( 'preset controls appear only when actual tokens exist', async ( { page } ) => {
	await page.setViewportSize( { width: 1000, height: 1200 } );
	await page.goto( '/iframe.html?id=foundations-interface-tokens--value-fields&viewMode=story' );
	const withTokens = page.locator( 'section' ).filter( { has: page.getByRole( 'heading', { name: 'Border radius', exact: true } ) } );
	const select = withTokens.getByRole( 'combobox', { name: 'Radius', exact: true } );
	await expect( select.locator( 'option' ) ).toHaveCount( 4 );
	await expect( select.locator( 'option[value="4px"]' ) ).toHaveCount( 0 );
	const without = page.locator( 'section' ).filter( { has: page.getByRole( 'heading', { name: 'Radius without tokens' } ) } );
	await without.getByRole( 'button', { name: 'Advanced box values' } ).click();
	await expect( without.getByRole( 'combobox', { name: 'Plain radius', exact: true } ) ).toHaveCount( 0 );
	await expect( without.getByRole( 'button', { name: 'Custom value…' } ) ).toHaveCount( 0 );
	await expect( without.getByRole( 'slider', { name: 'Corner radius (px)' } ) ).toBeVisible();
	await without.getByRole( 'spinbutton', { name: 'Plain radius' } ).fill( '18' );
	await without.getByRole( 'button', { name: 'Apply value' } ).click();
	await expect( page.getByTestId( 'plain-radius-value' ) ).toHaveText( '"18px"' );
	await page.getByRole( 'button', { name: 'Plain colour', exact: true } ).click();
	const colour = page.getByRole( 'dialog', { name: 'Plain colour' } );
	await expect( colour.getByRole( 'button', { name: 'Tokens', exact: true } ) ).toHaveCount( 0 );
	await colour.getByRole( 'button', { name: 'Enter CSS colour' } ).click();
	await expect( colour.getByRole( 'textbox', { name: 'CSS colour', exact: true } ) ).toBeVisible();
	await page.keyboard.press( 'Escape' );
	await expect( page.getByRole( 'combobox', { name: 'Alignment', exact: true } ) ).toBeVisible();
} );

test( 'numeric fields, visual choices and media selection preserve explicit application', async ( { page } ) => {
	await page.setViewportSize( { width: 1000, height: 1200 } );
	await page.goto( '/iframe.html?id=foundations-interface-tokens--value-fields&viewMode=story' );
	const plain = page.locator( 'section' ).filter( { has: page.getByRole( 'heading', { name: 'Radius without tokens' } ) } );
	await plain.getByRole( 'button', { name: 'Advanced box values' } ).click();
	await plain.getByRole( 'button', { name: 'Enter CSS expression…' } ).click();
	await plain.getByRole( 'textbox', { name: 'Plain radius' } ).fill( 'clamp(4px, 2vw, 24px)' );
	await expect( page.getByTestId( 'plain-radius-value' ) ).toHaveText( '"12px"' );
	await plain.getByRole( 'button', { name: 'Apply value' } ).click();
	await expect( page.getByTestId( 'plain-radius-value' ) ).toHaveText( '"clamp(4px, 2vw, 24px)"' );
	await page.getByRole( 'group', { name: 'Alignment', exact: true } ).getByRole( 'button', { name: 'Right', exact: true } ).click();
	await expect( page.getByTestId( 'align-value' ) ).toHaveText( 'right' );
	await page.getByRole( 'grid', { name: 'Position', exact: true } ).getByRole( 'gridcell', { name: 'bottom right', exact: true } ).click();
	await expect( page.getByTestId( 'position-value' ) ).toHaveText( 'right bottom' );
	await page.getByRole( 'button', { name: 'Choose from media library' } ).click();
	await expect( page.getByTestId( 'image-value' ) ).toHaveText( '/initial.jpg' );
	await page.getByRole( 'button', { name: 'Apply image' } ).click();
	await expect( page.getByTestId( 'image-value' ) ).toHaveText( '/selected.jpg' );
} );

test( 'shadow picker preserves existing literals and stores native references', { tag: '@merge' }, async ( { page }, info ) => {
	await page.setViewportSize( { width: 390, height: 844 } );
	await page.goto( '/iframe.html?id=property-fields-background-and-effects--shadow-picker&viewMode=story' );
	const picker = page.getByRole( 'combobox', { name: 'Box shadow' } );
	await expect( picker ).toHaveValue( '0 4px 12px #0003, 0 2px 4px #0002' );
	await expect( page.getByRole( 'button', { name: 'Custom value…' } ) ).toHaveCount( 0 );
	await picker.selectOption( 'var:preset|shadow|soft' );
	await expect( page.getByTestId( 'catalogue-value' ) ).toHaveText( '"var:preset|shadow|soft"' );
	await page.screenshot( { path: info.outputPath( 'mobile-shadow-picker.png' ), animations: 'disabled' } );
	await page.goto( '/iframe.html?id=property-fields-background-and-effects--text-shadow&viewMode=story' );
	await expect( page.getByText( '1px 2px 4px #0003', { exact: true } ) ).toBeVisible();
	await expect( page.getByRole( 'combobox', { name: 'Text shadow' } ) ).toHaveCount( 0 );

	await page.setViewportSize( { width: 1100, height: 844 } );
	await page.goto( '/iframe.html?id=patterns-workspace--desktop&viewMode=story' );
	const inspector = page.locator( '.pigment-inspector' );
	await inspector.getByRole( 'button', { name: 'Shadows', exact: true } ).click();
	await inspector.getByRole( 'button', { name: 'Add token', exact: true } ).click();
	const create = page.getByRole( 'dialog', { name: 'Add token' } );
	await create.getByRole( 'textbox', { name: 'Name', exact: true } ).fill( 'Soft edge' );
	await create.getByRole( 'button', { name: 'Create token', exact: true } ).click();
	await expect( page.getByRole( 'button', { name: 'Edit shadow layers…' } ) ).toBeVisible();
	await page.getByRole( 'button', { name: 'Close token editor' } ).click();
	await page.locator( '.pigment-left' ).getByRole( 'button', { name: 'Global', exact: true } ).click();
	await inspector.getByRole( 'button', { name: 'Other styles', exact: true } ).click();
	const shadow = inspector.getByRole( 'combobox', { name: 'Shadow', exact: true } );
	await shadow.selectOption( 'var:preset|shadow|soft-edge' );
	await expect( shadow ).toHaveValue( 'var:preset|shadow|soft-edge' );
	await shadow.scrollIntoViewIfNeeded();
	await page.screenshot( { path: info.outputPath( 'desktop-shadow-picker.png' ), animations: 'disabled' } );
	await expect( inspector.getByRole( 'button', { name: 'Edit shadow layers…' } ) ).toHaveCount( 0 );
} );

test( 'shadow layers retain commas inside CSS functions and apply together', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 1000, height: 1200 } );
	await page.goto( '/iframe.html?id=foundations-interface-tokens--value-fields&viewMode=story' );
	const shadow = page.locator( 'section' ).filter( { has: page.getByRole( 'heading', { name: 'Shadow', exact: true } ) } );
	await shadow.getByRole( 'button', { name: 'Custom value…' } ).click();
	await shadow.getByRole( 'textbox', { name: 'Shadow', exact: true } ).fill( '0 2px 4px rgba(0, 0, 0, 0.2)' );
	await shadow.getByRole( 'button', { name: 'Edit shadow layers…' } ).click();
	await expect( shadow.getByRole( 'textbox', { name: 'Shadow layer 1' } ) ).toHaveValue( '0 2px 4px rgba(0, 0, 0, 0.2)' );
	await expect( shadow.locator( '.pigment-shadow-layers' ) ).toHaveCSS( 'display', 'grid' );
	await expect( shadow.locator( '.pigment-shadow-layer' ).first() ).toHaveCSS( 'padding-top', '8px' );
	await shadow.getByRole( 'button', { name: 'Add shadow layer' } ).click();
	await expect( page.getByTestId( 'shadow-value' ) ).toHaveText( 'none' );
	await shadow.getByRole( 'button', { name: 'Apply value' } ).click();
	await expect( page.getByTestId( 'shadow-value' ) ).toHaveText( '0 2px 4px rgba(0, 0, 0, 0.2), 0 4px 12px #0003' );
} );

test( 'reopening a simple shadow preserves its existing dimensions and colour', async ( { page } ) => {
	await page.setViewportSize( { width: 1000, height: 1200 } );
	await page.goto( '/iframe.html?id=foundations-interface-tokens--value-fields&viewMode=story' );
	const shadow = page.locator( 'section' ).filter( { has: page.getByRole( 'heading', { name: 'Shadow', exact: true } ) } );
	await shadow.getByRole( 'button', { name: 'Custom value…' } ).click();
	await shadow.getByRole( 'textbox', { name: 'Shadow', exact: true } ).fill( '3px 7px 20px #123456' );
	await shadow.getByRole( 'button', { name: 'Edit shadow layers…' } ).click();
	await shadow.getByRole( 'button', { name: 'Visual editor' } ).click();
	await expect( shadow.getByRole( 'slider', { name: 'Horizontal offset' } ) ).toHaveValue( '3' );
	await expect( shadow.getByRole( 'slider', { name: 'Vertical offset' } ) ).toHaveValue( '7' );
	await expect( shadow.getByRole( 'slider', { name: 'Blur' } ) ).toHaveValue( '20' );
	await expect( page.getByTestId( 'shadow-value' ) ).toHaveText( 'none' );
} );

test( 'native spacing and radius controls stage changes before application', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 1000, height: 1200 } );
	await page.goto( '/iframe.html?id=foundations-interface-tokens--native-suite&viewMode=story' );
	const radius = page.locator( 'section' ).filter( { has: page.getByRole( 'heading', { name: 'Native radius' } ) } );
	const radiusControl = radius.locator( '.components-border-radius-control' );
	await expect( radiusControl ).toBeVisible();
	await expect( radiusControl ).toHaveCSS( 'padding-top', '0px' );
	await expect( radiusControl ).toHaveCSS( 'border-top-width', '0px' );
	const slider = radius.getByRole( 'slider', { name: 'Border radius' } );
	await slider.focus();
	await page.keyboard.press( 'ArrowRight' );
	await expect( page.getByTestId( 'native-radius' ) ).toHaveText( '"12px"' );
	await radius.getByRole( 'button', { name: 'Apply value' } ).click();
	await expect( page.getByTestId( 'native-radius' ) ).not.toHaveText( '"12px"' );
	const spacing = page.locator( 'section' ).filter( { has: page.getByRole( 'heading', { name: 'Native spacing' } ) } );
	await expect( spacing.getByRole( 'group', { name: 'Padding' } ) ).toBeVisible();
	await expect( spacing.getByRole( 'button', { name: 'Apply value' } ) ).toBeDisabled();
	const content = page.getByRole( 'combobox', { name: 'Content' } );
	await content.fill( 'Contact' );
	await page.getByRole( 'option', { name: 'Contact us' } ).click();
	await expect( page.getByTestId( 'native-content' ) ).toHaveText( '2' );
} );

test( 'property search opens matching groups without writing values', async ( { page } ) => {
	await page.setViewportSize( { width: 1440, height: 900 } );
	await page.goto( '/iframe.html?id=patterns-workspace--studio-properties&viewMode=story' );
	const inspector = page.locator( '.pigment-inspector' );
	const search = inspector.getByRole( 'searchbox', { name: 'Search properties' } );
	await search.fill( 'radius' );
	await expect( inspector.getByText( 'Radius', { exact: true } ).first() ).toBeVisible();
	await expect( inspector.getByText( 'Font Size', { exact: true } ) ).toHaveCount( 0 );
	await search.fill( 'no-such-property' );
	await expect( inspector.getByText( 'No matching properties.' ) ).toBeVisible();
	await search.fill( '' );
	const typography = inspector.getByRole( 'button', { name: 'Typography', exact: true } );
	const border = inspector.getByRole( 'button', { name: 'Border', exact: true } );
	await expect( typography ).toHaveAttribute( 'aria-expanded', 'false' );
	await expect( border ).toHaveAttribute( 'aria-expanded', 'false' );
	await typography.click();
	await expect( inspector.getByText( 'Font Size', { exact: true } ).first() ).toBeVisible();
	await search.fill( 'radius' );
	await expect( inspector.getByText( 'Radius', { exact: true } ).first() ).toBeVisible();
	await search.fill( '' );
	await expect( typography ).toHaveAttribute( 'aria-expanded', 'true' );
	await expect( border ).toHaveAttribute( 'aria-expanded', 'false' );
	await expect( inspector.getByText( 'Font Size', { exact: true } ).first() ).toBeVisible();
} );

test( 'catalogue groups and filters stories without losing legacy routes', async ( { page } ) => {
	await page.goto( '/review/' );
	for ( const name of [ 'Foundations', 'Primitives', 'Property fields', 'Compositions', 'Workspace' ] ) {
		await expect( page.getByRole( 'heading', { name, exact: true } ) ).toBeVisible();
	}
	await page.getByRole( 'searchbox', { name: 'Find a component' } ).fill( 'native border' );
	await expect( page.getByRole( 'heading', { name: 'Borders · Native Border' } ) ).toBeVisible();
	await expect( page.getByRole( 'heading', { name: 'Desktop workspace' } ) ).toBeHidden();
	await page.getByRole( 'searchbox', { name: 'Find a component' } ).fill( 'not-a-component' );
	await expect( page.getByText( 'No matching stories.' ) ).toBeVisible();
} );

test( 'actual frame dialog selects synthetic content and applies the viewport', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 840, height: 900 } );
	await page.goto( '/iframe.html?id=compositions-inspector-and-frames--frame-dialog&viewMode=story' );
	const dialog = page.getByRole( 'dialog', { name: 'Add frame' } );
	await expect( dialog ).toBeVisible();
	const actions = dialog.locator( '.pigment-dialog-actions' );
	await expectEndAlignedActions( actions );
	await expect( actions.getByRole( 'button', { name: 'Cancel' } ) ).toHaveCSS( 'min-height', '44px' );
	await expect( actions.getByRole( 'button', { name: 'Add frame' } ) ).toHaveCSS( 'min-height', '44px' );
	await dialog.getByText( 'Advanced', { exact: true } ).click();
	const renderer = dialog.getByRole( 'group', { name: 'Preview renderer' } );
	await expect( renderer ).toHaveCSS( 'display', 'grid' );
	await expect( renderer.getByRole( 'button', { name: 'Front end', exact: true } ) ).toHaveCSS( 'min-height', '44px' );
	await dialog.getByRole( 'combobox', { name: 'Post or page' } ).fill( 'Field notes' );
	await dialog.getByRole( 'option', { name: 'Field notes' } ).click();
	await dialog.getByRole( 'button', { name: 'Front end', exact: true } ).click();
	await dialog.getByRole( 'button', { name: 'Mobile', exact: true } ).click();
	await expect( dialog.getByRole( 'textbox', { name: 'Name', exact: true } ) ).toHaveValue( 'Field notes – Mobile' );
	await dialog.getByRole( 'button', { name: 'Add frame', exact: true } ).click();
	await expect( dialog ).toBeHidden();
	await expect( page.getByTestId( 'frame-fixture-value' ) ).toContainText( '"record": "post:2"' );
	await expect( page.getByTestId( 'frame-fixture-value' ) ).toContainText( '"width": 390' );
	await expect( page.getByTestId( 'frame-fixture-value' ) ).toContainText( '"renderer": "frontend"' );
} );


test( 'document menu keeps lifecycle explicit and preserves design management', { tag: '@merge' }, async ( { page }, testInfo ) => {
	await page.setViewportSize( { width: 1440, height: 900 } );
	await page.goto( '/iframe.html?id=patterns-workspace--desktop&viewMode=story' );
	const header = page.locator( '.pigment-design-header' );
	const switcher = header.locator( '.pigment-design-switcher-toggle' );
	const name = switcher.locator( '.pigment-design-name' );
	const menu = page.locator( '.pigment-design-menu' );
	const open = async () => {
		await switcher.click();
		await expect( menu ).toBeVisible();
	};
	const enter = async ( label ) => menu.getByRole( 'button', { name: label, exact: true } ).click();
	await expect( header.getByRole( 'button' ) ).toHaveCount( 2 );
	await expect( name ).toHaveText( 'Editorial refresh' );
	await expect( switcher ).toContainText( 'Draft' );
	await expect( switcher.locator( '.pigment-design-theme' ) ).toHaveText( 'Twenty Twenty-Five' );
	await expect( header.getByRole( 'button', { name: 'Save draft', exact: true } ) ).toHaveClass( /is-secondary/ );
	await expect( header.getByRole( 'button', { name: 'Publish design…' } ) ).toHaveCount( 0 );
	await open();
	await expect( menu.getByRole( 'heading' ) ).toHaveCount( 0 );
	await expect( menu.getByRole( 'button', { name: 'Create draft', exact: true } ) ).toBeEnabled();
	await expect( menu.getByRole( 'button', { name: 'Duplicate design' } ) ).toHaveCount( 0 );
	await expect( menu.getByRole( 'button', { name: 'Publish design…' } ) ).toHaveClass( /is-primary/ );
	await expect( menu.getByRole( 'button', { name: 'Publish design…' } ) ).toBeEnabled();
	const menuBox = await menu.boundingBox();
	const toggleBox = await switcher.boundingBox();
	expect( Math.abs( menuBox.x - toggleBox.x ) ).toBeLessThan( 12 );
	await page.screenshot( { path: testInfo.outputPath( 'header-document-menu.png' ) } );
	await enter( 'Manage design' );
	await expect( menu.getByRole( 'textbox', { name: 'Design name' } ) ).toHaveValue( 'Editorial refresh' );
	await menu.locator( '[data-menu-back]' ).click();
	await expect( menu.getByRole( 'button', { name: 'Manage design', exact: true } ) ).toBeFocused();
	await enter( 'Switch design' );
	await enter( 'Editorial design Live' );
	await expect( switcher ).toContainText( 'Live' );
	await open();
	await expect( menu.getByRole( 'button', { name: 'Publish design…' } ) ).toHaveCount( 0 );
	await enter( 'Switch design' );
	await enter( 'Editorial refresh Draft' );
	await open();
	await enter( 'Publish design…' );
	await expect( page.getByRole( 'dialog' ) ).toContainText( 'Live → Draft' );
	await page.getByRole( 'button', { name: 'Cancel', exact: true } ).click();
	await expect( switcher ).toContainText( 'Draft' );
	await open();
	await enter( 'Publish design…' );
	await page.getByRole( 'button', { name: 'Publish design', exact: true } ).click();
	await expect( switcher ).toContainText( 'Live' );
	await open();
	await enter( 'Switch design' );
	await expect( menu.getByRole( 'button', { name: 'Editorial design Draft' } ) ).toBeVisible();
	await menu.locator( '[data-menu-back]' ).click();
	await enter( 'Create draft' );
	await expect( name ).toHaveText( 'Design 1' );
	await open();
	await expect( menu.getByRole( 'button', { name: 'Publish design…' } ) ).toBeDisabled();
	await enter( 'Manage design' );
	await menu.getByRole( 'textbox', { name: 'Design name' } ).fill( 'New direction' );
	await expect( name ).toHaveText( 'New direction' );
	await page.keyboard.press( 'Escape' );
	await open();
	await enter( 'Manage design' );
	await enter( 'Duplicate design' );
	await expect( name ).toHaveText( 'New direction copy' );
} );

test( 'theme styles share the design switcher with stored designs', { tag: '@merge' }, async ( { page }, testInfo ) => {
	for ( const [ width, height, story ] of [ [ 1440, 900, 'desktop' ], [ 390, 844, 'mobile' ] ] ) {
		await page.setViewportSize( { width, height } );
		await page.goto( '/iframe.html?id=patterns-workspace--' + story + '&viewMode=story' );
		const toggle = page.locator( '.pigment-design-switcher-toggle' );
		const menu = page.locator( '.pigment-design-menu' );
		const open = async () => {
			await toggle.click();
			await menu.getByRole( 'button', { name: 'Switch design', exact: true } ).click();
		};
		await open();
		const group = menu.getByRole( 'group', { name: 'Theme styles' } );
		await expect( menu.getByRole( 'button', { name: 'Editorial refresh Draft' } ) ).toHaveAttribute( 'aria-pressed', 'true' );
		await expect( group.getByRole( 'button', { name: 'Theme defaults Theme style' } ) ).toBeVisible();
		await group.getByRole( 'button', { name: 'Evening Theme style' } ).click();
		await expect( toggle ).toContainText( 'Evening' );
		await expect( toggle ).toContainText( 'Theme style' );
		await open();
		await expect( group.getByRole( 'button', { name: 'Evening Theme style' } ) ).toHaveAttribute( 'aria-pressed', 'true' );
		await page.screenshot( { path: testInfo.outputPath( 'theme-style-switcher-' + width + '.png' ) } );
		await menu.getByRole( 'button', { name: 'Editorial design Live' } ).click();
		await expect( toggle ).toContainText( 'Live' );
	}
} );

test( 'mobile document toolbar fits in one row with shared identity and lifecycle menu', { tag: '@merge' }, async ( { page } ) => {
	for ( const [ width, height ] of [ [ 320, 800 ], [ 390, 844 ], [ 430, 932 ], [ 852, 393 ] ] ) {
		await page.setViewportSize( { width, height } );
		await page.goto( '/iframe.html?id=patterns-workspace--mobile&viewMode=story' );
		const header = page.locator( '.pigment-design-header' );
		const document = header.locator( '.pigment-design-switcher-toggle' );
		const save = header.getByRole( 'button', { name: 'Save draft', exact: true } );
		await expect( header ).toHaveCSS( 'display', 'flex' );
		await expect( header ).toHaveCSS( 'border-radius', '16px' );
		await expect( header.locator( '.pigment-mark' ) ).toHaveCSS( 'width', '22px' );
		await expect( document.locator( '.pigment-design-theme' ) ).toBeVisible();
		await expect( document.locator( '.pigment-design-name' ) ).toBeVisible();
		await expect( document ).toContainText( 'Draft' );
		await expect( header.getByRole( 'button' ) ).toHaveCount( 2 );
		const bounds = await header.boundingBox();
		const context = await document.boundingBox();
		const actions = await save.boundingBox();
		expect( bounds.height ).toBeLessThanOrEqual( 64 );
		expect( context.x + context.width ).toBeLessThanOrEqual( actions.x + 1 );
		expect( Math.abs( context.y + context.height / 2 - actions.y - actions.height / 2 ) ).toBeLessThan( 2 );
		expect( await header.evaluate( ( element ) => element.scrollWidth <= element.clientWidth + 1 ) ).toBe( true );
		for ( const control of [ context, actions ] ) {
			expect( control.height ).toBeGreaterThanOrEqual( 44 );
			expect( control.x + control.width ).toBeLessThanOrEqual( bounds.x + bounds.width );
		}
		await document.click();
		const menu = page.locator( '.pigment-design-menu' );
		await expect( menu.getByRole( 'button', { name: 'Preview site', exact: true } ) ).toBeVisible();
		await expect( menu.getByRole( 'button', { name: 'Publish design…', exact: true } ) ).toBeEnabled();
		await expect( menu.getByRole( 'button', { name: 'View options', exact: true } ) ).toBeHidden();
		await expect( menu ).toBeVisible();
		await page.keyboard.press( 'Escape' );
		await expect( menu ).toBeHidden();
	}
} );


test( 'Pigment loads local Inter and uses one consistent application icon family', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 1000, height: 900 } );
	await page.goto( '/iframe.html?id=foundations-interface--icons&viewMode=story' );
	await expect( page.locator( '.pigment-chrome-icon' ) ).toHaveCount( 28 );
	const icons = await page.locator( '.pigment-chrome-icon' ).evaluateAll( ( nodes ) => nodes.map( ( node ) => ( { width: getComputedStyle( node ).width, height: getComputedStyle( node ).height, stroke: parseFloat( getComputedStyle( node ).strokeWidth ), fill: getComputedStyle( node ).fill, hidden: node.getAttribute( 'aria-hidden' ), lucide: node.classList.contains( 'lucide' ) } ) ) );
	for ( const icon of icons ) {
		expect( icon ).toEqual( { width: '16px', height: '16px', stroke: 1.8, fill: 'none', hidden: 'true', lucide: true } );
	}
	const fonts = await page.evaluate( async () => {
		await document.fonts.ready;
		return { loaded: ( await document.fonts.load( '400 13px "Inter Variable"' ) ).length, family: getComputedStyle( document.querySelector( '.pigment-story-demo' ) ).fontFamily };
	} );
	expect( fonts.loaded ).toBeGreaterThan( 0 );
	expect( fonts.family ).toContain( 'Inter Variable' );
} );

test( '[NAV-001] block style catalogue renders registered icon descriptors and supports disclosure', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 1440, height: 900 } );
	const errors = [];
	page.on( 'pageerror', ( error ) => errors.push( error.message ) );
	await page.goto( '/iframe.html?id=patterns-workspace--isolate-tools&viewMode=story' );
	const layers = page.locator( '.pigment-style-targets' );
	await layers.getByRole( 'button', { name: 'Blocks', exact: true } ).click();
	const button = layers.getByRole( 'button', { name: 'Button', exact: true } );
	await expect( button.locator( '.pigment-native-block-icon svg' ) ).toBeVisible();
	await expect( layers.getByRole( 'button', { name: 'Paragraph', exact: true } ) ).toBeVisible();
	await layers.getByRole( 'button', { name: 'Expand block: Button', exact: true } ).click();
	await layers.getByRole( 'button', { name: 'outline', exact: true } ).click();
	await expect( page.locator( '.pigment-inspector' ) ).toContainText( 'blocks / core/button / variations / outline' );
	const isolate = page.locator( '.pigment-isolate' );
	await expect( isolate.getByRole( 'heading', { name: 'Fill', exact: true } ) ).toBeVisible();
	const outline = isolate.locator( '.pigment-specimen-section' ).filter( { has: page.getByRole( 'heading', { name: 'Outline', exact: true } ) } );
	await expect( outline.locator( '.pigment-specimen' ) ).toHaveCount( 3 );
	const hover = outline.getByRole( 'button', { name: 'hover', exact: true } );
	const hoverCard = outline.locator( '.pigment-specimen' ).filter( { has: page.getByRole( 'button', { name: 'hover', exact: true } ) } );
	const previewArea = hoverCard.locator( ':scope > div' ).last();
	await expect( previewArea ).toBeVisible();
	const point = await previewArea.evaluate( ( area ) => ( {
		x: area.offsetLeft + area.offsetWidth / 2,
		y: area.offsetTop + area.offsetHeight / 2,
	} ) );
	await hover.click( { position: point } );
	await expect( hover ).toHaveAttribute( 'aria-pressed', 'true' );
	await expect( hoverCard ).toHaveCSS( 'border-top-color', 'rgb(48, 48, 232)' );
	await expect( page.locator( '.pigment-inspector' ) ).toContainText( 'blocks / core/button / variations / outline / :hover' );
	expect( errors ).toEqual( [] );
} );

test( '[NAV-002] isolate follows catalogue selection without changing saved frames', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 1440, height: 900 } );
	await page.goto( '/iframe.html?id=patterns-workspace--isolate-tools&viewMode=story' );
	const stage = page.locator( '.pigment-stage' );
	await expect( stage.locator( '.pigment-specimen' ) ).toHaveCount( 3 );
	const layout = stage.locator( '.pigment-isolate' );
	await expect( layout ).toHaveCSS( 'display', 'grid' );
	await expect( layout ).toHaveCSS( 'gap', '24px' );
	await expect( layout ).toHaveCSS( 'padding-bottom', '96px' );
	const specimen = layout.locator( '.pigment-specimen' ).first();
	await expect( specimen ).toHaveCSS( 'border-radius', '10px' );
	await expect( specimen ).toHaveCSS( 'border-top-width', '1px' );
	await expect( layout.getByRole( 'heading' ).first() ).toHaveCSS( 'font-size', '14px' );
	await page.locator( '.pigment-style-targets' ).getByRole( 'button', { name: 'Elements', exact: true } ).click();
	await page.locator( '.pigment-style-targets' ).getByRole( 'button', { name: 'link', exact: true } ).click();
	await expect( stage.getByRole( 'heading', { name: 'Link' } ) ).toBeVisible();
	await stage.getByRole( 'button', { name: 'hover', exact: true } ).click();
	await expect( page.locator( '.pigment-inspector' ) ).toContainText( 'elements / link / :hover' );
	await page.getByRole( 'button', { name: 'Focus', exact: true } ).click();
	await expect( stage ).toContainText( 'Saved frames: 2' );
	await page.getByRole( 'button', { name: 'Isolate', exact: true } ).click();
	await expect( stage.getByRole( 'button', { name: 'hover', exact: true } ) ).toHaveAttribute( 'aria-pressed', 'true' );
} );

test( '[NAV-004] native CSS state simulation preserves cascade and unrelated targets', { tag: '@merge' }, async ( { page } ) => {
	await page.setContent( `
		<style>
			:root { --contrast: rgb(20, 30, 40); }
			.wp-element-button { background: var(--contrast); color: white; }
			.wp-element-button:hover { background: rgb(40, 50, 60); }
			@media (min-width: 1px) {
				.wp-block-button.is-style-outline .wp-element-button:hover { background: rgb(70, 80, 90); }
			}
			.wp-element-button:focus-visible { outline: 2px solid red; }
			.wp-block-button:focus-within { border: 1px solid blue; }
			[data-note=":hover"] { color: purple; }
			.other:hover { color: red; }
			a:link { text-decoration: none; }
			a:visited { color: green; }
			button { padding: 12px; }
		</style>
		<div class="wp-block-button is-style-outline" data-type="core/button">
			<button id="primary" class="wp-element-button">Primary</button>
			<div data-type="core/paragraph"><a id="nested" href="#" class="other">Nested</a></div>
		</div>
		<button id="other" class="wp-element-button">Other</button>
		<p data-note=":hover">Neutral</p>
	` );
	const source = readFileSync( new URL( '../src/preview-state.js', import.meta.url ), 'utf8' );
	await page.addScriptTag( { content: source.replace( /^export /gm, '' ) + '\nwindow.simulateDocument = simulateDocument;' } );
	const primary = page.locator( '#primary' );
	const other = page.locator( '#other' );
	const nested = page.locator( '#nested' );
	const background = ( node ) => node.evaluate( ( el ) => getComputedStyle( el ).backgroundColor );
	const original = await background( primary );
	const originalOther = await background( other );
	const originalNested = await nested.evaluate( ( el ) => getComputedStyle( el ).color );
	await primary.hover();
	const nativeHover = await background( primary );
	expect( nativeHover ).not.toBe( original );
	await page.mouse.move( 1, 1 );
	await expect.poll( () => background( primary ) ).toBe( original );
	await page.evaluate( () => {
		window.clearSimulation = window.simulateDocument( document, { state: ':hover', target: [ 'blocks', 'core/button' ] } );
	} );
	await expect.poll( () => background( primary ) ).toBe( nativeHover );
	expect( await background( other ) ).toBe( originalOther );
	expect( await nested.evaluate( ( el ) => getComputedStyle( el ).color ) ).toBe( originalNested );
	await expect( nested ).not.toHaveAttribute( 'data-pigment-preview-state', /hover/ );
	await page.evaluate( () => {
		const style = document.createElement( 'style' );
		style.textContent = '.wp-block-button.is-style-outline .wp-element-button:hover { background: rgb(100, 110, 120); }';
		document.head.append( style );
	} );
	await expect.poll( () => background( primary ) ).toBe( 'rgb(100, 110, 120)' );
	await page.evaluate( () => window.clearSimulation() );
	await expect.poll( () => background( primary ) ).toBe( original );
	await expect( primary ).not.toHaveAttribute( 'data-pigment-preview-state' );
	await page.keyboard.press( 'Tab' );
	await primary.focus();
	await expect( primary ).toBeFocused();
	expect( await primary.evaluate( ( node ) => node.matches( ':focus-visible' ) ) ).toBe( true );
	const focusStyle = ( node ) => node.evaluate( ( el ) => {
		const css = getComputedStyle( el );
		return [ css.outlineColor, css.outlineStyle, css.outlineWidth, css.outlineOffset, css.backgroundColor, css.color ];
	} );
	const nativeFocus = await focusStyle( primary );
	await primary.evaluate( ( node ) => node.blur() );
	await page.evaluate( () => {
		window.clearSimulation = window.simulateDocument( document, { state: ':focus-visible', target: [ 'blocks', 'core/button' ] } );
	} );
	await expect.poll( () => focusStyle( primary ) ).toEqual( nativeFocus );
	await expect( primary ).toHaveCSS( 'outline-style', 'solid' );
	await expect( page.locator( '.wp-block-button' ) ).toHaveCSS( 'border-top-color', 'rgb(0, 0, 255)' );
	await page.evaluate( () => window.clearSimulation() );
	await expect( primary ).not.toHaveAttribute( 'data-pigment-preview-state' );
} );

test( 'mobile unsaved property actions retain accessible touch targets and restoration', { tag: '@merge' }, async ( { page }, info ) => {
	await page.setViewportSize( { width: 320, height: 720 } );
	await page.goto( '/iframe.html?id=patterns-workspace--unsaved-changes&viewMode=story' );
	const search = page.getByLabel( 'Search properties' );
	const filter = page.getByRole( 'button', { name: 'Show changes only' } );
	await expect( filter ).toHaveAttribute( 'aria-pressed', 'false' );
	const searchBox = await search.boundingBox();
	const filterBox = await filter.boundingBox();
	expect( filterBox.x ).toBeGreaterThan( searchBox.x + searchBox.width );
	expect( filterBox.width ).toBeGreaterThanOrEqual( 44 );
	expect( filterBox.height ).toBeGreaterThanOrEqual( 44 );
	await search.fill( 'Font size' );
	await filter.click();
	await expect( filter ).toHaveAttribute( 'aria-pressed', 'true' );
	await expect( search ).toHaveValue( 'Font size' );
	await page.screenshot( { path: info.outputPath( 'mobile-property-search.png' ), animations: 'disabled' } );
	await filter.click();
	await expect( filter ).toHaveAttribute( 'aria-pressed', 'false' );
	await search.clear();
	await page.getByRole( 'button', { name: 'Review changes (1)' } ).click();
	const review = page.getByRole( 'dialog', { name: 'Unsaved changes' } );
	await expect( review.getByRole( 'button', { name: 'Restore saved value' } ) ).toHaveCSS( 'min-height', '44px' );
	await review.getByRole( 'button', { name: 'Done' } ).click();
	const section = page.getByRole( 'button', { name: 'Typography Unsaved changes', exact: true } );
	await section.click();
	const field = page.locator( '.pigment-field' ).filter( { has: page.getByText( 'Font Size', { exact: true } ) } ).first();
	const detail = field.getByRole( 'button', { name: 'Style sources: Font Size' } );
	await expect( detail ).toBeVisible();
	expect( ( await detail.boundingBox() ).width ).toBeGreaterThanOrEqual( 44 );
	expect( ( await detail.boundingBox() ).height ).toBeGreaterThanOrEqual( 44 );
	await expect( section.getByRole( 'img', { name: 'Unsaved changes' } ) ).toBeVisible();
	await expect( field.locator( '.pigment-change-indicator' ) ).toHaveCount( 0 );
	await detail.click();
	const restore = page.getByRole( 'button', { name: 'Restore saved value', exact: true } );
	await expect( restore ).toBeVisible();
	await expect( restore ).toHaveCSS( 'min-height', '44px' );
	const popover = page.locator( '.pigment-change-popover' ).filter( { has: restore } ).last();
	await expect( popover ).toContainText( 'Font Size' );
	await expect( popover ).toContainText( 'Last saved' );
	await expect( popover ).toContainText( 'Current' );
	await expect.poll( async () => {
		const { x, width } = await popover.boundingBox();
		return x + width;
	} ).toBeLessThanOrEqual( 321 );
	await page.screenshot( { path: info.outputPath( 'mobile-change-popover.png' ), animations: 'disabled' } );
	const label = field.getByText( 'Font Size', { exact: true } );
	const titlePosition = ( trigger ) => trigger.locator( '.pigment-section-title' ).evaluate( ( title ) => {
		const text = [ ...title.childNodes ].find( ( node ) => node.nodeType === Node.TEXT_NODE );
		const range = document.createRange();
		range.selectNodeContents( text );
		return range.getBoundingClientRect().left;
	} );
	const labelLeft = ( await label.boundingBox() ).x;
	const titleLeft = await titlePosition( section );
	await restore.click();
	await expect( detail ).toHaveAttribute( 'aria-expanded', 'false' );
	expect( ( await label.boundingBox() ).x ).toBeCloseTo( labelLeft );
	expect( await titlePosition( page.getByRole( 'button', { name: 'Typography', exact: true } ) ) ).toBeCloseTo( titleLeft );
	await expect( field ).toHaveAttribute( 'data-source', 'override' );
	await expect( page.getByRole( 'button', { name: 'Review changes (0)' } ) ).toBeVisible();
	await expect( filter ).toHaveCount( 0 );
} );

test( 'capture expanded inspector on narrow mobile screens', async ( { page }, info ) => {
	for ( const width of [ 320, 390 ] ) {
		await page.setViewportSize( { width, height: 844 } );
		await page.goto( '/iframe.html?id=patterns-workspace--mobile&viewMode=story' );
		await page.locator( '.pigment-mobile-tabs' ).getByRole( 'button', { name: 'Inspect', exact: true } ).click();
		const inspector = page.locator( '.pigment-inspector' );
		await expect( inspector.getByRole( 'heading', { name: 'Global', exact: true } ) ).toBeVisible();
		await expect.poll( async () => ( await inspector.boundingBox() ).height / ( await page.locator( '.pigment-layout' ).boundingBox() ).height ).toBeGreaterThan( 0.99 );
		await inspector.getByRole( 'button', { name: 'Typography', exact: true } ).click();
		await page.evaluate( () => document.fonts.ready );
		await page.screenshot( { path: info.outputPath( width + '-mobile-inspector.png' ), animations: 'disabled' } );
		await inspector.getByRole( 'button', { name: 'Close panel', exact: true } ).click();
		await expect( inspector ).toBeHidden();
		await expect( page.locator( '.pigment-mobile-tabs' ).getByRole( 'button', { name: 'Canvas', exact: true } ) ).toBeFocused();
	}
} );

test( 'reset remains an unsaved change and saved value can be restored', { tag: '@merge' }, async ( { page } ) => {
	await page.goto( '/iframe.html?id=patterns-workspace--unsaved-changes&viewMode=story' );
	await page.getByRole( 'button', { name: 'Typography' } ).click();
	const field = page.locator( '.pigment-field' ).filter( { has: page.getByText( 'Font Size', { exact: true } ) } ).first();
	await field.getByRole( 'button', { name: 'Style sources: Font Size', exact: true } ).click();
	await page.getByRole( 'button', { name: 'Reset to inherited value' } ).click();
	await expect( field.getByText( 'Inherited', { exact: true } ) ).toBeVisible();
	const indicator = page.getByRole( 'button', { name: 'Typography Unsaved changes', exact: true } ).locator( '.pigment-change-indicator' );
	await expect( indicator ).toHaveAttribute( 'aria-label', 'Unsaved changes' );
	await expect( indicator ).toHaveCSS( 'background-color', 'rgb(167, 104, 19)' );
	await expect( indicator ).toHaveCSS( 'width', '7px' );
	await page.getByRole( 'button', { name: 'Review changes (1)' } ).click();
	const dialog = page.getByRole( 'dialog', { name: 'Unsaved changes' } );
	await expect( dialog.locator( '.pigment-change-actions' ) ).toHaveCSS( 'display', 'flex' );
	await expect( dialog.locator( '.pigment-change-actions' ) ).toHaveCSS( 'gap', '8px' );
	await expect( dialog.locator( '.pigment-change-actions' ) ).toHaveCSS( 'flex-wrap', 'wrap' );
	await expect( dialog.getByText( '18px', { exact: true } ) ).toBeVisible();
	await dialog.getByRole( 'button', { name: 'Restore saved value' } ).click();
	await expect( dialog.getByText( 'No unsaved changes.', { exact: true } ) ).toBeVisible();
	await dialog.getByRole( 'button', { name: 'Done' } ).click();
	await expect( field ).toHaveAttribute( 'data-source', 'override' );
} );

test( 'publication review groups native changes without offering restoration', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 393, height: 850 } );
	await page.goto( '/iframe.html?id=patterns-workspace--publication-changes&viewMode=story' );
	const dialog = page.getByRole( 'dialog', { name: 'Publish design?' } );
	await expect( dialog.getByRole( 'heading', { name: 'Changes to published styles' } ) ).toHaveCSS( 'font-size', '14px' );
	const actions = dialog.locator( '.pigment-publication-actions' );
	await expectEndAlignedActions( actions );
	await expect( actions ).toHaveCSS( 'flex-wrap', 'wrap' );
	await expect( actions.getByRole( 'button', { name: 'Publish design' } ) ).toHaveCSS( 'min-height', '44px' );
	const tokenHeading = dialog.getByRole( 'heading', { name: 'Tokens / Colours' } );
	await expect( tokenHeading ).toBeVisible();
	await expect( tokenHeading ).toHaveCSS( 'position', 'sticky' );
	expect( await dialog.locator( 'dl' ).evaluateAll( ( lists ) => lists.every( ( list ) => list.scrollWidth <= list.clientWidth ) ) ).toBe( true );
	await expect( dialog.getByRole( 'heading', { name: 'Global', exact: true } ) ).toBeVisible();
	await expect( dialog.getByRole( 'heading', { name: 'Blocks / Button' } ) ).toBeVisible();
	await expect( dialog.getByText( 'Primary · Color token', { exact: true } ) ).toBeVisible();
	await expect( dialog.getByText( 'No override', { exact: true } ).first() ).toBeVisible();
	await expect( dialog.getByRole( 'button', { name: 'Restore saved value' } ) ).toHaveCount( 0 );
	await dialog.getByRole( 'button', { name: 'Cancel', exact: true } ).click();
	await expect( dialog ).not.toBeVisible();
} );


test( 'token sections retain named disclosures with decorative icons', { tag: '@merge' }, async ( { page } ) => {
	await page.goto( '/iframe.html?id=patterns-workspace--design-tokens&viewMode=story' );
	const colours = page.getByRole( 'button', { name: 'Colours', exact: true } );
	await expect( colours.locator( '.pigment-section-title svg' ) ).toHaveAttribute( 'aria-hidden', 'true' );
	const samples = colours.locator( '.pigment-token-preview' );
	await expect( samples ).toHaveCount( 0 );
	await colours.click();
	await expect( colours ).toHaveAttribute( 'aria-expanded', 'true' );
	await expect( samples ).toHaveCount( 0 );
} );

test( 'design overview edits the same native tokens and offers discoverable return navigation', { tag: '@merge' }, async ( { page }, info ) => {
	await page.setViewportSize( { width: 1440, height: 900 } );
	await page.goto( '/iframe.html?id=patterns-workspace--design-overview-panel&viewMode=story' );
	const overview = page.getByRole( 'region', { name: 'Design overview' } );
	await expect( overview ).toBeVisible();
	await expect( page.getByRole( 'heading', { name: 'Design overview', includeHidden: true } ) ).toBeHidden();
	const ink = overview.getByRole( 'button', { name: 'Colours: Ink', exact: true } );
	const preview = ink.locator( '.pigment-token-preview' );
	const bounds = await preview.boundingBox();
	const tile = await ink.boundingBox();
	expect( bounds.x + bounds.width ).toBeLessThanOrEqual( tile.x + tile.width );
	await expect( preview ).toHaveCSS( 'box-sizing', 'border-box' );
	await ink.click();
	const editor = page.locator( '.pigment-token-detail' );
	await expect( editor.getByRole( 'textbox', { name: 'Name', exact: true } ) ).toHaveValue( 'Ink' );
	await expect.poll( async () => ( await editor.locator( '.react-colorful__saturation' ).boundingBox() ).height ).toBeLessThanOrEqual( 140 );
	await page.screenshot( { path: info.outputPath( 'desktop-overview-token-editor.png' ), animations: 'disabled' } );
	await editor.getByRole( 'button', { name: 'Enter CSS colour' } ).click();
	await editor.getByRole( 'textbox', { name: 'CSS colour' } ).fill( '#123456' );
	await editor.getByRole( 'button', { name: 'Apply colour' } ).click();
	await editor.getByRole( 'button', { name: 'Close token editor' } ).click();
	await expect( preview ).toHaveCSS( 'background-color', 'rgb(18, 52, 86)' );
	await overview.getByRole( 'button', { name: 'Colours', exact: true } ).click();
	const inspector = page.locator( '.pigment-inspector' );
	await expect( inspector.getByRole( 'heading', { name: 'Tokens', exact: true } ) ).toBeVisible();
	await expect( inspector.getByRole( 'button', { name: 'Colours Unsaved changes', exact: true } ) ).toHaveAttribute( 'aria-expanded', 'true' );
	await expect( inspector.getByRole( 'button', { name: /Ink/ } ).first() ).toContainText( '#123456' );
	await page.locator( '.pigment-left' ).getByRole( 'button', { name: 'Overview', exact: true } ).click();
	await expect( overview ).toBeVisible();
	await expect( preview ).toHaveCSS( 'background-color', 'rgb(18, 52, 86)' );
	const size = overview.getByRole( 'button', { name: 'Type scale: Small', exact: true } );
	await size.click();
	await expect( editor.getByRole( 'textbox', { name: 'Name', exact: true } ) ).toHaveValue( 'Small' );
	await editor.getByRole( 'spinbutton', { name: 'Value' } ).fill( '18' );
	await editor.getByRole( 'button', { name: 'Apply value' } ).click();
	await editor.getByRole( 'button', { name: 'Close token editor' } ).click();
	await expect( size.locator( '.pigment-token-preview > span' ) ).toHaveCSS( 'font-size', '18px' );
	await page.screenshot( { path: info.outputPath( 'desktop-interactive-overview.png' ), animations: 'disabled' } );
} );

test( 'capture publication and unsaved changes dialogs at desktop and mobile widths', async ( { page }, info ) => {
	for ( const [ name, width, height ] of [ [ 'desktop', 1100, 900 ], [ 'mobile', 390, 844 ] ] ) {
		await page.setViewportSize( { width, height } );
		await page.goto( '/iframe.html?id=patterns-workspace--publication-changes&viewMode=story' );
		await expect( page.getByRole( 'dialog', { name: 'Publish design?' } ) ).toBeVisible();
		await page.evaluate( () => document.fonts.ready );
		await page.screenshot( { path: info.outputPath( name + '-publication.png' ), animations: 'disabled' } );
		await page.goto( '/iframe.html?id=patterns-workspace--unsaved-changes&viewMode=story' );
		await page.getByRole( 'button', { name: 'Review changes (1)' } ).click();
		await expect( page.getByRole( 'dialog', { name: 'Unsaved changes' } ) ).toBeVisible();
		await page.screenshot( { path: info.outputPath( name + '-unsaved-changes.png' ), animations: 'disabled' } );
	}
} );

test( 'published edits distinguish draft saving from publication review', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 1100, height: 600 } );
	await page.goto( '/iframe.html?id=patterns-workspace--published-edits&viewMode=story' );
	await expect( page.locator( '.pigment-design-name' ) ).toHaveText( 'Published styles' );
	await expect( page.getByRole( 'button', { name: 'Save as draft', exact: true } ) ).toBeVisible();
	await page.locator( '.pigment-design-switcher-toggle' ).click();
	await page.getByRole( 'button', { name: 'Publish design…', exact: true } ).click();
	await expect( page.getByRole( 'dialog' ) ).toContainText( 'Publishing updates the live website.' );
	await page.getByRole( 'button', { name: 'Done', exact: true } ).click();
	await expect( page.getByRole( 'dialog' ) ).toHaveCount( 0 );
} );


test( 'mobile token inspector has one contextual heading and progressive creation', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 390, height: 844 } );
	await page.goto( '/iframe.html?id=patterns-workspace--mobile&viewMode=story' );
	await page.locator( '.pigment-mobile-tabs' ).getByRole( 'button', { name: 'Tokens', exact: true } ).click();
	const inspector = page.locator( '.pigment-inspector' );
	await expect( inspector.getByRole( 'heading', { name: 'Tokens', exact: true } ) ).toHaveCount( 1 );
	await expect( inspector.getByText( 'Active theme', { exact: true } ) ).toHaveCount( 0 );
	await expect( inspector.getByRole( 'button', { name: 'Show changes only' } ) ).toHaveCount( 0 );
	await inspector.getByRole( 'button', { name: 'Colours', exact: true } ).click();
	await expect( inspector.getByText( 'Select to edit', { exact: true } ) ).toHaveCount( 0 );
	await expect( inspector.locator( '.pigment-token-group > .pigment-disclosure-trigger > small' ) ).toHaveCount( 0 );
	await expect( inspector.getByLabel( 'Preset slug' ) ).toHaveCount( 0 );
	await inspector.getByRole( 'button', { name: 'Add token', exact: true } ).click();
	const create = page.getByRole( 'dialog', { name: 'Add token' } );
	await create.getByRole( 'textbox', { name: 'Name', exact: true } ).fill( 'Brand accent' );
	await create.getByText( 'Advanced', { exact: true } ).click();
	await expect( create.getByLabel( 'Preset slug' ) ).toHaveValue( 'brand-accent' );
	const submit = create.getByRole( 'button', { name: 'Create token', exact: true } );
	await expect( submit ).toBeDisabled();
	await create.getByRole( 'button', { name: 'Enter CSS colour' } ).click();
	const css = create.getByLabel( 'CSS colour', { exact: true } );
	await css.fill( 'var(--brand)' );
	await expect( submit ).toBeDisabled();
	await css.fill( '#77235C' );
	await create.getByLabel( 'Preset slug' ).fill( 'ink' );
	await submit.click();
	await expect( create ).toContainText( 'This slug already exists.' );
	await create.getByLabel( 'Preset slug' ).fill( 'brand-accent' );
	await submit.click();
	await expect( create ).toHaveCount( 0 );
	await expect( page.getByRole( 'dialog', { name: 'Edit token' } ) ).toHaveCount( 0 );
	const token = inspector.getByRole( 'button', { name: /Brand accent/ } );
	await expect( token ).toContainText( '#77235C' );
	await token.click();
	await expect( page.getByRole( 'dialog', { name: 'Edit token' } ) ).toBeVisible();
	await page.getByRole( 'button', { name: 'Close token editor' } ).click();
	await expect( inspector.getByRole( 'button', { name: 'Show changes only' } ) ).toBeVisible();
	await expect( inspector.getByRole( 'button', { name: /Brand accent/ } ) ).toBeVisible();
} );

test( 'mobile inspector buttons have separate touch targets', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 320, height: 640 } );
	await page.goto( '/iframe.html?id=primitives-controls--buttons&viewMode=story' );
	const action = page.getByRole( 'button', { name: 'Action', exact: true } );
	const primary = page.getByRole( 'button', { name: 'Primary', exact: true } );
	await expect( action ).toBeVisible();
	const first = await action.boundingBox();
	expect( first.height ).toBeGreaterThanOrEqual( 44 );
	expect( ( await primary.boundingBox() ).y ).toBeGreaterThan( first.y + first.height );
	await expect( page.getByRole( 'button', { name: 'Disabled' } ) ).toBeDisabled();
} );

test( 'frame names follow presets until edited and actions stay visible', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 390, height: 640 } );
	await page.goto( '/iframe.html?id=compositions-inspector-and-frames--frame-dialog&viewMode=story' );
	const dialog = page.getByRole( 'dialog', { name: 'Add frame' } );
	await dialog.getByLabel( 'Source', { exact: true } ).selectOption( 'style-book' );
	const close = dialog.getByRole( 'button', { name: 'Close', exact: true } );
	await expect.poll( async () => {
		const target = await close.boundingBox();
		return Math.min( target.width, target.height );
	} ).toBeGreaterThanOrEqual( 44 );
	const name = dialog.getByRole( 'textbox', { name: 'Name', exact: true } );
	await expect( name ).toHaveValue( 'Style book – Desktop' );
	await name.fill( 'Editorial' );
	await dialog.getByRole( 'button', { name: 'Tablet' } ).click();
	await expect( name ).toHaveValue( 'Editorial' );
	await expect( dialog.getByRole( 'group', { name: 'Preview renderer' } ) ).toBeHidden();
	await dialog.getByText( 'Advanced', { exact: true } ).click();
	await expect( dialog.getByRole( 'button', { name: 'Add frame', exact: true } ) ).toBeInViewport( { ratio: 1 } );
} );

test( 'custom CSS survives token browsing and only commits on apply', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 390, height: 844 } );
	await page.goto( '/iframe.html?id=foundations-interface-tokens--colour-fields&viewMode=story' );
	const trigger = page.getByRole( 'button', { name: 'Text colour', exact: true } );
	await trigger.click();
	const dialog = page.getByRole( 'dialog', { name: 'Text colour' } );
	const press = ( name ) => dialog.getByRole( 'button', { name, exact: true } ).click();
	await press( 'Custom' );
	await expect( dialog.getByText( /unlinks/ ) ).toBeVisible();
	await press( 'Enter CSS colour' );
	const input = dialog.getByRole( 'textbox', { name: 'CSS colour', exact: true } );
	await input.fill( 'invalid' );
	await expect( dialog.getByRole( 'button', { name: 'Apply colour' } ) ).toBeDisabled();
	await expect( dialog.getByRole( 'status' ) ).toContainText( 'valid CSS' );
	const colour = 'rgb(50 100 150 / 50%)';
	await input.fill( colour );
	await press( 'Tokens' );
	await press( 'Custom' );
	await expect( input ).toHaveValue( colour );
	await expect( dialog.locator( '.pigment-colour-picker' ) ).toHaveCount( 0 );
	await expect( page.getByTestId( 'text-value' ) ).toHaveText( 'var:preset|color|ink' );
	await press( 'Apply colour' );
	await expect( page.getByTestId( 'text-value' ) ).toHaveText( colour );
	await trigger.click();
	await expect( input ).toHaveValue( colour );
	await input.fill( 'red' );
	await page.keyboard.press( 'Escape' );
	await expect( page.getByTestId( 'text-value' ) ).toHaveText( colour );
} );

test( 'dimensions retain numeric and expression drafts until applied', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 390, height: 800 } );
	await page.goto( '/iframe.html?id=property-fields-dimensions--custom-expression&viewMode=story' );
	const stored = page.getByTestId( 'catalogue-value' );
	const expression = page.getByRole( 'textbox', { name: 'Width' } );
	const number = page.getByRole( 'spinbutton', { name: 'Width' } );
	await expression.fill( 'calc(' );
	await expect( expression ).toHaveAttribute( 'aria-invalid', 'true' );
	await expect( expression ).toHaveAccessibleErrorMessage( 'Enter a valid CSS value.' );
	await expect( page.getByRole( 'button', { name: 'Apply value' } ) ).toBeDisabled();
	await expression.fill( 'calc(100% - 12px)' );
	await expect( expression ).not.toHaveAttribute( 'aria-invalid', 'true' );
	await page.getByRole( 'button', { name: 'Use number and unit' } ).click();
	await number.fill( '70' );
	const unit = page.getByRole( 'combobox', { name: 'Select unit' } );
	await expect( unit ).toBeVisible();
	const target = await unit.boundingBox();
	expect( target.width ).toBeGreaterThanOrEqual( 44 );
	expect( target.height ).toBeGreaterThanOrEqual( 44 );
	await page.getByRole( 'button', { name: 'Enter CSS expression…' } ).click();
	await expect( expression ).toHaveValue( 'calc(100% - 12px)' );
	await expect( stored ).toHaveText( '"calc(100% - 32px)"' );
	await page.getByRole( 'button', { name: 'Use number and unit' } ).click();
	await expect( number ).toHaveValue( '70' );
	await page.getByRole( 'button', { name: 'Enter CSS expression…' } ).click();
	await page.getByRole( 'button', { name: 'Apply value' } ).click();
	await expect( stored ).toHaveText( '"calc(100% - 12px)"' );
} );

test( 'narrow spacing controls fit and linking mixed sides stages no edits', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 320, height: 800 } );
	await page.goto( '/iframe.html?id=property-fields-spacing--advanced&viewMode=story' );
	const grid = page.locator( '.pigment-box-grid' );
	await expect( grid.getByRole( 'textbox', { name: 'Top' } ) ).toHaveValue( 'clamp(8px, 2vw, 24px)' );
	await expect( grid.getByRole( 'spinbutton', { name: 'Right' } ) ).toHaveValue( '16' );
	expect( await grid.evaluate( ( node ) => node.scrollWidth - node.clientWidth ) ).toBeLessThanOrEqual( 1 );
	const stored = page.getByTestId( 'catalogue-value' );
	const before = await stored.textContent();
	await page.getByRole( 'button', { name: 'Together' } ).click();
	await expect( page.getByText( /Mixed values/ ) ).toBeVisible();
	await expect( stored ).toHaveText( before );
} );

test( 'typography displays preset values and saves the native reference or weight', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 1100, height: 840 } );
	const story = ( name ) => page.goto( '/iframe.html?id=property-fields-typography--' + name + '&viewMode=story' );
	const stored = page.getByTestId( 'catalogue-value' );
	await story( 'font-size' );
	const sample = page.locator( '.pigment-value-sample' );
	await expect( sample ).toContainText( 'Body' );
	await expect( sample ).toContainText( '16px' );
	await page.getByRole( 'radio', { name: 'Large' } ).click();
	await expect( sample ).toContainText( '32px' );
	await expect( stored ).toHaveText( '"var:preset|font-size|large"' );
	await story( 'font-family' );
	const family = page.getByRole( 'combobox', { name: 'Font family' } );
	await family.click();
	await page.getByRole( 'option', { name: /Sans/ } ).click();
	await expect( stored ).toHaveText( '"var:preset|font-family|sans"' );
	await expect( sample ).toHaveCSS( 'font-family', /Arial/ );
	await story( 'weight' );
	const weight = page.getByRole( 'combobox', { name: 'Font weight' } );
	await expect( weight.locator( 'option:checked' ) ).toHaveText( 'Semi-bold · 600' );
	await weight.selectOption( '700' );
	await expect( stored ).toHaveText( '"700"' );
} );

test( 'alignment keeps logical and physical values distinct at phone width', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 320, height: 720 } );
	await page.goto( '/iframe.html?id=property-fields-typography--alignment&viewMode=story' );
	const align = page.getByRole( 'group', { name: 'Text alignment' } );
	const more = page.getByRole( 'combobox', { name: 'Text alignment' } );
	const stored = page.getByTestId( 'catalogue-value' );
	await expect( more.locator( 'option' ) ).toHaveText( [ 'More…', 'Start', 'End' ] );
	await more.selectOption( 'start' );
	await expect( stored ).toHaveText( '"start"' );
	await expect( align.locator( '[aria-pressed=true]' ) ).toHaveCount( 0 );
	const right = align.getByRole( 'button', { name: 'Right' } );
	await right.click();
	await expect( stored ).toHaveText( '"right"' );
	await expect( right ).toHaveAttribute( 'aria-pressed', 'true' );
	await expect( more ).toHaveValue( '' );
	expect( ( await right.boundingBox() ).width ).toBeGreaterThanOrEqual( 44 );
} );

test( 'spacing and colour segments share touch sizing and preserve pressed state', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 390, height: 844 } );
	await page.goto( '/iframe.html?id=property-fields-spacing--gap&viewMode=story' );
	const separate = page.getByRole( 'button', { name: 'Individual' } );
	await expect( separate ).toHaveAttribute( 'aria-pressed', 'true' );
	await expect( separate ).toHaveCSS( 'min-height', '44px' );
	await page.goto( '/iframe.html?id=foundations-interface-tokens--colour-fields&viewMode=story' );
	await page.getByRole( 'button', { name: 'Text colour', exact: true } ).click();
	const custom = page.getByRole( 'button', { name: 'Custom', exact: true } );
	await expect( custom ).toHaveCSS( 'min-height', '44px' );
	await custom.click();
	await expect( custom ).toHaveAttribute( 'aria-pressed', 'true' );
} );

test( 'gradient modes share a draft and only apply valid values explicitly', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 390, height: 844 } );
	await page.goto( '/iframe.html?id=property-fields-background-and-effects--gradient&viewMode=story' );
	const stored = page.getByTestId( 'catalogue-value' );
	const picker = page.getByRole( 'button', { name: 'Picker', exact: true } );
	const css = page.getByRole( 'button', { name: 'CSS', exact: true } );
	const apply = page.getByRole( 'button', { name: 'Apply value' } );
	await expect( picker ).toHaveAttribute( 'aria-pressed', 'true' );
	await expect( page.locator( '.pigment-value-sample' ) ).toHaveCount( 0 );
	const stops = page.getByRole( 'button', { name: /Gradient control point/ } );
	await expect( stops ).toHaveCount( 2 );
	await expect( stops.first() ).not.toHaveCSS( 'box-shadow', 'none' );
	await css.click();
	const input = page.getByRole( 'textbox', { name: 'Gradient CSS' } );
	await input.fill( 'url(example.png)' );
	await expect( apply ).toBeDisabled();
	await expect( picker ).toBeDisabled();
	const draft = 'linear-gradient(45deg, #000 0%, #fff 100%)';
	await input.fill( draft );
	await picker.click();
	await css.click();
	await expect( input ).toHaveValue( draft );
	await expect( stored ).toContainText( '90deg' );
	const advanced = 'conic-gradient(red, blue)';
	await input.fill( advanced );
	await expect( picker ).toBeDisabled();
	await apply.click();
	await expect( stored ).toHaveText( JSON.stringify( advanced ) );
	await expect( input ).toHaveValue( advanced );
} );

test( 'component search and override filtering are keyboard accessible', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 1440, height: 900 } );
	await page.goto( '/iframe.html?id=patterns-workspace--isolate-tools&viewMode=story' );
	const layers = page.locator( '.pigment-style-targets' );
	await layers.getByRole( 'button', { name: 'Blocks', exact: true } ).click();
	const search = layers.getByLabel( 'Search style targets' );
	await search.fill( 'Paragraph' );
	await expect( layers.getByRole( 'button', { name: 'Paragraph', exact: true } ) ).toBeVisible();
	await expect( layers.getByRole( 'button', { name: 'Button', exact: true } ) ).toHaveCount( 0 );
	await search.clear();
	const overrides = layers.getByLabel( 'Overrides only' );
	await expect( layers.getByLabel( 'Show changes only' ) ).toHaveCount( 0 );
	await overrides.press( 'Space' );
	await expect( overrides ).toBeChecked();
	await overrides.press( 'Space' );
	await expect( overrides ).not.toBeChecked();
	await expect( layers.getByRole( 'button', { name: 'Button', exact: true } ) ).toBeVisible();
} );

test( 'cancelling colour creation discards both the name and picker value', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 1050, height: 760 } );
	await page.goto( '/iframe.html?id=patterns-workspace--desktop&viewMode=story' );
	const inspector = page.locator( '.pigment-inspector' );
	await inspector.getByRole( 'button', { name: 'Colours', exact: true } ).click();
	const add = inspector.getByRole( 'button', { name: 'Add token' } );
	await add.click();
	const modal = page.getByRole( 'dialog', { name: 'Add token' } );
	const name = modal.getByRole( 'textbox', { name: 'Name', exact: true } );
	await name.fill( 'Ocean' );
	await modal.locator( '.react-colorful__saturation' ).click( { position: { x: 85, y: 55 } } );
	const create = modal.getByRole( 'button', { name: 'Create token' } );
	await expect( create ).toBeEnabled();
	await modal.getByRole( 'button', { name: 'Cancel' } ).click();
	await expect( inspector.getByRole( 'button', { name: /Ocean|Show changes only/ } ) ).toHaveCount( 0 );
	await add.click();
	await expect( name ).toHaveValue( '' );
	await name.fill( 'Ocean' );
	await expect( create ).toBeDisabled();
	await page.keyboard.press( 'Escape' );
	await expect( modal ).toHaveCount( 0 );
} );

test( 'a reopened colour list reveals the selected swatch without moving focus', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 390, height: 480 } );
	await page.goto( '/iframe.html?id=foundations-interface-tokens--colour-fields&viewMode=story' );
	const text = page.getByRole( 'button', { name: 'Text colour', exact: true } );
	await text.click();
	const dialog = page.getByRole( 'dialog', { name: 'Text colour' } );
	const clay = dialog.getByRole( 'button', { name: /Clay/ } );
	await clay.click();
	await text.click();
	await expect( clay ).toHaveAttribute( 'aria-pressed', 'true' );
	await expect( clay ).toBeInViewport( { ratio: 0.99 } );
	await expect( clay ).not.toBeFocused();
} );


test( 'capture compact mobile document menu and full-height workspace panels', async ( { page }, info ) => {
	for ( const width of [ 320, 390, 430 ] ) {
		await page.setViewportSize( { width, height: 844 } );
		await page.goto( '/iframe.html?id=patterns-workspace--mobile&viewMode=story' );
		await page.evaluate( () => document.fonts.ready );
		await page.locator( '.pigment-design-switcher-toggle' ).click();
		await expect( page.locator( '.pigment-design-menu' ) ).toBeVisible();
		await page.screenshot( { path: info.outputPath( width + '-mobile-document-menu.png' ), animations: 'disabled' } );
		await page.keyboard.press( 'Escape' );
		const tabs = page.locator( '.pigment-mobile-tabs' );
		for ( const [ label, panel ] of [ [ 'Layers', '.pigment-left' ], [ 'Tokens', '.pigment-inspector' ] ] ) {
			await tabs.getByRole( 'button', { name: label, exact: true } ).click();
			await expect.poll( async () => ( await page.locator( panel ).boundingBox() ).height / ( await page.locator( '.pigment-layout' ).boundingBox() ).height ).toBeGreaterThan( 0.99 );
			await page.screenshot( { path: info.outputPath( width + '-mobile-' + label.toLowerCase() + '.png' ), animations: 'disabled' } );
		}
	}
} );


// The native opening animation scales the frame and its touch targets.
async function waitForDialogAnimation( dialog ) {
	await dialog.evaluate( async ( frame ) => {
		await Promise.all( frame.getAnimations().map( ( animation ) => animation.finished ) );
	} );
}

test( 'mobile scalar editors expose values without staging or losing native preset identity', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 390, height: 844 } );
	await page.goto( '/iframe.html?id=patterns-workspace--mobile&viewMode=story' );
	await page.locator( '.pigment-mobile-tabs' ).getByRole( 'button', { name: 'Inspect', exact: true } ).click();
	const inspector = page.locator( '.pigment-inspector' );
	await inspector.getByRole( 'button', { name: 'Typography', exact: true } ).click();
	const size = inspector.locator( '.pigment-field' ).filter( { has: page.getByText( 'Font Size', { exact: true } ) } ).first();
	const trigger = size.getByRole( 'button', { name: 'Font Size', exact: true } );
	await expect( trigger ).toContainText( '16px' );
	await expect( size.getByText( 'Inherited', { exact: true } ) ).toBeVisible();
	await expect( trigger ).toHaveAttribute( 'aria-expanded', 'false' );
	await expect( size.getByRole( 'spinbutton' ) ).toHaveCount( 0 );
	await expect( size.getByRole( 'radio' ) ).toHaveCount( 0 );
	expect( ( await trigger.boundingBox() ).height ).toBeGreaterThanOrEqual( 44 );
	expect( ( await size.boundingBox() ).height ).toBeLessThan( 100 );
	expect( await size.evaluate( ( node ) => node.scrollWidth <= node.clientWidth + 1 ) ).toBe( true );
	await trigger.click();
	const dialog = page.getByRole( 'dialog', { name: 'Font Size', exact: true } );
	await expect( dialog ).toBeVisible();
	await waitForDialogAnimation( dialog );
	await expect.poll( async () => ( await dialog.boundingBox() ).height ).toBeLessThan( 422 );
	const close = dialog.locator( '.components-modal__header' ).getByRole( 'button' );
	expect( ( await close.boundingBox() ).height ).toBeGreaterThanOrEqual( 44 );
	expect( ( await close.boundingBox() ).width ).toBeGreaterThanOrEqual( 44 );
	await expect( dialog.getByRole( 'radio', { name: 'Large', exact: true } ) ).toBeVisible();
	await dialog.getByRole( 'button', { name: 'Custom value…' } ).click();
	await dialog.getByRole( 'spinbutton' ).fill( '27' );
	await page.keyboard.press( 'Escape' );
	await expect( dialog ).toHaveCount( 0 );
	await expect( trigger ).toContainText( '16px' );
	await expect( size.getByText( 'Inherited', { exact: true } ) ).toBeVisible();
	await trigger.click();
	await dialog.getByRole( 'radio', { name: 'Large', exact: true } ).click();
	await expect( dialog ).toHaveCount( 0 );
	await expect( trigger ).toContainText( 'Large' );
	await expect( trigger ).toContainText( '32px' );
	await expect( size ).toHaveAttribute( 'data-source', 'override' );
	await trigger.click();
	await dialog.getByRole( 'button', { name: 'Custom value…' } ).click();
	await expect( dialog.getByRole( 'spinbutton' ) ).toHaveValue( '32' );
	await dialog.getByRole( 'spinbutton' ).fill( '24' );
	await dialog.getByRole( 'button', { name: 'Apply value', exact: true } ).click();
	await expect( dialog ).toHaveCount( 0 );
	await expect( trigger ).toContainText( '24px' );
	await size.getByRole( 'button', { name: 'Style sources: Font Size', exact: true } ).click();
	await page.getByRole( 'button', { name: 'Reset to inherited value' } ).click();
	await expect( trigger ).toContainText( '16px' );
	await expect( size.getByText( 'Inherited', { exact: true } ) ).toBeVisible();
	await page.setViewportSize( { width: 320, height: 800 } );
	const family = inspector.locator( '.pigment-field' ).filter( { has: page.getByText( 'Font Family', { exact: true } ) } ).first();
	const familyTrigger = family.getByRole( 'button', { name: 'Font Family', exact: true } );
	await expect( familyTrigger ).toContainText( 'Choose…' );
	expect( await family.evaluate( ( node ) => node.scrollWidth <= node.clientWidth + 1 ) ).toBe( true );
	await familyTrigger.click();
	const familyDialog = page.getByRole( 'dialog', { name: 'Font Family', exact: true } );
	await expect( familyDialog.getByRole( 'button', { name: 'Custom value…' } ) ).toHaveCount( 0 );
	await familyDialog.getByRole( 'textbox', { name: 'Font Family', exact: true } ).fill( 'Georgia, serif' );
	await familyDialog.getByRole( 'button', { name: 'Apply value', exact: true } ).click();
	await expect( familyDialog ).toHaveCount( 0 );
	await expect( familyTrigger ).toContainText( 'Georgia, serif' );
	await family.getByRole( 'button', { name: 'Style sources: Font Family', exact: true } ).click();
	await page.getByRole( 'button', { name: 'Reset to inherited value' } ).click();
	await expect( familyTrigger ).toContainText( 'Choose…' );
	await page.setViewportSize( { width: 1440, height: 900 } );
	await expect( size.locator( '.pigment-compact-value-trigger' ) ).toHaveCount( 0 );
	await expect( size.getByRole( 'button', { name: 'Custom value…' } ) ).toBeVisible();
} );

test( 'capture compact typography and contextual value editors at phone widths', async ( { page }, info ) => {
	for ( const width of [ 320, 390, 430 ] ) {
		await page.setViewportSize( { width, height: 844 } );
		await page.goto( '/iframe.html?id=patterns-workspace--mobile&viewMode=story' );
		await page.locator( '.pigment-mobile-tabs' ).getByRole( 'button', { name: 'Inspect', exact: true } ).click();
		const inspector = page.locator( '.pigment-inspector' );
		await inspector.getByRole( 'button', { name: 'Typography', exact: true } ).click();
		await page.evaluate( () => document.fonts.ready );
		await page.screenshot( { path: info.outputPath( width + '-mobile-compact-typography.png' ), animations: 'disabled' } );
		await inspector.locator( '.pigment-field' ).filter( { has: page.getByText( 'Font Size', { exact: true } ) } ).first().getByRole( 'button', { name: 'Font Size', exact: true } ).click();
		const dialog = page.getByRole( 'dialog', { name: 'Font Size', exact: true } );
		await expect( dialog ).toBeVisible();
		await page.screenshot( { path: info.outputPath( width + '-mobile-font-size-picker.png' ), animations: 'disabled' } );
		await dialog.getByRole( 'button', { name: 'Custom value…' } ).click();
		await page.screenshot( { path: info.outputPath( width + '-mobile-font-size-custom.png' ), animations: 'disabled' } );
		await page.keyboard.press( 'Escape' );
		await expect( dialog ).toHaveCount( 0 );
	}
} );


test( 'contextual mobile value dialogs fit content and keep custom actions reachable in landscape', { tag: '@merge' }, async ( { page } ) => {
	for ( const [ width, height ] of [ [ 320, 800 ], [ 430, 844 ], [ 852, 393 ] ] ) {
		await page.setViewportSize( { width, height } );
		await page.goto( '/iframe.html?id=patterns-workspace--mobile&viewMode=story' );
		await page.locator( '.pigment-mobile-tabs' ).getByRole( 'button', { name: 'Inspect', exact: true } ).click();
		const inspector = page.locator( '.pigment-inspector' );
		await inspector.getByRole( 'button', { name: 'Typography', exact: true } ).click();
		const trigger = inspector.locator( '.pigment-field' ).filter( { has: page.getByText( 'Font Size', { exact: true } ) } ).first().getByRole( 'button', { name: 'Font Size', exact: true } );
		await trigger.click();
		const dialog = page.getByRole( 'dialog', { name: 'Font Size', exact: true } );
		await expect( dialog ).toBeVisible();
		await waitForDialogAnimation( dialog );
		await expect.poll( async () => ( await dialog.boundingBox() ).height ).toBeLessThan( Math.min( height - 16, 422 ) );
		await dialog.getByRole( 'button', { name: 'Custom value…' } ).click();
		const number = dialog.getByRole( 'spinbutton' );
		await number.fill( '22' );
		const apply = dialog.getByRole( 'button', { name: 'Apply value', exact: true } );
		await apply.scrollIntoViewIfNeeded();
		const bounds = await dialog.boundingBox();
		expect( bounds.x ).toBeGreaterThanOrEqual( 0 );
		expect( bounds.x + bounds.width ).toBeLessThanOrEqual( width + 1 );
		expect( bounds.y ).toBeGreaterThanOrEqual( 0 );
		expect( bounds.y + bounds.height ).toBeLessThanOrEqual( height + 1 );
		await expect( apply ).toBeInViewport();
		await apply.click();
		await expect( dialog ).toHaveCount( 0 );
		await expect( trigger ).toContainText( '22px' );
	}
} );


test( 'property provenance popover has readable width and retains contextual sources for overridden values', { tag: '@merge' }, async ( { page }, info ) => {
	await page.setViewportSize( { width: 1440, height: 900 } );
	await page.goto( '/iframe.html?id=patterns-workspace--property-sources&viewMode=story' );
	const inspector = page.locator( '.pigment-inspector' );
	await inspector.getByRole( 'button', { name: 'Colour', exact: true } ).click();
	const field = inspector.locator( '.pigment-field' ).filter( { has: page.getByRole( 'button', { name: 'Background', exact: true } ) } );
	const trigger = field.getByRole( 'button', { name: 'Style sources: Background', exact: true } );
	await expect( trigger ).toHaveText( 'Inherited' );
	await trigger.click();
	const details = page.locator( '.pigment-change-popover' ).filter( { hasText: 'Resolved here' } ).last();
	await expect( details ).toBeVisible();
	await expect.poll( async () => ( await details.boundingBox() ).width ).toBeGreaterThanOrEqual( 240 );
	await expect( details ).toContainText( 'WordPress base' );
	await page.screenshot( { path: info.outputPath( 'desktop-property-sources.png' ), animations: 'disabled' } );
	await page.keyboard.press( 'Escape' );
	await expect( trigger ).toHaveAttribute( 'aria-expanded', 'false' );
	await expect( details ).toBeHidden();
	await field.getByRole( 'button', { name: 'Background', exact: true } ).click();
	const picker = page.getByRole( 'dialog', { name: 'Background' } );
	await picker.getByRole( 'button', { name: 'Tokens', exact: true } ).click();
	await picker.getByRole( 'button', { name: /Moss/ } ).click();
	await expect( field ).toHaveAttribute( 'data-source', 'override' );
	await expect( trigger ).toHaveText( '' );
	await expect( trigger ).toHaveAttribute( 'aria-description', 'Override' );
	await trigger.click();
	await expect( details ).toContainText( 'Design' );
	await expect( details ).toContainText( 'var:preset|color|moss' );
	await page.keyboard.press( 'Escape' );
	await expect( trigger ).toHaveAttribute( 'aria-expanded', 'false' );
	await expect( details ).toBeHidden();
	await field.getByRole( 'button', { name: 'Style sources: Background', exact: true } ).click();
	await page.getByRole( 'button', { name: 'Reset to inherited value' } ).click();
	await expect( field ).toHaveAttribute( 'data-source', 'inherited' );
	await expect( trigger ).toHaveText( 'Inherited' );
} );

test( 'frame selection uses a neutral header and scalable outline; elements retain attached labels', { tag: '@merge' }, async ( { page } ) => {
	for ( const width of [ 1440, 390 ] ) {
		await page.setViewportSize( { width, height: 900 } );
		await page.goto( '/iframe.html?id=patterns-workspace--canvas-tools&viewMode=story' );
		const frame = page.locator( '.pigment-preview-card' ).first();
		const viewport = frame.locator( '.pigment-frame-viewport' );
		const name = frame.locator( '.pigment-frame-name' );
		const expectRadius = async ( locator, property ) => {
			await expect.poll( async () => {
				const frameWidth = await frame.evaluate( ( node ) => node.getBoundingClientRect().width );
				const actual = await locator.evaluate( ( node, key ) => parseFloat( getComputedStyle( node ).getPropertyValue( key ) ), property );
				return Math.abs( actual - Math.min( 8, Math.max( 2, frameWidth / 100 ) ) );
			} ).toBeLessThan( 0.02 );
		};
		await expect( viewport ).toHaveCSS( 'outline-color', 'rgb(48, 48, 232)' );
		await expect( viewport ).toHaveCSS( 'outline-width', '2px' );
		await expectRadius( viewport, 'border-top-left-radius' );
		await expectRadius( viewport, 'border-bottom-right-radius' );
		await expect( name ).toHaveCSS( 'background-color', 'rgba(0, 0, 0, 0)' );
		await expect( name ).toHaveCSS( 'color', 'rgb(16, 16, 20)' );
		await frame.locator( 'h2' ).click();
		const selection = frame.locator( '.pigment-preview-selection' );
		await expect( selection ).toBeVisible();
		await expect( selection ).toHaveCSS( 'border-top-left-radius', '0px' );
		await expectRadius( selection, 'border-bottom-right-radius' );
		await expectRadius( selection.locator( 'span' ), 'border-top-left-radius' );
		await expect( selection.locator( 'span' ) ).toHaveCSS( 'background-color', 'rgb(48, 48, 232)' );
		await expect( viewport ).toHaveCSS( 'outline-width', '1px' );
		await expect( name ).toHaveCSS( 'background-color', 'rgba(0, 0, 0, 0)' );
		await name.click();
		await page.getByRole( 'dialog', { name: 'Choose preview content' } ).getByRole( 'button', { name: 'Cancel' } ).click();
		await expect( selection ).toHaveCount( 0 );
		await expect( viewport ).toHaveCSS( 'outline-width', '2px' );
		await expect( name ).toHaveCSS( 'background-color', 'rgba(0, 0, 0, 0)' );
		if ( width === 1440 ) {
			await page.getByRole( 'button', { name: 'Canvas', exact: true } ).click();
			await page.getByRole( 'button', { name: 'Zoom out' } ).click();
			await expectRadius( viewport, 'border-bottom-right-radius' );
			await expectRadius( viewport, 'border-top-left-radius' );
			await expect( name ).toHaveCSS( 'background-color', 'rgba(0, 0, 0, 0)' );
		}
	}
} );

test( 'element scope is explicit and breadcrumb navigation selects blocks', { tag: '@merge' }, async ( { page }, info ) => {
	for ( const width of [ 1000, 390 ] ) {
		await page.setViewportSize( { width, height: 844 } );
		await page.goto( '/iframe.html?id=patterns-workspace--selection-provenance&viewMode=story' );
		const inspector = page.locator( '.pigment-inspector' );
		const provenance = inspector.locator( '.pigment-selection-provenance' );
		const scope = inspector.getByLabel( 'Editing styles for', { exact: true } );
		const state = inspector.getByLabel( 'State', { exact: true } );
		await expect( provenance.getByRole( 'button', { name: 'Group', exact: true } ) ).toHaveCount( 2 );
		await expect( provenance.getByText( 'Link' ) ).toHaveCount( 0 );
		await expect( scope ).toHaveValue( JSON.stringify( [ 'elements', 'link' ] ) );
		await scope.selectOption( { label: 'Link elements in Quote blocks' } );
		await state.selectOption( ':hover' );
		await inspector.getByLabel( 'Block style variation' ).selectOption( 'plain' );
		await expect( scope ).toHaveValue( JSON.stringify( [ 'blocks', 'core/quote', 'variations', 'plain', 'elements', 'link' ] ) );
		await expect( state ).toHaveValue( ':hover' );
		const pin = inspector.getByRole( 'button', { name: 'Pin hover preview to Home' } );
		await expect( pin ).toBeEnabled();
		await pin.click();
		await expect( inspector.getByRole( 'button', { name: 'Preview pinned to Home' } ) ).toBeDisabled();
		await page.screenshot( { path: info.outputPath( `pinned-preview-${ width }.png` ), animations: 'disabled' } );
		await state.selectOption( ':focus' );
		await expect( inspector.getByRole( 'button', { name: 'Pin focus preview to Home' } ) ).toBeEnabled();
		await state.selectOption( ':hover' );
		await expect( inspector.getByRole( 'button', { name: 'Preview pinned to Home' } ) ).toBeDisabled();
		await expect( provenance.getByRole( 'button', { name: 'Quote' } ) ).toBeVisible();
		if ( width === 390 ) {
			await page.locator( '.pigment-mobile-tabs' ).getByRole( 'button', { name: 'Canvas' } ).click();
		}
		await page.getByRole( 'link', { name: 'Navigation link' } ).click();
		if ( width === 390 ) {
			await page.locator( '.pigment-mobile-tabs' ).getByRole( 'button', { name: 'Inspect' } ).click();
		}
		await expect( provenance ).toHaveText( 'Navigation' );
		await expect( scope ).toHaveValue( JSON.stringify( [ 'elements', 'link' ] ) );
		await expect( state ).toHaveValue( ':hover' );
		await scope.selectOption( { label: 'Link elements in Navigation blocks' } );
		await provenance.getByRole( 'button', { name: 'Navigation' } ).click();
		await expect( inspector.getByRole( 'heading', { name: 'Navigation' } ) ).toBeVisible();
		await expect( inspector.getByText( 'All Navigation blocks', { exact: true } ) ).toHaveCount( 0 );
		await expect( state ).toHaveCount( 0 );
		if ( width === 390 ) {
			await page.locator( '.pigment-mobile-tabs' ).getByRole( 'button', { name: 'Canvas' } ).click();
		}
		await page.getByRole( 'button', { name: 'Browse global link' } ).click();
		if ( width === 390 ) {
			await page.locator( '.pigment-mobile-tabs' ).getByRole( 'button', { name: 'Inspect' } ).click();
		}
		await expect( provenance ).toHaveCount( 0 );
		await expect( inspector.getByText( 'All Link elements', { exact: true } ) ).toHaveCount( 0 );
		await expect( state ).toBeVisible();
	}
} );

test( 'frame header selects preview content and renderer without exposing dimensions', { tag: '@merge' }, async ( { page } ) => {
	for ( const width of [ 1000, 390 ] ) {
		await page.setViewportSize( { width, height: 844 } );
		await page.goto( '/iframe.html?id=patterns-workspace--canvas-tools&viewMode=story' );
		const frame = page.locator( '.pigment-preview-card' ).first();
		const header = frame.locator( '.pigment-frame-bar' );
		await expect( header ).not.toContainText( '480 × 385' );
		await expect( header.getByRole( 'button', { name: 'Edit frame' } ) ).toBeVisible();
		const source = header.getByRole( 'button', { name: 'Choose preview content for Home · desktop' } );
		await expect( source ).toBeVisible();
		if ( width === 390 ) {
			await expect( source ).toHaveCSS( 'min-height', '44px' );
		}
		await source.click();
		const content = page.getByRole( 'dialog', { name: 'Choose preview content' } );
		await expect( content ).toBeVisible();
		await expect( content.getByLabel( 'Viewport width (px)' ) ).toHaveCount( 0 );
		await expect( content.getByText( 'Advanced', { exact: true } ) ).toHaveCount( 0 );
		await content.getByLabel( 'Source', { exact: true } ).selectOption( 'post' );
		await content.getByRole( 'combobox', { name: 'Post or page' } ).fill( 'About' );
		await content.getByRole( 'option', { name: 'About' } ).click();
		await content.getByRole( 'button', { name: 'Cancel' } ).click();
		await source.click();
		await expect( content.getByLabel( 'Source', { exact: true } ) ).toHaveValue( 'style-book' );
		await content.getByLabel( 'Source', { exact: true } ).selectOption( 'post' );
		await content.getByRole( 'combobox', { name: 'Post or page' } ).fill( 'About' );
		await content.getByRole( 'option', { name: 'About' } ).click();
		await content.getByRole( 'button', { name: 'Save changes' } ).click();
		await expect( content ).toHaveCount( 0 );
		await header.getByRole( 'button', { name: 'Preview renderer: Editor' } ).click();
		const renderer = page.getByRole( 'group', { name: 'Preview renderer' } );
		await renderer.getByRole( 'button', { name: 'Front end' } ).click();
		await expect( header.getByRole( 'button', { name: 'Preview renderer: Front end' } ) ).toBeVisible();
		await header.getByRole( 'button', { name: 'Edit frame' } ).click();
		const settings = page.getByRole( 'dialog', { name: 'Edit frame' } );
		await expect( settings.getByLabel( 'Source', { exact: true } ) ).toHaveValue( 'post' );
		await expect( settings.getByRole( 'combobox', { name: 'Post or page' } ) ).toHaveValue( 'About' );
		await expect( settings.getByLabel( 'Viewport width (px)' ) ).toHaveValue( '480' );
		await settings.getByText( 'Advanced', { exact: true } ).click();
		await expect( settings.getByRole( 'button', { name: 'Front end', exact: true } ) ).toHaveAttribute( 'aria-pressed', 'true' );
		await settings.getByRole( 'button', { name: 'Cancel' } ).click();
		await page.getByRole( 'button', { name: 'Next frame' } ).click();
		await expect( header.getByRole( 'button', { name: /Preview renderer:/ } ) ).toHaveCount( 0 );
	}
} );

test( 'mobile search clears, refocuses and keeps each result tappable', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 320, height: 640 } );
	await page.goto( '/iframe.html?id=primitives-controls--search&viewMode=story' );
	const search = page.getByRole( 'searchbox', { name: 'Search properties' } );
	await search.fill( 'A long property name in the typography settings' );
	const reset = page.getByRole( 'button', { name: 'Reset search' } );
	const bounds = await reset.boundingBox();
	expect( bounds.width ).toBeGreaterThanOrEqual( 44 );
	expect( bounds.height ).toBeGreaterThanOrEqual( 44 );
	await reset.click();
	await expect( search ).toHaveValue( '' );
	await expect( search ).toBeFocused();

	const content = page.getByRole( 'combobox', { name: 'Content' } );
	await content.click();
	const input = await content.boundingBox();
	expect( input.height ).toBeGreaterThanOrEqual( 44 );
	const results = page.getByRole( 'option' );
	await expect( results ).toHaveCount( 3 );
	let bottom = input.y + input.height;
	for ( const result of await results.all() ) {
		const row = await result.boundingBox();
		expect( row.height ).toBeGreaterThanOrEqual( 44 );
		expect( row.y ).toBeGreaterThanOrEqual( bottom );
		bottom = row.y + row.height;
	}
	await content.press( 'ArrowDown' );
	await content.press( 'Enter' );
	await expect( content ).toHaveValue( 'About' );
} );

test( 'gradient CSS errors link to the textarea and shadow reorder uses an icon', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 320, height: 800 } );
	await page.goto( '/iframe.html?id=property-fields-background-and-effects--gradient&viewMode=story' );
	await page.getByRole( 'button', { name: 'CSS', exact: true } ).click();
	const css = page.getByRole( 'textbox', { name: 'Gradient CSS' } );
	await css.fill( 'url(https://example.test/bg.png)' );
	await expect( css ).toHaveAttribute( 'aria-invalid', 'true' );
	await expect( css ).toHaveAccessibleErrorMessage( 'Enter a valid CSS gradient without URLs.' );
	await expect( page.getByRole( 'status' ) ).toHaveCSS( 'color', 'rgb(164, 38, 44)' );
	await expect( page.getByRole( 'button', { name: 'Apply value' } ) ).toBeDisabled();

	await page.goto( '/iframe.html?id=property-fields-background-and-effects--shadow&viewMode=story' );
	await page.getByRole( 'button', { name: 'Edit shadow layers…' } ).click();
	const moveButtons = page.getByRole( 'button', { name: 'Move shadow up' } );
	await expect( moveButtons ).toHaveCount( 2 );
	await expect( moveButtons.first() ).toBeDisabled();
	const second = moveButtons.nth( 1 );
	await expect( second.locator( 'svg' ) ).toHaveCount( 1 );
	const box = await second.boundingBox();
	expect( box.width ).toBeGreaterThanOrEqual( 44 );
	expect( box.height ).toBeGreaterThanOrEqual( 44 );
	const firstLayer = page.getByRole( 'textbox', { name: 'Shadow layer 1' } );
	const secondLayer = page.getByRole( 'textbox', { name: 'Shadow layer 2' } );
	const beforeFirst = await firstLayer.inputValue();
	const beforeSecond = await secondLayer.inputValue();
	await second.click();
	await expect( firstLayer ).toHaveValue( beforeSecond );
	await expect( secondLayer ).toHaveValue( beforeFirst );
} );

test( 'mobile textarea and segmented primitives preserve touch targets', { tag: '@merge' }, async ( { page } ) => {
	await page.setViewportSize( { width: 320, height: 720 } );
	await page.goto( '/iframe.html?id=primitives-controls--inputs&viewMode=story' );
	const css = page.getByRole( 'textbox', { name: 'Custom CSS' } );
	await expect( css ).toBeVisible();
	expect( ( await css.boundingBox() ).height ).toBeGreaterThanOrEqual( 44 );
	const mode = page.getByRole( 'group', { name: 'Mode' } );
	const simple = mode.getByRole( 'button', { name: 'Simple', exact: true } );
	const advanced = mode.getByRole( 'button', { name: 'Advanced', exact: true } );
	await expect( simple ).toHaveAttribute( 'aria-pressed', 'true' );
	expect( ( await simple.boundingBox() ).height ).toBeGreaterThanOrEqual( 44 );
	expect( ( await advanced.boundingBox() ).height ).toBeGreaterThanOrEqual( 44 );
	await advanced.click();
	await expect( advanced ).toHaveAttribute( 'aria-pressed', 'true' );
} );

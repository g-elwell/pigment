import { test, expect } from '@playwright/test';
import { openWorkspace } from './workspace.mjs';

test( '[NAV-005] native WordPress specimens render inherited interaction styles', async ( { page }, testInfo ) => {
	page.on( 'pageerror', ( error ) => console.log( 'Browser error:', error.message ) );
	const admin = await openWorkspace( page, { minimized: !! process.env.PLAYGROUND_README_MEDIA } );

	const cardNamed = ( name ) => admin.locator( '.pigment-preview-card' ).filter( {
		has: admin.locator( '.pigment-frame-name', { hasText: name } ),
	} );
	const card = cardNamed( /^Homepage – Desktop$/ );
	const toolbar = admin.locator( '.pigment-floating-tools' );
	const navigation = toolbar.getByRole( 'group', { name: 'Frame navigation' } );
	await expect( toolbar.getByRole( 'button', { name: 'Canvas', exact: true } ) ).toHaveAttribute( 'aria-pressed', 'true' );
	await expect( admin.locator( '.pigment-frame-name' ) ).toHaveText( [
		'Style guide – Editor', 'Typography', 'Button – Default', 'Button – Hover', 'Image', 'Quote',
		'Style guide – Front end', 'Homepage – Desktop', 'Homepage – Tablet', 'Homepage – Mobile',
	] );
	// Playground's outer dock can overlap the floating toolbar. Use keyboard activation.
	await toolbar.getByRole( 'button', { name: 'Focus', exact: true } ).press( 'Enter' );
	await expect( toolbar.getByRole( 'button', { name: 'Focus', exact: true } ) ).toHaveAttribute( 'aria-pressed', 'true' );
	await expect( admin.locator( '.pigment-frame-name' ) ).toHaveText( [ 'Style guide – Editor' ] );
	await expect( navigation ).toContainText( '1 / 10' );
	await navigation.getByRole( 'button', { name: 'Next frame' } ).press( 'Enter' );
	await expect( admin.locator( '.pigment-frame-name' ) ).toHaveText( [ 'Typography' ] );
	await navigation.getByRole( 'button', { name: 'Previous frame' } ).press( 'Enter' );
	await expect( admin.locator( '.pigment-frame-name' ) ).toHaveText( [ 'Style guide – Editor' ] );
	await toolbar.getByRole( 'button', { name: 'Canvas', exact: true } ).press( 'Enter' );
	await card.scrollIntoViewIfNeeded();
	await expect( card ).toHaveCount( 1 );
	const iframe = card.locator( 'iframe[title="Front-end preview"]' );
	await expect( iframe ).toBeVisible();
	const front = card.frameLocator( 'iframe[title="Front-end preview"]' );
	await expect( front.getByRole( 'heading', { name: 'Design with intention.' } ) ).toBeVisible();
	await page.screenshot( { path: testInfo.outputPath( 'homepage.png' ) } );

	// The expected content alone is insufficient: require the actual theme template
	// parts, not the application's frame header or a content-only BlockPreview.
	const header = front.locator( '.wp-site-blocks header' ).first();
	const footer = front.locator( '.wp-site-blocks footer' ).last();
	console.log( 'Template landmarks:', await front.locator( 'body' ).evaluate( ( body ) => ( {
		headers: body.querySelectorAll( '.wp-site-blocks header' ).length,
		footers: body.querySelectorAll( '.wp-site-blocks footer' ).length,
		templateParts: body.querySelectorAll( '[data-pigment-block="core/template-part"]' ).length,
		bodyClass: body.className,
		viewportHeight: body.ownerDocument.defaultView.innerHeight,
		documentHeight: body.ownerDocument.documentElement.scrollHeight,
	} ) ) );
	await expect( header, 'Native theme header is missing' ).toBeVisible();
	await expect( footer, 'Native theme footer is missing' ).toBeVisible();
	await footer.scrollIntoViewIfNeeded();
	await page.screenshot( { path: testInfo.outputPath( 'homepage-footer.png' ) } );

	for ( const [ name, width ] of [ [ /^Homepage – Tablet$/, 768 ], [ /^Homepage – Mobile$/, 390 ] ] ) {
		const responsive = cardNamed( name );
		await responsive.scrollIntoViewIfNeeded();
		const responsiveFrame = responsive.locator( 'iframe[title="Front-end preview"]' );
		await expect( responsiveFrame ).toBeVisible();
		expect( await responsiveFrame.evaluate( ( node ) => node.clientWidth ) ).toBe( width );
		const native = responsive.frameLocator( 'iframe[title="Front-end preview"]' );
		await expect( native.getByRole( 'heading', { name: 'Design with intention.' } ) ).toBeVisible();
		await expect( native.locator( '.wp-site-blocks header' ).first() ).toBeVisible();
		await expect( native.locator( '.wp-site-blocks footer' ).last() ).toBeVisible();
	}

	const frontGuide = cardNamed( /^Style guide – Front end$/ );
	await frontGuide.scrollIntoViewIfNeeded();
	const guide = frontGuide.frameLocator( 'iframe[title="Front-end preview"]' );
	for ( let level = 1; level <= 6; level++ ) {
		await expect( guide.locator( 'h' + level ) ).toHaveText( 'Heading ' + level );
	}
	await expect( guide.getByText( 'an example link', { exact: true } ) ).toBeVisible();
	await expect( guide.getByText( 'Primary action', { exact: true } ) ).toBeVisible();
	await expect( guide.getByText( 'Secondary action', { exact: true } ) ).toBeVisible();

	// Use native front-end rendering as the reference, including variation CSS
	// that WordPress emits only when it renders a matching block.
	const buttonAppearance = ( locator ) => locator.evaluate( ( node ) => {
		const css = node.ownerDocument.defaultView.getComputedStyle( node );
		return {
			background: css.backgroundColor, image: css.backgroundImage, color: css.color,
			border: css.borderTop, radius: css.borderTopLeftRadius,
			font: css.fontFamily, weight: css.fontWeight,
		};
	} );
	const nativeOutline = await buttonAppearance( guide.locator( '.is-style-outline .wp-block-button__link' ) );
	const nativeFill = await buttonAppearance( guide.locator( '.wp-block-button__link' ).first() );
	expect( nativeOutline ).not.toEqual( nativeFill );

	const editorGuide = cardNamed( /^Style guide – Editor$/ );
	await editorGuide.scrollIntoViewIfNeeded();
	const preview = editorGuide.locator( '.pigment-measured-preview' );
	await expect( preview ).toBeVisible();
	await expect( preview.locator( 'iframe' ) ).toBeAttached();
	const editor = preview.frameLocator( 'iframe' );
	for ( let level = 1; level <= 6; level++ ) {
		await expect( editor.locator( 'h' + level ) ).toHaveText( 'Heading ' + level );
	}
	await expect( editor.getByText( 'an example link', { exact: true } ) ).toBeVisible();
	await expect( editor.getByText( 'Primary action', { exact: true } ) ).toBeVisible();
	await expect( editor.getByText( 'Secondary action', { exact: true } ) ).toBeVisible();
	await expect.poll( () => buttonAppearance( editor.locator( '.is-style-outline .wp-block-button__link' ) ) ).toEqual( nativeOutline );
	await expect.poll( () => buttonAppearance( editor.locator( '.wp-block-button__link' ).first() ) ).toEqual( nativeFill );
	await page.screenshot( { path: testInfo.outputPath( 'style-guide.png' ) } );

	// Starter frames use native block examples, not a second rendering path.
	const typography = cardNamed( /^Typography$/ );
	await typography.scrollIntoViewIfNeeded();
	const typePreview = typography.locator( '.pigment-measured-preview' ).frameLocator( 'iframe' );
	for ( let level = 1; level <= 6; level++ ) {
		await expect( typePreview.locator( 'h' + level ) ).toHaveText( 'Code Is Poetry' );
	}

	// The style catalogue must work without a frame or editor-mode selection.
	await toolbar.getByRole( 'button', { name: 'Focus', exact: true } ).press( 'Enter' );
	const focusedName = await admin.locator( '.pigment-frame-name' ).innerText();
	const catalogue = admin.locator( '.pigment-style-targets' );
	await catalogue.getByRole( 'button', { name: 'Elements', exact: true } ).click();
	await catalogue.getByRole( 'button', { name: 'button', exact: true } ).click();
	const scope = admin.locator( '.pigment-inspector' );
	const stateControl = scope.getByLabel( 'State', { exact: true } );
	await stateControl.selectOption( ':hover' );
	const activeButton = cardNamed( focusedName ).frameLocator( 'iframe' ).locator( '.wp-block-button__link' ).first();
	await expect( activeButton ).toHaveAttribute( 'data-pigment-preview-state', /hover/ );
	await stateControl.selectOption( '' );
	await expect( activeButton ).not.toHaveAttribute( 'data-pigment-preview-state', /hover/ );
	await catalogue.getByRole( 'button', { name: 'heading', exact: true } ).click();
	await expect( admin.locator( '.pigment-frame-name' ) ).toHaveText( focusedName );
	await toolbar.getByRole( 'button', { name: 'Isolate', exact: true } ).press( 'Enter' );
	const isolate = admin.locator( '.pigment-isolate' );
	await expect( isolate.locator( '.pigment-specimen' ) ).toHaveCount( 6 );
	for ( let level = 1; level <= 6; level++ ) {
		const specimen = isolate.locator( '.pigment-specimen' ).nth( level - 1 );
		await expect( specimen.frameLocator( 'iframe' ).locator( 'h' + level ) ).toHaveText( 'Heading example' );
	}
	await isolate.getByRole( 'button', { name: 'H2', exact: true } ).click();
	await expect( admin.locator( '.pigment-inspector' ) ).toContainText( 'H2' );
	await catalogue.getByRole( 'button', { name: 'button', exact: true } ).click();
	await expect( isolate.getByRole( 'heading', { name: 'Button', exact: true } ) ).toBeVisible();
	await expect( isolate.getByRole( 'button', { name: 'hover', exact: true } ) ).toBeVisible();
	// Native theme declarations, not test-only styles, must create a visible
	// difference between default and hover in the element and inherited block.
	const stateButton = ( state, group = isolate.locator( '.pigment-specimen-section' ).first() ) => group.locator( '.pigment-specimen' ).filter( {
		has: admin.getByRole( 'button', { name: state, exact: true } ),
	} ).frameLocator( 'iframe' ).locator( '.wp-block-button__link' ).first();
	const style = ( locator ) => locator.evaluate( ( node ) => {
		const css = node.ownerDocument.defaultView.getComputedStyle( node );
		return [ css.backgroundColor, css.backgroundImage, css.color, css.opacity, css.borderTopColor, css.borderTopWidth, css.borderTopStyle, css.outlineColor, css.outlineStyle, css.outlineWidth, css.outlineOffset, css.textDecorationLine, css.boxShadow, css.fontFamily, css.fontSize, css.fontWeight ];
	} );
	const assertHover = async () => {
		const normal = stateButton( 'Default' );
		const hover = stateButton( 'hover' );
		await expect( normal ).toBeVisible();
		await expect( hover ).toHaveAttribute( 'data-pigment-preview-state', /hover/ );
		await expect( normal ).not.toHaveAttribute( 'data-pigment-preview-state', /hover/ );
		await expect.poll( () => style( hover ) ).not.toEqual( await style( normal ) );
	};
	await assertHover();
	await expect( stateButton( 'any-link' ) ).toHaveAttribute( 'data-pigment-preview-state', /any-link/ );
	await page.screenshot( { path: testInfo.outputPath( 'isolate-button.png' ) } );
	await catalogue.getByRole( 'button', { name: 'Blocks', exact: true } ).click();
	await catalogue.locator( '#pigment-targets-blocks' ).getByRole( 'button', { name: 'Button', exact: true } ).click();
	const outline = isolate.locator( '.pigment-specimen-section' ).filter( { has: admin.getByRole( 'heading', { name: /^outline$/i } ) } );
	await expect( outline ).toBeVisible();
	await expect( isolate.getByRole( 'heading', { name: /^fill$/i } ) ).toBeVisible();
	await expect.poll( () => isolate.locator( '.pigment-specimen iframe' ).first().evaluate( ( node ) => Math.abs( node.clientWidth - node.getBoundingClientRect().width ) ) ).toBeLessThan( 1 );
	await expect.poll( () => stateButton( 'Default' ).evaluate( ( node ) => {
		const rect = node.getBoundingClientRect();
		return Math.abs( rect.left + rect.right - node.ownerDocument.documentElement.clientWidth );
	} ) ).toBeLessThan( 2 );
	await assertHover();
	const outlineDefault = stateButton( 'Default', outline );
	const outlineHover = stateButton( 'hover', outline );
	await expect( outlineDefault.locator( '..' ) ).toHaveClass( /is-style-outline/ );
	await expect( outlineHover ).toHaveAttribute( 'data-pigment-preview-state', /hover/ );
	await expect( outlineDefault ).not.toHaveAttribute( 'data-pigment-preview-state', /hover/ );
	await expect.poll( () => style( outlineDefault ) ).not.toEqual( await style( stateButton( 'Default' ) ) );
	await expect.poll( () => buttonAppearance( outlineDefault ) ).toEqual( nativeOutline );
	// Hit the visible preview through its inert iframe, then select by keyboard.
	const hoverLabel = outline.getByRole( 'button', { name: 'hover', exact: true } );
	const hoverCard = outline.locator( '.pigment-specimen' ).filter( { has: admin.getByRole( 'button', { name: 'hover', exact: true } ) } );
	const previewArea = hoverCard.locator( ':scope > div' ).last();
	await expect( previewArea ).toBeVisible();
	const point = await previewArea.evaluate( ( area ) => ( {
		x: area.offsetLeft + area.offsetWidth / 2,
		y: area.offsetTop + area.offsetHeight / 2,
	} ) );
	await hoverLabel.click( { position: point } );
	await expect( hoverLabel ).toHaveAttribute( 'aria-pressed', 'true' );
	await expect( admin.locator( '.pigment-inspector' ) ).toContainText( 'Button / Outline' );
	await expect( stateControl ).toHaveValue( ':hover' );
	await outline.getByRole( 'button', { name: 'Default', exact: true } ).press( 'Enter' );
	await expect( hoverLabel ).toHaveAttribute( 'aria-pressed', 'false' );
	await expect( admin.locator( '.pigment-inspector' ) ).toContainText( 'Button / Outline' );
	const sourceInspector = admin.locator( '.pigment-inspector' );
	for ( const [ group, property ] of [ [ 'Typography', 'Font Size' ], [ 'Spacing', 'Padding' ], [ 'Border', 'Radius' ] ] ) {
		const section = sourceInspector.getByRole( 'button', { name: group, exact: true } );
		if ( await section.getAttribute( 'aria-expanded' ) !== 'true' ) {
			await section.click();
		}
		const trigger = sourceInspector.getByRole( 'button', { name: 'Style sources: ' + property, exact: true } );
		await trigger.click();
		const panel = admin.locator( '.pigment-change-popover' ).filter( { hasText: 'WordPress base' } ).last();
		await expect( panel ).toContainText( 'Resolved here' );
		await trigger.click();
		await expect( panel ).toHaveCount( 0 );
		await section.click();
	}
	const colourPanel = admin.locator( '.pigment-inspector' ).getByRole( 'button', { name: 'Colour', exact: true } );
	if ( await colourPanel.getAttribute( 'aria-expanded' ) !== 'true' ) {
		await colourPanel.click();
	}
	const sources = admin.getByRole( 'button', { name: 'Style sources: Text', exact: true } );
	await sources.click();
	const details = admin.locator( '.pigment-change-popover' ).filter( { hasText: 'WordPress base' } ).last();
	await expect( details ).toContainText( 'Resolved here' );
	expect( ( await details.boundingBox() ).width ).toBeGreaterThanOrEqual( 200 );
	await details.getByRole( 'button', { name: 'Global', exact: true } ).click();
	await expect( admin.locator( '.pigment-inspector' ) ).toContainText( 'Global' );
	await catalogue.locator( '#pigment-targets-blocks' ).getByRole( 'button', { name: 'Button', exact: true } ).click();
	await outline.getByRole( 'button', { name: 'Default', exact: true } ).press( 'Enter' );
	// Explicitly pin a specimen using the existing Add frame flow.
	const hoverSpecimen = isolate.locator( '.pigment-specimen-section' ).first().locator( '.pigment-specimen' ).filter( { has: admin.getByRole( 'button', { name: 'hover', exact: true } ) } );
	await hoverSpecimen.getByRole( 'button', { name: 'Add to canvas' } ).click();
	const frameDialog = admin.getByRole( 'dialog', { name: 'Add frame' } );
	await expect( frameDialog ).toBeVisible();
	// The modal hides background roles from the accessibility tree.
	await expect( isolate.locator( '.pigment-specimen-section' ).filter( { has: admin.locator( 'h2', { hasText: /^outline$/i } ) } ).locator( 'button[aria-pressed="true"]' ) ).toHaveText( 'Default' );
	await frameDialog.getByRole( 'textbox', { name: 'Name' } ).fill( 'Button hover' );
	await frameDialog.getByRole( 'button', { name: 'Add frame', exact: true } ).click();
	const pinned = cardNamed( /^Button hover$/ );
	await expect( pinned ).toBeVisible();
	await expect( pinned.frameLocator( 'iframe' ).locator( '.wp-block-button__link' ).first() ).toHaveAttribute( 'data-pigment-preview-state', /hover/ );
	await expect( admin.locator( '.pigment-frame-inspector' ).getByLabel( 'Preview state' ) ).toHaveValue( ':hover' );
	await admin.locator( '.pigment-frame-inspector' ).getByLabel( 'Preview state' ).selectOption( ':focus' );
	await expect( pinned.frameLocator( 'iframe' ).locator( '.wp-block-button__link' ).first() ).toHaveAttribute( 'data-pigment-preview-state', /focus/ );
	// Confirm the private pin actually survives a native WordPress page reload.
	await expect.poll( () => admin.evaluate( async () => {
		const id = window.wp.data.select( 'pigment/design' ).getEditor().id;
		const canvas = await window.wp.apiFetch( { path: '/pigment/v1/canvas/' + id + '?snapshot=1' } );
		return canvas.canvas.frames.find( ( frame ) => frame.name === 'Button hover' )?.previewState?.state;
	} ) ).toBe( ':focus' );
	await Promise.all( [
		admin.waitForNavigation( { waitUntil: 'domcontentloaded' } ),
		admin.evaluate( () => window.location.reload() ),
	] );
	await pinned.scrollIntoViewIfNeeded();
	await expect( pinned.frameLocator( 'iframe' ).locator( '.wp-block-button__link' ).first() ).toHaveAttribute( 'data-pigment-preview-state', /focus/ );
	await admin.getByRole( 'region', { name: 'Frames', exact: true } ).getByRole( 'button', { name: 'Button hover', exact: true } ).click();
	await expect( admin.locator( '.pigment-frame-inspector' ).getByLabel( 'Preview state' ) ).toHaveValue( ':focus' );
	await admin.locator( '.pigment-frame-inspector' ).getByRole( 'button', { name: 'Remove frame' } ).click();
	await admin.getByRole( 'region', { name: 'Frames', exact: true } ).getByRole( 'button', { name: focusedName, exact: true } ).click();
	await toolbar.getByRole( 'button', { name: 'Focus', exact: true } ).press( 'Enter' );
	await expect( admin.locator( '.pigment-frame-name' ) ).toHaveText( focusedName );
	await toolbar.getByRole( 'button', { name: 'Canvas', exact: true } ).press( 'Enter' );
	await expect( admin.locator( '.pigment-frame-name' ) ).toHaveCount( 10 );

	// The candidate must prove actual native persistence, not merely a fixture
	// changing its Live label. These writes occur only in the disposable site.
	const api = ( path, method = 'GET', data ) => admin.evaluate(
		async ( request ) => {
			try {
				return { ok: true, data: await window.wp.apiFetch( request ) };
			} catch ( error ) {
				return { ok: false, code: error.code, message: error.message };
			}
		},
		{ path: '/pigment/v1' + path, method, data }
	);
	const read = async () => {
		const result = await api( '/bootstrap' );
		expect( result.ok, result.message ).toBe( true );
		return result.data.live;
	};
	const initial = await read();
	expect( initial.status ).toBe( 'live' );
	// Editing the current user layer and saving progress must never write live.
	await admin.evaluate( () => {
		window.wp.data.dispatch( 'pigment/design' ).edit( [ 'styles', 'color', 'text' ], '#246135' );
	} );
	await admin.locator( '.pigment-design-switcher-toggle' ).click();
	await admin.getByRole( 'button', { name: 'Publish design…' } ).click();
	await expect( admin.getByRole( 'dialog' ) ).toContainText( 'Publishing updates the live website.' );
	await expect( admin.getByRole( 'button', { name: 'Publish changes', exact: true } ) ).toBeEnabled();
	await admin.getByRole( 'button', { name: 'Done', exact: true } ).click();
	expect( await read() ).toEqual( initial );
	await expect( admin.getByRole( 'button', { name: 'Save as draft', exact: true } ) ).toHaveClass( /is-secondary/ );
	await admin.getByRole( 'button', { name: 'Save as draft', exact: true } ).click();
	await expect( admin.locator( '.pigment-design-breadcrumb' ) ).toContainText( 'Draft' );
	expect( await read() ).toEqual( initial );
	const savedProgress = await api( '/designs' );
	expect( savedProgress.ok, savedProgress.message ).toBe( true );
	expect( savedProgress.data.some( ( item ) => JSON.parse( item.document ).styles.color?.text === '#246135' ) ).toBe( true );

	const candidateDoc = JSON.parse( initial.document );
	candidateDoc.styles.color = { ...candidateDoc.styles.color, text: '#123456' };
	const created = await api( '/designs', 'POST', {
		name: 'Lifecycle candidate',
		document: JSON.stringify( candidateDoc ),
		status: 'draft',
	} );
	expect( created.ok, created.message ).toBe( true );
	const draft = created.data;
	expect( draft.status ).toBe( 'draft' );
	expect( draft.id ).not.toBe( initial.id );
	expect( await read() ).toEqual( initial );

	// A stale draft write must never turn into a live edit.
	const wrongTarget = await api( '/designs/' + initial.id, 'POST', {
		...initial, status: 'draft',
	} );
	expect( wrongTarget.ok ).toBe( false );
	const wrongLive = await api( '/designs/' + draft.id, 'POST', {
		...draft, status: 'live',
	} );
	expect( wrongLive.ok ).toBe( false );
	const stale = await api( '/designs/' + draft.id + '/publish', 'POST', {
		revision: draft.revision,
		liveRevision: 'stale',
	} );
	expect( stale.ok ).toBe( false );
	expect( await read() ).toEqual( initial );

	const promotion = await api( '/designs/' + draft.id + '/publish', 'POST', {
		revision: draft.revision,
		liveRevision: initial.revision,
	} );
	expect( promotion.ok, promotion.message ).toBe( true );
	expect( promotion.data.live.id ).toBe( draft.id );
	expect( promotion.data.live.status ).toBe( 'live' );
	expect( promotion.data.designs.find( ( item ) => item.id === initial.id )?.status ).toBe( 'draft' );
	expect( promotion.data.designs.some( ( item ) => item.id === draft.id ) ).toBe( false );
	const current = await read();
	expect( current.id ).toBe( draft.id );
	expect( JSON.parse( current.document ) ).toEqual( JSON.parse( draft.document ) );

	// Saving the live record uses its actual ID, including after promotion.
	const edit = JSON.parse( current.document );
	edit.styles.color.text = '#654321';
	const saved = await api( '/designs/' + current.id, 'POST', {
		...current, document: JSON.stringify( edit ), status: 'live',
	} );
	expect( saved.ok, saved.message ).toBe( true );
	expect( saved.data.id ).toBe( current.id );
	expect( JSON.parse( ( await read() ).document ).styles.color.text ).toBe( '#654321' );
	const former = promotion.data.designs.find( ( item ) => item.id === initial.id );
	const restore = await api( '/designs/' + former.id + '/publish', 'POST', {
		revision: former.revision,
		liveRevision: saved.data.revision,
	} );
	expect( restore.ok, restore.message ).toBe( true );
	expect( restore.data.live.id ).toBe( initial.id );
	expect( restore.data.designs.find( ( item ) => item.id === draft.id )?.status ).toBe( 'draft' );
	expect( JSON.parse( ( await read() ).document ) ).toEqual( JSON.parse( initial.document ) );

	// Reload and exercise the production switcher and confirmation without
	// committing another publication. Browser screenshots are review evidence.
	// Wait for the actual new document, not the pre-reload switcher.
	await Promise.all( [
		admin.waitForNavigation( { waitUntil: 'domcontentloaded' } ),
		admin.evaluate( () => window.location.reload() ),
	] );
	const switcher = admin.locator( '.pigment-design-switcher-toggle' );
	const breadcrumb = admin.locator( '.pigment-design-breadcrumb' );
	await expect( breadcrumb ).toContainText( 'Live' );
	await expect.poll( async () => {
		const result = await api( '/designs' );
		return result.ok && result.data.some( ( item ) => item.id === draft.id && item.name === 'Lifecycle candidate' && item.status === 'draft' );
	}, { message: 'Saved draft must survive reload', timeout: 20000 } ).toBe( true );
	await switcher.click();
	await expect( switcher ).toHaveAttribute( 'aria-expanded', 'true' );
	await admin.getByRole( 'button', { name: 'Switch design', exact: true } ).click();
	const choice = admin.getByRole( 'button', { name: 'Lifecycle candidate Draft', exact: true } );
	await expect( choice ).toBeVisible( { timeout: 20000 } );
	await choice.click();
	await expect( breadcrumb ).toContainText( 'Draft' );
	await admin.locator( '.pigment-design-switcher-toggle' ).click();
	await admin.getByRole( 'button', { name: 'History and advanced', exact: true } ).click();
	await admin.getByRole( 'button', { name: 'Edit design JSON' } ).click();
	const edited = JSON.parse( ( await admin.getByRole( 'dialog' ).getByRole( 'textbox', { name: 'JSON' } ).inputValue() ) );
	edited.styles.typography = { ...edited.styles.typography, fontSize: '37px' };
	await admin.getByRole( 'dialog' ).getByRole( 'textbox', { name: 'JSON' } ).fill( JSON.stringify( edited ) );
	await admin.getByRole( 'button', { name: 'Apply document' } ).click();
	await switcher.click();
	await admin.locator( '.pigment-review-trigger' ).click();
	await admin.getByRole( 'dialog', { name: 'Unsaved changes' } ).getByRole( 'button', { name: 'Show in inspector' } ).click();
	const fontSizeChange = admin.getByRole( 'button', { name: 'Style sources: Font Size' } );
	await expect( fontSizeChange ).toBeVisible();
	await fontSizeChange.click();
	await admin.getByRole( 'button', { name: 'Restore saved value' } ).click();
	await switcher.click();
	await expect( admin.locator( '.pigment-review-trigger' ) ).toHaveCount( 0 );
	await admin.getByRole( 'button', { name: 'Publish design…' } ).click();
	await expect( admin.getByRole( 'dialog' ) ).toContainText( 'Live → Draft' );
	await expect( admin.getByRole( 'dialog' ) ).toContainText( 'Draft → Live' );
	await expect( admin.getByRole( 'dialog' ) ).toContainText( 'Changes to published styles' );
	await expect( admin.getByRole( 'dialog' ) ).toContainText( '#654321' );
	await page.screenshot( { path: testInfo.outputPath( 'publication-confirmation.png' ) } );
	await admin.getByRole( 'button', { name: 'Cancel', exact: true } ).click();
	await expect( breadcrumb ).toContainText( 'Draft' );
	expect( ( await read() ).id ).toBe( initial.id );
	// Use WordPress's native theme activation, not a Pigment-specific switcher.
	// Preserve the full stock-theme test above and verify that each installed
	// alternative opens a fresh native design without leaking another theme's drafts.
	const pigmentURL = admin.url();
	const themesURL = new URL( 'themes.php', pigmentURL ).href;
	for ( const slug of [ 'ipsum', 'suede', 'ollie', 'metis', 'prequel', 'abra', 'twentytwentyfive' ] ) {
		await admin.goto( themesURL, { waitUntil: 'domcontentloaded' } );
		const theme = admin.locator( '.theme[data-slug="' + slug + '"]' );
		await expect( theme ).toHaveCount( 1 );
		const activate = theme.locator( 'a.activate' );
		if ( await activate.count() ) {
			// Follow the nonce-bearing native action without relying on the
			// hover-only theme tile controls or the Playground dock.
			const href = await activate.getAttribute( 'href' );
			expect( href ).toBeTruthy();
			await admin.goto( new URL( href, admin.url() ).href, { waitUntil: 'domcontentloaded' } );
		}
		await admin.goto( pigmentURL, { waitUntil: 'domcontentloaded' } );
		await expect( admin.locator( '#pigment-root .pigment-preview-card' ).first() ).toBeVisible();
		await expect.poll( async () => {
			const result = await api( '/bootstrap' );
			return result.ok ? result.data.theme : result.message;
		} ).toBe( slug );
		const active = await read();
		const designs = await api( '/designs' );
		expect( designs.ok, designs.message ).toBe( true );
		if ( slug === 'twentytwentyfive' ) {
			expect( active.id ).toBe( initial.id );
			expect( designs.data.some( ( item ) => item.id === draft.id ) ).toBe( true );
		} else {
			expect( active.id ).not.toBe( initial.id );
			expect( designs.data.some( ( item ) => item.id === draft.id ) ).toBe( false );
		}
		await admin.getByRole( 'button', { name: 'Tokens', exact: true } ).click();
		await expect( admin.locator( '.pigment-inspector' ).getByRole( 'heading', { name: 'Tokens', exact: true } ) ).toBeVisible();
		const tokenInspector = admin.locator( '.pigment-inspector' );
		await tokenInspector.getByRole( 'button', { name: 'Colours', exact: true } ).click();
		const themeGroup = tokenInspector.locator( '[data-token-group="theme"]' );
		if ( slug === 'abra' ) {
			await expect( tokenInspector.getByRole( 'button', { name: 'Colours', exact: true } ) ).toHaveAttribute( 'aria-expanded', 'true' );
			await expect( themeGroup ).toHaveCount( 0 );
			continue;
		}
		await expect( themeGroup.locator( ':scope > .pigment-disclosure-trigger' ) ).toHaveAttribute( 'aria-expanded', 'true' );
		await expect( themeGroup.locator( '.pigment-palette-tile' ).first() ).toBeVisible();
		const coreGroup = tokenInspector.locator( '[data-token-group="default"]' );
		if ( await coreGroup.count() ) {
			await expect( coreGroup.locator( ':scope > .pigment-disclosure-trigger' ) ).toHaveAttribute( 'aria-expanded', 'false' );
		}
		const palette = await admin.evaluate( () => window.wp.data.select( 'pigment/design' ).getBootstrap().base.settings.color.palette.theme.map( ( entry ) => entry.name || entry.slug ) );
		await expect( themeGroup.locator( '.pigment-palette-tile' ) ).toHaveCount( palette.length );
	}
} );

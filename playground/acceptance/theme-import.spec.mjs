import { test, expect } from '@playwright/test';
import { openWorkspace } from '../workspace.mjs';

test( 'Compatible theme JSON imports into a draft and exports without losing declarations', async ( { page } ) => {
	const admin = await openWorkspace( page );
	const before = await admin.evaluate( async () => {
		const api = window.wp.apiFetch;
		return {
			theme: await api( { path: '/pigment/v1/theme-source' } ),
			live: ( await api( { path: '/pigment/v1/bootstrap' } ) ).live,
			drafts: await api( { path: '/pigment/v1/designs' } ),
		};
	} );
	const target = JSON.parse( before.theme.source );
	target.styles ??= {};
	target.styles.color ??= {};
	target.styles.color.text = '#123456';
	await admin.locator( '.pigment-design-switcher-toggle' ).click();
	await admin.getByRole( 'button', { name: 'Create draft', exact: true } ).click();
	const dialog = admin.getByRole( 'dialog', { name: 'Create draft' } );
	const input = dialog.getByLabel( 'Import theme.json', { exact: true } );
	const upload = ( document ) => input.setInputFiles( {
		name: 'theme.json',
		mimeType: 'application/json',
		buffer: Buffer.from( JSON.stringify( document ) ),
	} );
	const incompatible = { ...target, title: 'Unrepresentable theme metadata' };
	await upload( incompatible );
	await expect( dialog.getByText( /cannot be represented as overrides/ ) ).toBeVisible();
	await upload( target );
	await expect( dialog ).toHaveCount( 0 );
	const after = await admin.evaluate( async () => {
		const api = window.wp.apiFetch;
		return {
			editor: window.wp.data.select( 'pigment/design' ).getEditor(),
			exported: await window.wp.data.dispatch( 'pigment/design' ).exportTheme(),
			theme: await api( { path: '/pigment/v1/theme-source' } ),
			live: ( await api( { path: '/pigment/v1/bootstrap' } ) ).live,
			drafts: await api( { path: '/pigment/v1/designs' } ),
		};
	} );
	expect( after.editor.id ).toBe( 0 );
	expect( after.editor.document.styles.color.text ).toBe( '#123456' );
	expect( JSON.parse( after.exported.source ) ).toEqual( target );
	expect( after.theme ).toEqual( before.theme );
	expect( after.live ).toEqual( before.live );
	expect( after.drafts ).toEqual( before.drafts );

	// Verify the declaration affects a real native front-end document, not
	// just the persisted JSON or the editor's inspector state.
	const frames = admin.getByRole( 'region', { name: 'Frames', exact: true } );
	await frames.getByRole( 'button', { name: 'Homepage – Desktop', exact: true } ).click();
	const card = admin.locator( '.pigment-preview-card' ).filter( {
		has: admin.locator( '.pigment-frame-name', { hasText: /^Homepage – Desktop$/ } ),
	} );
	await card.scrollIntoViewIfNeeded();
	const front = card.frameLocator( 'iframe[title="Front-end preview"]' );
	await expect( front.locator( 'body' ) ).toHaveCSS( 'color', 'rgb(18, 52, 86)' );

	// Reset must remove the imported override from the same native renderer.
	await admin.locator( '.pigment-design-switcher-toggle' ).click();
	await admin.getByRole( 'button', { name: 'Manage design', exact: true } ).click();
	await admin.getByRole( 'button', { name: 'Reset to theme defaults', exact: true } ).click();
	await expect( front.locator( 'body' ) ).not.toHaveCSS( 'color', 'rgb(18, 52, 86)' );
} );

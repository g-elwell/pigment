import { test, expect } from '@playwright/test';
import { openWorkspace } from '../workspace.mjs';

test( 'Variation transfer preserves draft declarations and leaves published styles untouched', async ( { page } ) => {
	const admin = await openWorkspace( page );
	const snapshot = () => admin.evaluate( async () => {
		const data = window.wp.data.select( 'pigment/design' );
		const live = await window.wp.apiFetch( { path: '/pigment/v1/bootstrap' } );
		return { editor: data.getEditor(), live: live.live, version: live.version };
	} );
	const initial = await snapshot();
	const menu = async ( section ) => {
		await admin.locator( '.pigment-design-switcher-toggle' ).click();
		if ( section ) {
			await admin.getByRole( 'button', { name: section, exact: true } ).click();
		}
	};
	const variation = {
		version: initial.version,
		title: 'Transfer acceptance',
		styles: { color: { text: '#123456' } },
	};
	await menu();
	await admin.getByRole( 'button', { name: 'Create draft', exact: true } ).click();
	const dialog = admin.getByRole( 'dialog', { name: 'Create draft' } );
	await expect( dialog ).toBeVisible();
	await dialog.getByLabel( 'Import style variation JSON' ).setInputFiles( {
		name: 'transfer.json',
		mimeType: 'application/json',
		buffer: Buffer.from( JSON.stringify( variation ) ),
	} );
	await expect( dialog ).toHaveCount( 0 );
	await expect( admin.locator( '.pigment-design-name' ) ).toHaveText( variation.title );
	const imported = await snapshot();
	expect( imported.editor.id ).toBe( 0 );
	expect( imported.editor.document.styles.color.text ).toBe( '#123456' );
	expect( imported.live ).toEqual( initial.live );

	const exported = await admin.evaluate( () => window.wp.data.dispatch( 'pigment/design' ).exportTheme( true ) );
	expect( JSON.parse( exported.source ) ).toMatchObject( variation );
	expect( ( await snapshot() ).live ).toEqual( initial.live );

	await menu( 'Manage design' );
	await admin.getByRole( 'button', { name: 'Reset to theme defaults', exact: true } ).click();
	expect( ( await snapshot() ).editor.document ).toEqual( { version: initial.version, settings: {}, styles: {} } );
	await menu( 'History and advanced' );
	await admin.getByRole( 'button', { name: 'Undo', exact: true } ).click();
	expect( ( await snapshot() ).editor.document ).toEqual( imported.editor.document );

	await admin.getByRole( 'button', { name: 'Save draft', exact: true } ).click();
	await expect.poll( async () => ( await snapshot() ).editor.id ).toBeGreaterThan( 0 );
	expect( ( await snapshot() ).live ).toEqual( initial.live );
} );


test( 'Native theme styles can be browsed without writes and saved as independent drafts', async ( { page } ) => {
	const admin = await openWorkspace( page );
	const snapshot = () => admin.evaluate( async () => {
		const api = window.wp.apiFetch;
		const bootstrap = await api( { path: '/pigment/v1/bootstrap' } );
		return {
			editor: window.wp.data.select( 'pigment/design' ).getEditor(),
			live: bootstrap.live,
			version: bootstrap.version,
			variations: bootstrap.variations,
			drafts: await api( { path: '/pigment/v1/designs' } ),
		};
	} );
	const initial = await snapshot();
	expect( initial.variations.length ).toBeGreaterThan( 0 );
	const variation = initial.variations[ 0 ];
	const header = admin.locator( '.pigment-design-switcher-toggle' );
	const choose = async ( name ) => {
		await header.click();
		await admin.getByRole( 'button', { name: 'Switch design', exact: true } ).click();
		await admin.getByRole( 'group', { name: 'Theme styles' } ).getByRole( 'button', { name: name + ' Theme style', exact: true } ).first().click();
	};
	await choose( variation.name );
	await expect( header ).toContainText( 'Theme style' );
	const selected = await snapshot();
	expect( selected.editor.id ).toBe( 0 );
	expect( selected.editor.document ).toEqual( JSON.parse( variation.document ) );
	expect( selected.live ).toEqual( initial.live );
	expect( selected.drafts ).toEqual( initial.drafts );

	await admin.evaluate( () => window.wp.data.dispatch( 'pigment/design' ).edit( [ 'styles', 'color', 'text' ], '#123456' ) );
	await choose( 'Theme defaults' );
	const confirmation = admin.getByRole( 'dialog', { name: 'Discard unsaved changes?' } );
	await confirmation.getByRole( 'button', { name: 'Cancel' } ).click();
	expect( ( await snapshot() ).editor.document.styles.color.text ).toBe( '#123456' );
	await choose( 'Theme defaults' );
	await confirmation.getByRole( 'button', { name: 'Continue' } ).click();
	expect( ( await snapshot() ).editor.document ).toEqual( { version: initial.version, settings: {}, styles: {} } );
	await choose( variation.name );
	await admin.getByRole( 'button', { name: 'Save draft', exact: true } ).click();
	await expect.poll( async () => ( await snapshot() ).editor.id ).toBeGreaterThan( 0 );
	await expect( header ).toContainText( 'Draft' );
	const saved = await snapshot();
	expect( saved.editor.themeStyleKey ).toBeNull();
	expect( saved.live ).toEqual( initial.live );
	expect( saved.drafts.length ).toBe( initial.drafts.length + 1 );
} );

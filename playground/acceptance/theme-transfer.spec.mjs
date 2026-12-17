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

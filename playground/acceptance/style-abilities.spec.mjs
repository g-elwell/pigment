import { test, expect } from '@playwright/test';
import { openWorkspace } from '../workspace.mjs';

test( 'Native WordPress abilities edit only the intended draft and reject stale, live and unauthenticated writes', async ( { page }, testInfo ) => {
	const admin = await openWorkspace( page );
	const api = ( path, method = 'GET', data ) => admin.evaluate(
		async ( request ) => {
			try {
				return { ok: true, data: await window.wp.apiFetch( request ) };
			} catch ( error ) {
				return { ok: false, code: error.code, message: error.message };
			}
		},
		{ path, method, data }
	);
	const namespace = '/wp-abilities/v1/abilities/pigment/';
	const run = ( name, input ) => api( namespace + name + '/run', 'POST', { input } );
	const readLive = async () => {
		const result = await api( '/pigment/v1/bootstrap' );
		expect( result.ok, result.message ).toBe( true );
		return result.data.live;
	};
	const readDraft = async ( id ) => {
		const result = await api( '/pigment/v1/designs' );
		expect( result.ok, result.message ).toBe( true );
		const draft = result.data.find( ( item ) => item.id === id );
		expect( draft ).toBeDefined();
		return draft;
	};
	const live = await readLive();
	let draft, updated;
	await test.step( 'Discover the public core ability and create an independent draft', async () => {
		const discovery = await api( namespace + 'update-styles' );
		expect( discovery.ok, discovery.message ).toBe( true );
		expect( discovery.data.name ).toBe( 'pigment/update-styles' );
		const result = await run( 'create-style-draft', { name: 'Ability acceptance draft' } );
		expect( result.ok, result.message ).toBe( true );
		draft = result.data;
		expect( draft.status ).toBe( 'draft' );
		expect( draft.id ).not.toBe( live.id );
		expect( JSON.parse( draft.document ) ).toEqual( JSON.parse( live.document ) );
		expect( await readLive() ).toEqual( live );
	} );

	const set = ( colour ) => ( { operation: 'set', path: [ 'styles', 'color', 'text' ], valueJson: JSON.stringify( colour ) } );
	const edit = ( id, revision, changes ) => run( 'update-styles', { draftId: id, expectedRevision: revision, changes } );
	await test.step( 'Write a targeted override through the native ability', async () => {
		const result = await edit( draft.id, draft.revision, [ set( '#123456' ) ] );
		expect( result.ok, result.message ).toBe( true );
		updated = result.data;
		expect( updated.id ).toBe( draft.id );
		expect( updated.revision ).not.toBe( draft.revision );
		const expected = JSON.parse( draft.document );
		expected.styles.color = { ...expected.styles.color, text: '#123456' };
		expect( JSON.parse( updated.document ) ).toEqual( expected );
		expect( JSON.parse( ( await readDraft( draft.id ) ).document ) ).toEqual( expected );
		expect( await readLive() ).toEqual( live );
	} );

	await test.step( 'Reject stale and published targets without changing either record', async () => {
		const stale = await edit( draft.id, draft.revision, [ set( '#654321' ) ] );
		expect( stale.ok ).toBe( false );
		expect( stale.code ).toBe( 'pigment_conflict' );
		const published = await edit( live.id, live.revision, [ set( '#654321' ) ] );
		expect( published.ok ).toBe( false );
		expect( published.code ).toBe( 'pigment_not_found' );
		expect( await readDraft( draft.id ) ).toEqual( updated );
		expect( await readLive() ).toEqual( live );
	} );

	await test.step( 'Reject the same valid write when no REST authentication is supplied', async () => {
		// Use the same native WordPress instance, not a new Playground site.
		// No cookies, nonce or authorization header are sent with this request.
		const response = await admin.evaluate( async ( input ) => {
			const url = new URL( '../', location.href );
			url.searchParams.set( 'rest_route', '/wp-abilities/v1/abilities/pigment/update-styles/run' );
			const result = await fetch( url, {
				method: 'POST',
				credentials: 'omit',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify( { input } ),
			} );
			return { status: result.status, body: await result.json() };
		}, { draftId: draft.id, expectedRevision: updated.revision, changes: [ set( '#abcdef' ) ] } );
		expect( [ 401, 403 ], JSON.stringify( response.body ) ).toContain( response.status );
		expect( response.body.code ).toBeTruthy();
		expect( await readDraft( draft.id ) ).toEqual( updated );
		expect( await readLive() ).toEqual( live );
	} );

	await test.step( 'Reset the override and preserve the rest of the saved document', async () => {
		const reset = await edit( draft.id, updated.revision, [ { operation: 'reset', path: [ 'styles', 'color', 'text' ] } ] );
		expect( reset.ok, reset.message ).toBe( true );
		const expected = JSON.parse( updated.document );
		delete expected.styles.color.text;
		expect( JSON.parse( reset.data.document ) ).toEqual( expected );
		expect( JSON.parse( ( await readDraft( draft.id ) ).document ) ).toEqual( expected );
		expect( await readLive() ).toEqual( live );
		await testInfo.attach( 'verified-outcomes', { body: JSON.stringify( { draftId: draft.id, liveId: live.id, staleRejected: true, liveTargetRejected: true, unauthenticatedRejected: true, resetVerified: true }, null, 2 ), contentType: 'application/json' } );
	} );
} );

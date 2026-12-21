const { test } = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const { readFileSync } = require( 'node:fs' );
const { join } = require( 'node:path' );
const modulePromise = import( 'data:text/javascript;base64,' + readFileSync( join( __dirname, '../src/change-review.js' ) ).toString( 'base64' ) );

test( 'review groups tokens and native scoped style paths without losing identities', async () => {
	const { groupDesignChanges } = await modulePromise;
	const changes = [
		{ path: [ 'styles', 'blocks', 'core/button', 'variations', 'outline', '@mobile', 'elements', 'link', ':hover', 'color', 'text' ], kind: 'removed' },
		{ path: [ 'settings', 'color', 'palette', 'custom' ], tokenSlug: 'primary', kind: 'modified' },
		{ path: [ 'styles', 'typography', 'fontSize' ], kind: 'modified' },
		{ path: [ 'settings', 'custom', 'literal.key' ], kind: 'added' },
		{ path: [ 'styles', 'future', 'unknown' ], kind: 'added' },
	];
	const groups = groupDesignChanges( changes );
	assert.deepEqual( groups.map( ( group ) => group.section ), [ 'tokens', 'tokens', 'global', 'blocks' ] );
	assert.deepEqual( groups[ 3 ].target, changes[ 0 ].path.slice( 1, 9 ) );
	assert.deepEqual( groups[ 3 ].changes[ 0 ].location.field, [ 'color', 'text' ] );
	assert.equal( groups[ 3 ].changes[ 0 ].change, changes[ 0 ] );
	assert.equal( groups.flatMap( ( group ) => group.changes ).length, changes.length );
	assert.deepEqual( groups[ 1 ].changes[ 0 ].location.field, [ 'literal.key' ] );
} );

test( 'review destinations keep native target scope and choose a safe advanced fallback', async () => {
	const { reviewDestination, reviewPanel } = await modulePromise;
	const style = reviewDestination( { path: [ 'styles', 'blocks', 'core/button', 'variations', 'outline', ':hover', 'color', 'text' ] } );
	assert.deepEqual( style.selection, { type: 'style-target', target: [ 'blocks', 'core/button', 'variations', 'outline', ':hover' ] } );
	assert.equal( reviewPanel( style, { color: { text: null } } ), 'color' );
	assert.equal( reviewPanel( style, {} ), 'advanced' );
	const css = reviewDestination( { path: [ 'styles', 'css' ] } );
	assert.equal( reviewPanel( css, { css: null } ), 'css' );
	const token = reviewDestination( { path: [ 'settings', 'color', 'palette', 'custom' ], tokenSlug: 'brand' } );
	assert.deepEqual( token.selection, { type: 'tokens' } );
	assert.equal( token.tokenSlug, 'brand' );
	assert.equal( reviewPanel( token ), 'color/palette' );
	const unknown = reviewDestination( { path: [ 'settings', 'blocks', 'core/button', 'variations', 'outline', 'custom' ] } );
	assert.deepEqual( unknown.selection, { type: 'global-settings' } );
	assert.equal( reviewPanel( unknown, { blocks: {} } ), 'advanced' );
	assert.equal( reviewDestination( { path: [ 'name' ] } ), null );
} );

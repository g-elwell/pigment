const { test } = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const { readFileSync } = require( 'node:fs' );
const { join } = require( 'node:path' );
const modulePromise = import( 'data:text/javascript;base64,' + readFileSync( join( __dirname, '../src/selection.js' ) ).toString( 'base64' ) );
test( 'global and block selections expose Styles and Settings tabs', async () => {
	const { inspectorContext } = await modulePromise;
	for ( const [ type, mode ] of [ [ 'canvas', 'canvas' ], [ 'frame', 'frame' ], [ 'tokens', 'tokens' ] ] ) {
		assert.deepEqual( inspectorContext( { type }, 'settings' ), { mode, target: [], tabs: [] } );
	}
	assert.deepEqual( inspectorContext( { type: 'global-styles' } ), { mode: 'styles', target: [], tabs: [ 'styles', 'settings' ] } );
	assert.deepEqual( inspectorContext( { type: 'global-settings' } ), { mode: 'settings', target: [], tabs: [ 'styles', 'settings' ] } );
	const block = { type: 'block', frameId: 'f', blockName: 'core/heading', blockPath: [ 0, 1 ] };
	assert.deepEqual( inspectorContext( block ), { mode: 'styles', target: [ 'blocks', 'core/heading' ], tabs: [ 'styles', 'settings' ] } );
	assert.deepEqual( inspectorContext( block, 'settings' ).target, [ 'blocks', 'core/heading' ] );
	assert.equal( inspectorContext( { type: 'block', element: 'link' }, 'settings' ).mode, 'styles' );
} );
test( 'selection identity distinguishes repeated blocks and different frames', async () => {
	const { normalizeSelection, selectionKey, sameBlockPath, isPathAncestor } = await modulePromise;
	const block = { type: 'block', frameId: 'f', blockName: 'core/heading', blockPath: [ 0, 1 ] };
	assert.notEqual( selectionKey( block ), selectionKey( { ...block, blockPath: [ 0, 2 ] } ) );
	assert.notEqual( selectionKey( block ), selectionKey( { ...block, frameId: 'g' } ) );
	assert.deepEqual( normalizeSelection( { type: 'frame' } ), { type: 'canvas' } );
	assert.equal( sameBlockPath( null, null ), false );
	assert.equal( isPathAncestor( [ 0 ], [ 0, 1 ] ), true );
} );
test( 'preview hit testing never guesses which repeated block was clicked', async () => {
	const { uniqueBlockPath } = await modulePromise;
	const blocks = [ { name: 'core/group', innerBlocks: [ { name: 'core/heading', clientId: 'a' }, { name: 'core/heading', clientId: 'b' } ] } ];
	assert.equal( uniqueBlockPath( blocks, 'core/heading' ), null );
	assert.deepEqual( uniqueBlockPath( blocks, 'core/heading', 'b' ), [ 0, 1 ] );
	assert.deepEqual( uniqueBlockPath( blocks, 'core/group' ), [ 0 ] );
} );

test( 'frame independent style targets preserve native scope and state', async () => {
	const { normalizeSelection, inspectorContext } = await modulePromise;
	const selection = { type: 'style-target', target: [ 'blocks', 'core/navigation', 'elements', 'link', ':hover' ] };
	assert.deepEqual( normalizeSelection( selection ), selection );
	assert.deepEqual( inspectorContext( selection ), { mode: 'styles', target: selection.target, tabs: [] } );
	assert.deepEqual( normalizeSelection( { type: 'style-target', target: [ 'blocks', '__proto__' ] } ), { type: 'canvas' } );
	assert.equal( inspectorContext( { type: 'style-target', target: [ 'blocks', 'core/button' ] }, 'settings' ).mode, 'settings' );
} );

test( '[STYLES-003] responsive Global Styles targets retain native viewport keys without admitting arbitrary at-rules', async () => {
	const { normalizeSelection, baseStyleTarget, viewportScope } = await modulePromise;
	for ( const viewport of [ '@mobile', '@tablet' ] ) {
		const selection = { type: 'style-target', target: [ 'blocks', 'core/group', viewport, 'elements', 'link', ':hover' ] };
		assert.deepEqual( normalizeSelection( selection ), selection );
		assert.equal( viewportScope( selection.target ), viewport );
		assert.deepEqual( baseStyleTarget( selection.target ), [ 'blocks', 'core/group', 'elements', 'link' ] );
	}
	for ( const state of [ '@desktop', '@import', '@media' ] ) {
		assert.deepEqual( normalizeSelection( { type: 'style-target', target: [ 'blocks', 'core/group', state ] } ), { type: 'canvas' } );
	}
} );

test( 'style target parts round-trip native block, variation, element and viewport paths', async () => {
	const { styleTargetParts, buildStyleTarget } = await modulePromise;
	for ( const target of [
		[],
		[ 'blocks', 'core/button' ],
		[ 'blocks', 'core/button', 'variations', 'outline', '@mobile', 'elements', 'button', ':hover' ],
		[ 'elements', 'link', '@tablet' ],
		[ 'elements', 'button', ':focus' ],
	] ) {
		assert.deepEqual( buildStyleTarget( styleTargetParts( target ) ), target );
	}
} );

test( 'preview selection uses consistent semantic block and inline link identities', async () => {
	const { previewStyleIdentity } = await modulePromise;
	assert.deepEqual( previewStyleIdentity( 'frontend', 'core/button', 'button' ), { block: 'core/button', element: '' } );
	assert.deepEqual( previewStyleIdentity( 'blocks', 'core/button', 'button' ), { block: 'core/button', element: '' } );
	assert.deepEqual( previewStyleIdentity( 'frontend', 'core/group', '' ), { block: 'core/group', element: '' } );
	assert.deepEqual( previewStyleIdentity( 'blocks', '', 'link' ), { block: '', element: 'link' } );
} );

test( 'compatible instance navigation preserves applicable scope and state', async () => {
	const { compatiblePreviewTarget } = await modulePromise;
	const target = [ 'blocks', 'core/quote', 'elements', 'link', ':hover' ];
	assert.deepEqual( compatiblePreviewTarget( target, { element: 'link', ancestors: [ 'core/quote' ] } ), target );
	assert.deepEqual( compatiblePreviewTarget( target, { element: 'link', ancestors: [] } ), [ 'elements', 'link', ':hover' ] );
	assert.equal( compatiblePreviewTarget( target, { element: 'button' } ), null );
} );

test( 'preview instance identity distinguishes repeated elements', async () => {
	const { selectionKey } = await modulePromise;
	const selection = { type: 'block', frameId: 'f', element: 'link' };
	assert.notEqual( selectionKey( { ...selection, instanceId: 'a' } ), selectionKey( { ...selection, instanceId: 'b' } ) );
} );
test( 'preview restoration checks structural path and content', async () => {
	const { previewNodeIdentity, restorePreviewNode } = await modulePromise;
	const root = { children: [] };
	const link = ( text ) => ( { tagName: 'A', textContent: text, parentElement: root, getAttribute: () => null } );
	root.children = [ link( 'First' ), link( 'Second' ) ];
	const identity = previewNodeIdentity( root.children[ 1 ], root );
	root.children = [ link( 'First' ), link( 'Second' ) ];
	assert.equal( restorePreviewNode( root, identity ), root.children[ 1 ] );
	root.children = [ link( 'Second' ), link( 'First' ) ];
	assert.equal( restorePreviewNode( root, identity ), null );
} );

test( 'instance provenance preserves repeated nested blocks independently of scope', async () => {
	const { normalizeSelection, selectionInstancePath, previewBlockAncestors } = await modulePromise;
	const group = { parentElement: null, getAttribute: ( key ) => key === 'data-type' ? 'core/group' : null };
	const nested = { parentElement: group, getAttribute: ( key ) => key === 'data-type' ? 'core/group' : null };
	const quote = { parentElement: nested, getAttribute: ( key ) => key === 'data-pigment-block' ? 'core/quote' : null };
	const link = { parentElement: quote, getAttribute: () => null };
	const instance = normalizeSelection( { type: 'block', frameId: 'f', element: 'link', ancestors: previewBlockAncestors( link ) } );
	assert.deepEqual( instance.ancestors, [ 'core/quote', 'core/group', 'core/group' ] );
	assert.deepEqual( selectionInstancePath( instance ), [ [ 'blocks', 'core/group' ], [ 'blocks', 'core/group' ], [ 'blocks', 'core/quote' ] ] );
	assert.deepEqual( selectionInstancePath( { type: 'style-target', target: [ 'blocks', 'core/quote', 'elements', 'link' ] } ), [] );
	assert.deepEqual( selectionInstancePath( { type: 'block', frameId: 'f', element: 'link' } ), [] );
} );

test( 'breadcrumb resolves repeated marked blocks to the exact ancestor instance', async () => {
	const { ancestorSelection, contextualStyleTargets, previewStyleIdentity, previewElementName } = await modulePromise;
	const selection = { type: 'block', frameId: 'frame', element: 'link', ancestors: [ 'core/quote', 'core/group', 'core/group' ], ancestorInstances: [
		{ blockName: 'core/quote', instanceId: 'quote', blockPath: [ 0, 0, 0 ] },
		{ blockName: 'core/group', instanceId: 'inner', blockPath: [ 0, 0 ] },
		{ blockName: 'core/group', instanceId: 'outer', blockPath: [ 0 ] },
	] };
	assert.equal( ancestorSelection( selection, 1 ).instanceId, 'inner' );
	assert.deepEqual( ancestorSelection( selection, 2 ).blockPath, [ 0 ] );
	assert.equal( ancestorSelection( selection, 2 ).element, '' );
	assert.equal( ancestorSelection( selection, 3 ), null );
	assert.deepEqual( previewStyleIdentity( 'frontend', 'core/quote', 'link' ), { block: '', element: 'link' } );
	assert.equal( previewElementName( { tagName: 'A' }, 'core/button' ), 'button' );
	const targets = contextualStyleTargets( selection, [ 'elements', 'link', ':hover' ] );
	assert.deepEqual( targets, [
		[ 'elements', 'link' ],
		[ 'blocks', 'core/quote' ],
		[ 'blocks', 'core/quote', 'elements', 'link' ],
		[ 'blocks', 'core/group', 'elements', 'link' ],
	] );
	assert.deepEqual( contextualStyleTargets( { type: 'block', blockName: 'core/button', hitElement: 'button' }, [ 'blocks', 'core/button' ] ), [
		[ 'blocks', 'core/button' ],
		[ 'elements', 'button' ],
		[ 'blocks', 'core/button', 'elements', 'button' ],
	] );
} );

const { test } = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const modulePromise = import( require( './frames-module.cjs' ) );
test( '[CANVAS-002] frame source and renderer are independent and dimensions survive zoom', async () => {
 const { initialCanvas, makeFrame, changeCanvas } = await modulePromise;
 const start = initialCanvas();
 const frame = makeFrame( 'mobile', { source: 'template', renderer: 'frontend', width: 390, height: 844, record: 'theme//single' } );
 let canvas = changeCanvas( start, { type: 'add', frame } );
 canvas = changeCanvas( canvas, { type: 'zoom', zoom: 20 } );
 canvas = changeCanvas( canvas, { type: 'mode', mode: 'canvas' } );
 assert.deepEqual( canvas.frames.at( -1 ), frame );
 assert.equal( canvas.zoom, 20 );
 assert.equal( start.frames.length, 10 );
} );
test( '[COMPOSE-001] duplicate content and renderer changes do not affect the original', async () => {
 const { initialCanvas, makeFrame, changeCanvas } = await modulePromise;
 let canvas = { ...initialCanvas(), active: 'style-book', frames: [ makeFrame( 'style-book' ) ] };
 canvas = changeCanvas( canvas, { type: 'add', frame: makeFrame( 'copy', { ...canvas.frames[0], id: 'copy', markup: '<!-- wp:paragraph /-->' } ) } );
 canvas = changeCanvas( canvas, { type: 'update', id: 'copy', patch: { renderer: 'frontend', width: 390 } } );
 assert.equal( canvas.frames[0].renderer, 'editor' );
 assert.equal( canvas.frames[1].width, 390 );
 assert.equal( canvas.frames[1].markup, '<!-- wp:paragraph /-->' );
} );
test( 'empty canvas remains empty and active selection is repaired on deletion', async () => {
 const { initialCanvas, changeCanvas, normalizeCanvas } = await modulePromise;
 const start = initialCanvas();
 const empty = start.frames.reduce( ( current, frame ) => changeCanvas( current, { type: 'remove', id: frame.id } ), start );
 assert.equal( empty.active, '' );
 assert.deepEqual( normalizeCanvas( JSON.parse( JSON.stringify( empty ) ) ).frames, [] );
} );
test( 'unknown types and invalid dimensions are normalised and duplicate IDs dropped', async () => {
 const { normalizeCanvas, makeFrame } = await modulePromise;
 const frame = makeFrame( 'one', { width: 10000, height: -1, x: -20, source: 'bogus', renderer: 'bogus' } );
 assert.equal( frame.width, 1920 ); assert.equal( frame.height, 120 ); assert.equal( frame.x, 0 ); assert.equal( frame.source, 'style-book' );
 const canvas = normalizeCanvas( { version: 1, mode: 'canvas', zoom: 0, active: 'missing', frames: [ frame, frame ] } );
 assert.equal( canvas.frames.length, 1 ); assert.equal( canvas.active, 'one' ); assert.equal( canvas.zoom, 1 );
} );
test( 'canvas cap and URL mode constraint are enforced', async () => {
 const { makeFrame, initialCanvas, changeCanvas, MAX_FRAMES } = await modulePromise;
 let canvas = initialCanvas();
 for ( let i = 0; i < MAX_FRAMES + 2; i++ ) canvas = changeCanvas( canvas, { type: 'add', frame: makeFrame( 'frame-' + i ) } );
 assert.equal( canvas.frames.length, MAX_FRAMES );
 assert.equal( makeFrame( 'url', { source: 'url', renderer: 'editor' } ).renderer, 'frontend' );
} );

test( 'fit selection ignores its absolute board position and preserves viewport size', async () => {
 const { fitFrames, makeFrame } = await modulePromise;
 const frame = makeFrame( 'distant', { width: 1000, height: 600, x: 20000, y: 18000 } );
 assert.equal( fitFrames( [ frame ], 1048, 710 ), 100 );
 assert.equal( fitFrames( [ frame ], 524, 355 ), 50 );
 assert.equal( frame.width, 1000 );
 assert.equal( fitFrames( [ frame ], 1, 1 ), 1 );
} );

test( 'the default board can fit below ten percent on a short viewport', async () => {
	const { fitFrames, initialCanvas, changeCanvas } = await modulePromise;
	const canvas = initialCanvas();
	const zoom = fitFrames( canvas.frames, 852, 200 );
	assert.ok( zoom > 0 && zoom < 10 );
	assert.equal( changeCanvas( canvas, { type: 'zoom', zoom } ).zoom, zoom );
	assert.equal( canvas.zoom, 35 );
} );

test( 'auto height follows the native preview measurement only at its current viewport width', async () => {
	const { makeFrame, frameHeight, normalizeFrame } = await modulePromise;
	const frame = makeFrame( 'auto', { width: 768, height: 600 } );
	assert.equal( frame.heightMode, 'auto' );
	assert.equal( frameHeight( frame, { width: 768, height: 329.5 } ), 330 );
	assert.equal( frameHeight( frame, { width: 390, height: 900 } ), 600 );
	assert.equal( frameHeight( frame ), 600 );
	assert.equal( frameHeight( frame, { width: 768, height: 40 } ), 120 );
	assert.equal( frameHeight( { ...frame, renderer: 'frontend' }, { width: 768, height: 900 } ), 600 );
	assert.equal( frameHeight( { ...frame, heightMode: 'fixed' }, { width: 768, height: 900 } ), 600 );
	assert.equal( normalizeFrame( { ...frame, heightMode: 'invalid' } ).heightMode, 'auto' );
} );

test( '[CANVAS-005] a missing canvas opens with the style guide and block specimens first', async () => {
	const { initialCanvas, normalizeCanvas } = await modulePromise;
	const canvas = initialCanvas();
	assert.equal( canvas.active, 'style-guide-editor' );
	assert.equal( canvas.mode, 'canvas' );
	assert.equal( canvas.zoom, 35 );
	assert.deepEqual( canvas.frames.map( ( frame ) => frame.id ), [
		'style-guide-editor', 'typography', 'button-default', 'button-hover', 'image', 'quote',
		'style-guide-frontend', 'homepage', 'homepage-tablet', 'homepage-mobile',
	] );
	const specimens = canvas.frames.slice( 1, 6 );
	const frontend = canvas.frames.slice( 6 );
	assert.equal( canvas.frames[0].source, 'style-book' );
	assert.equal( canvas.frames[0].renderer, 'editor' );
	assert.deepEqual( specimens.map( ( frame ) => frame.block ), [ 'core/heading', 'core/button', 'core/button', 'core/image', 'core/quote' ] );
	assert.deepEqual( specimens[1].previewState, { state: '', target: [ 'elements', 'button' ] } );
	assert.deepEqual( specimens[2].previewState, { state: ':hover', target: [ 'elements', 'button' ] } );
	assert.ok( specimens.every( ( frame ) => frame.source === 'block' && frame.renderer === 'editor' && frame.heightMode === 'auto' && frame.markup === '' ) );
	assert.ok( frontend.every( ( frame ) => frame.renderer === 'frontend' && frame.heightMode === 'fixed' && frame.url === '' ) );
	assert.ok( frontend.every( ( frame ) => frame.y > Math.max( ...canvas.frames.slice( 0, 6 ).map( ( item ) => item.y + item.height ) ) ) );
	assert.deepEqual( frontend.map( ( { source, width, height } ) => ( { source, width, height } ) ), [
		{ source: 'style-book', width: 960, height: 1500 },
		{ source: 'url', width: 1280, height: 900 },
		{ source: 'url', width: 768, height: 1024 },
		{ source: 'url', width: 390, height: 844 },
	] );
	for ( const [ index, a ] of canvas.frames.entries() ) {
		for ( const b of canvas.frames.slice( index + 1 ) ) {
			assert.ok( a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y );
		}
	}
	assert.deepEqual( normalizeCanvas( {} ), canvas );
	assert.deepEqual( normalizeCanvas( JSON.parse( JSON.stringify( canvas ) ) ), canvas );
} );

test( '[CANVAS-005] previously saved and empty canvases are not replaced by starter frames', async () => {
	const { makeFrame, normalizeCanvas } = await modulePromise;
	const saved = { version: 1, mode: 'focus', zoom: 50, active: 'style-book', frames: [ makeFrame( 'style-book' ) ] };
	assert.deepEqual( normalizeCanvas( saved ), saved );
	const empty = { ...saved, active: '', frames: [] };
	assert.deepEqual( normalizeCanvas( empty ), empty );
} );

test( '[CANVAS-004] pinned state survives serialisation and duplicates without mutating markup', async () => {
 const { initialCanvas, makeFrame, changeCanvas, normalizeCanvas, previewStateForTarget } = await modulePromise;
 const previewState = previewStateForTarget( [ 'blocks', 'core/button', 'tablet', 'elements', 'button', ':hover' ] );
 assert.deepEqual( previewState, { state: ':hover', target: [ 'blocks', 'core/button', 'elements', 'button' ] } );
 const frame = makeFrame( 'specimen', { source: 'composition', markup: '<!-- wp:button /-->', previewState } );
 let canvas = changeCanvas( initialCanvas(), { type: 'add', frame } );
 canvas = changeCanvas( canvas, { type: 'add', frame: makeFrame( 'copy', { ...frame, id: 'copy' } ) } );
 canvas = changeCanvas( canvas, { type: 'update', id: 'copy', patch: { previewState: { ...previewState, state: ':focus' } } } );
 const restored = normalizeCanvas( JSON.parse( JSON.stringify( canvas ) ) );
 assert.deepEqual( restored.frames.at( -2 ).previewState, previewState );
 assert.equal( restored.frames.at( -1 ).previewState.state, ':focus' );
 assert.equal( restored.frames.at( -1 ).markup, frame.markup );
 assert.deepEqual( makeFrame( 'old' ).previewState, { state: '', target: [] } );
 assert.deepEqual( previewStateForTarget( [ 'elements', 'button', ':any-link' ] ), { state: ':any-link', target: [ 'elements', 'button' ] } );
 assert.deepEqual( previewStateForTarget( [ 'elements', 'textInput', ':focus' ] ), { state: ':focus', target: [ 'elements', 'textInput' ] } );
 assert.deepEqual( makeFrame( 'invalid', { previewState: { state: ':hover', target: [ 'elements', 'a,body' ] } } ).previewState, { state: '', target: [] } );
} );

test( '[CANVAS-006] responsive specimens choose a viewport within native query bounds', async () => {
 const { responsivePreviewWidth } = await modulePromise;
 assert.equal( responsivePreviewWidth( '@media (width <= 320px)', 390 ), 320 );
 assert.equal( responsivePreviewWidth( '@media (600px < width <= 700px)', 768 ), 700 );
 assert.equal( responsivePreviewWidth( '@media (900px < width <= 1100px)', 768 ), 901 );
 assert.equal( responsivePreviewWidth( '@media (30em < width <= 48em)', 768 ), 768 );
 assert.equal( responsivePreviewWidth( '@media (width <= 480px)', 390 ), 390 );
} );

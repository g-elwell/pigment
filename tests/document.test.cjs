const { test } = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const { readFileSync } = require( 'node:fs' );
const { join } = require( 'node:path' );
const modulePromise = import( 'data:text/javascript;base64,' + readFileSync( join( __dirname, '../src/document.js' ) ).toString( 'base64' ) );
const doc = () => ( { version: 3, settings: {}, styles: { typography: { lineHeight: '1.5' }, future: { untouched: true } } } );
test( '[STYLES-001] changes only the requested override, preserving unknown properties', async () => {
	const { editDocument } = await modulePromise;
	const original = doc();
	const next = editDocument( original, [ 'styles', 'typography', 'fontSize' ], '20px' );
	assert.deepEqual( next.styles.typography, { lineHeight: '1.5', fontSize: '20px' } );
	assert.equal( original.styles.typography.fontSize, undefined );
	assert.equal( next.styles.future, original.styles.future );
} );
test( '[STYLES-001] reset removes override and prunes empty paths', async () => {
	const { editDocument } = await modulePromise;
	const initial = { version: 3, settings: {}, styles: { blocks: { 'core/button': { color: { text: '#fff' } } } } };
	assert.deepEqual( editDocument( initial, [ 'styles', 'blocks', 'core/button', 'color', 'text' ], undefined ), { version: 3, settings: {}, styles: {} } );
} );
test( 'array replacement never merges by index', async () => {
	const { editDocument } = await modulePromise;
	const initial = { version: 3, settings: { color: { palette: [ { slug: 'a' }, { slug: 'b' } ] } }, styles: {} };
	assert.deepEqual( editDocument( initial, [ 'settings', 'color', 'palette' ], [ { slug: 'b' } ] ).settings.color.palette, [ { slug: 'b' } ] );
} );
test( '[TOKENS-001] preset changes identify entries by slug, not array index', async () => {
	const { updatePreset, removePreset } = await modulePromise;
	const initial = [ { slug: 'a', color: 'red' }, { slug: 'b', color: 'blue', custom: true } ];
	assert.deepEqual( updatePreset( initial, 'b', { color: 'green' } ), [ { slug: 'a', color: 'red' }, { slug: 'b', color: 'green', custom: true } ] );
	assert.deepEqual( removePreset( initial, 'a' ), [ initial[ 1 ] ] );
	assert.throws( () => updatePreset( initial, 'Bad Slug', {} ) );
} );
test( 'JSON round trip and stable equality preserve object and array shapes', async () => {
	const { parseDocument, stableJSON } = await modulePromise;
	assert.deepEqual( parseDocument( JSON.stringify( doc() ), 3 ), doc() );
	assert.equal( stableJSON( { a: 1, b: 2 } ), stableJSON( { b: 2, a: 1 } ) );
	assert.notEqual( stableJSON( [] ), stableJSON( {} ) );
	assert.throws( () => parseDocument( '{"version":2,"styles":{},"settings":{}}', 3 ) );
	assert.throws( () => parseDocument( '{"version":3,"styles":[],"settings":{}}', 3 ) );
} );
test( 'literal block names and custom keys work; unsafe paths are rejected', async () => {
	const { editDocument, readPath } = await modulePromise;
	const next = editDocument( doc(), [ 'settings', 'custom', 'key.with.dots' ], 0 );
	assert.equal( readPath( next, [ 'settings', 'custom', 'key.with.dots' ] ), 0 );
	assert.throws( () => editDocument( doc(), [ 'styles', '__proto__', 'polluted' ], true ) );
	assert.equal( {}.polluted, undefined );
} );
test( 'new draft has no native post ID or revision until saved', async () => {
	const { fromRecord, dirty } = await modulePromise;
	const editor = fromRecord( { id: 42, revision: 'live-hash', document: JSON.stringify( doc() ) }, 'Draft A' );
	assert.equal( editor.id, 0 );
	assert.equal( editor.revision, null );
	assert.equal( editor.status, 'draft' );
	assert.equal( dirty( editor ), false );
	assert.equal( dirty( { ...editor, name: 'Draft B' } ), true );
} );
test( 'token rows retain all source layers and reflect edits immediately', async () => {
	const { tokenRows } = await modulePromise;
	const base = { default: [ { slug: 'primary', color: 'black' } ], theme: [ { slug: 'primary', color: 'red' } ] };
	const current = [ { slug: 'primary', color: 'blue' }, { slug: 'new', color: 'pink' } ];
	const rows = tokenRows( base, current );
	assert.equal( rows[0].item.color, 'blue' );
	assert.deepEqual( rows[0].layers.map( ( layer ) => layer.origin ), [ 'default', 'theme', 'custom' ] );
	assert.equal( tokenRows( base, [] )[0].item.color, 'red' );
	assert.equal( rows[1].origin, 'custom' );
} );
test( 'reset drops empty overrides and preserves other origin arrays', async () => {
	const { writeTokenList } = await modulePromise;
	assert.equal( writeTokenList( [ { slug: 'a' } ], [] ), undefined );
	assert.equal( writeTokenList( { custom: [ { slug: 'a' } ] }, [] ), undefined );
	assert.deepEqual( writeTokenList( { theme: [ { slug: 'a' } ], custom: [] }, [] ), { theme: [ { slug: 'a' } ] } );
	assert.deepEqual( writeTokenList( undefined, [ { slug: 'new' } ] ), [ { slug: 'new' } ] );
} );

test( '[TOKENS-002] structured field display retains inherited siblings without writing them', async () => {
	const { fieldValue, editDocument } = await modulePromise;
	const own = { top: '12px' };
	const effective = { top: '8px', right: '16px', bottom: '8px', left: '16px' };
	assert.deepEqual( fieldValue( own, effective ), { ...effective, top: '12px' } );
	const updated = editDocument( doc(), [ 'styles', 'spacing', 'padding' ], own );
	assert.deepEqual( updated.styles.spacing.padding, { top: '12px' } );
	assert.deepEqual( fieldValue( { ref: 'native' }, effective ), { ref: 'native' } );
	assert.equal( fieldValue( '0px', effective ), '0px' );
} );

test( 'native box control writes only changed sides and preserves scalar siblings', async () => {
	const { boxOverride, boxValues } = await modulePromise;
	const sides = [ 'top', 'right', 'bottom', 'left' ];
	const effective = { top: '8px', right: '16px', bottom: '8px', left: '16px' };
	assert.deepEqual( boxOverride( undefined, effective, { ...effective, top: '12px' }, sides ), { top: '12px' } );
	assert.deepEqual( boxOverride( undefined, '8px', { ...boxValues( '8px', sides ), top: '12px' }, sides ), { top: '12px', right: '8px', bottom: '8px', left: '8px' } );
	assert.deepEqual( boxOverride( { top: '8px' }, effective, { ...effective, top: undefined }, sides ), undefined );
	assert.equal( boxOverride( undefined, '8px', boxValues( '16px', sides ), sides ), '16px' );
	assert.equal( boxOverride( undefined, effective, effective, sides ), undefined );
} );


test( 'local agent changes use the existing document operations and reject ambiguous paths', async () => {
	const { applyLocalStyleChanges } = await modulePromise;
	const original = doc();
	const next = applyLocalStyleChanges( original, [
		{ operation: 'set', path: [ 'styles', 'typography', 'fontSize' ], valueJson: '"18px"' },
		{ operation: 'reset', path: [ 'styles', 'typography', 'lineHeight' ] },
	] );
	assert.deepEqual( next.styles.typography, { fontSize: '18px' } );
	assert.deepEqual( next.styles.future, original.styles.future );
	assert.equal( original.styles.typography.lineHeight, '1.5' );
	assert.throws( () => applyLocalStyleChanges( original, [
		{ operation: 'set', path: [ 'styles', 'typography', 'lineHeight', 'bad' ], valueJson: '1' },
	] ) );
	assert.throws( () => applyLocalStyleChanges( original, [
		{ operation: 'set', path: [ 'styles', 'x' ], valueJson: '{"__proto__":{"bad":true}}' },
	] ) );
	assert.throws( () => applyLocalStyleChanges( original, [
		{ operation: 'set', path: [ 'version', 'bad' ], valueJson: '1' },
	] ) );
	assert.throws( () => applyLocalStyleChanges( original, [
		{ operation: 'set', path: [ 'styles', 'css' ], valueJson: '"</style><script>"' },
	] ) );
	assert.deepEqual( applyLocalStyleChanges( original, [
		{ operation: 'reset', path: [ 'styles', 'missing', 'leaf' ] },
	] ), original );
} );

test( '[TOKENS-003] theme presets retain source identity and disabled defaults are not selectable', async () => {
	const { designTokenRows, groupTokens } = await modulePromise;
	const base = { settings: { color: { defaultPalette: false, palette: {
		default: [ { slug: 'core', color: '#000' }, { slug: 'shared', color: '#aaa' } ],
		blocks: [ { slug: 'block', color: '#bbb' } ],
		theme: [ { slug: 'shared', color: '#ccc' }, { slug: 'brand', color: '#ddd' } ],
	} } } };
	const document = { settings: { color: { palette: [ { slug: 'brand', color: '#eee' }, { slug: 'new', color: '#fff' } ] } } };
	const flags = { 'color/palette': [ 'color', 'defaultPalette' ] };
	const rows = designTokenRows( base, document, [ 'color', 'palette' ], flags );
	assert.deepEqual( groupTokens( rows ).map( ( group ) => group.group ), [ 'theme', 'custom', 'default', 'blocks' ] );
	assert.equal( rows.find( ( row ) => row.item.slug === 'brand' ).group, 'theme' );
	assert.equal( rows.find( ( row ) => row.item.slug === 'brand' ).origin, 'custom' );
	assert.equal( rows.find( ( row ) => row.item.slug === 'core' ).available, false );
	assert.equal( rows.find( ( row ) => row.item.slug === 'shared' ).available, true );
	assert.equal( designTokenRows( base, { settings: { color: { defaultPalette: true } } }, [ 'color', 'palette' ], flags ).find( ( row ) => row.item.slug === 'core' ).available, true );
	assert.equal( designTokenRows( base, { settings: { blocks: { 'core/button': { color: { defaultPalette: true } } } } }, [ 'color', 'palette' ], flags, [ 'blocks', 'core/button', ':hover' ] ).find( ( row ) => row.item.slug === 'core' ).available, true );
} );

test( 'net change comparison detects removed overrides and preserves unrelated edits on restore', async () => {
	const { editDocument, documentChanges, restoreDocumentPath, hasChangesAtPath } = await modulePromise;
	const saved = doc();
	const path = [ 'styles', 'typography', 'lineHeight' ];
	const changed = editDocument( editDocument( saved, path, undefined ), [ 'styles', 'typography', 'fontSize' ], '24px' );
	const changes = documentChanges( saved, changed );
	assert.equal( changes.length, 2 );
	assert.equal( changes.find( ( entry ) => entry.kind === 'removed' ).before, '1.5' );
	assert.equal( hasChangesAtPath( changes, [ 'styles', 'typography' ] ), true );
	const restored = restoreDocumentPath( changed, saved, path );
	assert.deepEqual( restored.styles.typography, { lineHeight: '1.5', fontSize: '24px' } );
	assert.equal( documentChanges( saved, restored ).length, 1 );
	assert.deepEqual( documentChanges( saved, saved ), [] );
} );
test( 'change comparison distinguishes explicit null, absent values, and atomic arrays', async () => {
	const { documentChanges } = await modulePromise;
	assert.deepEqual( documentChanges( {}, { x: null } ), [ { path: [ 'x' ], before: undefined, after: null, kind: 'added' } ] );
	assert.equal( documentChanges( { x: [ 'a', 'b' ] }, { x: [ 'b', 'a' ] } ).length, 1 );
} );

test( 'preset changes are grouped by slug and restoring a removed token preserves other edits', async () => {
	const { documentChanges, restoreTokenChange } = await modulePromise;
	const path = [ 'settings', 'color', 'palette' ];
	const saved = { version: 3, settings: { color: { palette: [ { slug: 'a', color: 'red' }, { slug: 'b', color: 'blue' } ] } }, styles: {} };
	const current = { ...saved, settings: { color: { palette: [ { slug: 'b', color: 'green' }, { slug: 'c', color: 'pink' } ] } } };
	const changes = documentChanges( saved, current );
	assert.deepEqual( changes.map( ( change ) => [ change.tokenSlug, change.kind ] ), [ [ 'a', 'removed' ], [ 'b', 'modified' ], [ 'c', 'added' ] ] );
	const restored = restoreTokenChange( current, saved, path, 'a', 'removed' );
	assert.deepEqual( restored.settings.color.palette, [ { slug: 'a', color: 'red' }, { slug: 'b', color: 'green' }, { slug: 'c', color: 'pink' } ] );
	const restoredB = restoreTokenChange( restored, saved, path, 'b', 'modified' );
	assert.deepEqual( documentChanges( saved, restoreTokenChange( restoredB, saved, path, 'c', 'added' ) ), [] );
} );
test( 'preset reordering is independently restorable and native origins remain intact', async () => {
	const { documentChanges, restoreTokenChange } = await modulePromise;
	const path = [ 'settings', 'color', 'palette', 'custom' ];
	const a = { slug: 'a', color: 'red' };
	const b = { slug: 'b', color: 'blue' };
	const saved = { version: 3, settings: { color: { palette: { theme: [ { slug: 'theme' } ], custom: [ a, b ] } } }, styles: {} };
	const changedB = { ...b, color: 'green' };
	const current = { ...saved, settings: { color: { palette: { theme: [ { slug: 'theme' } ], custom: [ changedB, a ] } } } };
	const changes = documentChanges( saved, current );
	assert.equal( changes.length, 2 );
	assert.equal( changes[1].kind, 'reordered' );
	const restored = restoreTokenChange( current, saved, path, undefined, 'reordered' );
	assert.deepEqual( restored.settings.color.palette, { theme: [ { slug: 'theme' } ], custom: [ a, changedB ] } );
} );


test( 'saving live edits forks a draft; only explicit publication targets live', async () => {
	const { fromRecord, designSaveRequest } = await modulePromise;
	const editor = fromRecord( { id: 42, status: 'live', name: 'Custom Styles', revision: 'live-hash', document: JSON.stringify( doc() ) } );
	const fork = designSaveRequest( editor, 'Draft A' );
	assert.equal( fork.id, 0 );
	assert.equal( fork.status, 'draft' );
	assert.equal( fork.name, 'Draft A' );
	assert.equal( fork.revision, null );
	assert.equal( fork.document, JSON.stringify( editor.document ) );
	const published = designSaveRequest( editor, undefined, true );
	assert.equal( published.id, 42 );
	assert.equal( published.status, 'live' );
	assert.equal( published.revision, 'live-hash' );
	const saved = designSaveRequest( { ...editor, id: 43, status: 'draft', revision: 'draft-hash' } );
	assert.equal( saved.id, 43 );
	assert.equal( saved.status, 'draft' );
	assert.equal( saved.revision, 'draft-hash' );
} );

test( 'new designs use the first free number across live and draft names', async () => {
	const { defaultDraftName } = await modulePromise;
	const live = { name: 'Design 1' };
	const draft = { name: 'Design 2' };
	assert.equal( defaultDraftName( [], 'Design' ), 'Design 1' );
	assert.equal( defaultDraftName( [ live, draft ], 'Design' ), 'Design 3' );
	assert.equal( defaultDraftName( [ live, { name: 'Design 3' }, { name: 'Summer' } ], 'Design' ), 'Design 2' );
} );

test( 'theme style identity is transient and saving uses an ordinary draft request', async () => {
	const { fromRecord, dirty, designSaveRequest } = await modulePromise;
	const record = { name: 'Evening', document: JSON.stringify( doc() ) };
	const editor = fromRecord( record, record.name, 'variation-0' );
	assert.equal( editor.themeStyleKey, 'variation-0' );
	assert.equal( editor.id, 0 );
	assert.equal( dirty( editor ), false );
	assert.deepEqual( designSaveRequest( editor ), { id: 0, status: 'draft', name: 'Evening', document: record.document, revision: null } );
	assert.equal( fromRecord( { ...record, id: 3, status: 'draft' } ).themeStyleKey, null );
} );

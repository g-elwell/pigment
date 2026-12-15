/*
 * Immutable document operations. Native WordPress resolves all design inheritance.
 * Paths are arrays so block names and custom token keys remain literal.
 */
export const isObject = ( value ) =>
	value !== null && typeof value === 'object' && ! Array.isArray( value );
const forbidden = new Set( [ '__proto__', 'constructor', 'prototype' ] );
export function readPath( document, path ) {
	return path.reduce(
		( value, key ) =>
			value && Object.hasOwn( value, key ) ? value[ key ] : undefined,
		document
	);
}
export function writePath( document, path, value ) {
	if ( ! path.length || path.some( ( key ) => forbidden.has( key ) ) ) {
		throw new Error( 'Invalid document path.' );
	}
	const [ key, ...rest ] = path;
	const result = { ...( isObject( document ) ? document : {} ) };
	if ( rest.length ) {
		const child = writePath( result[ key ], rest, value );
		if ( value === undefined && Object.keys( child ).length === 0 ) {
			delete result[ key ];
		} else {
			result[ key ] = child;
		}
	} else if ( value === undefined ) {
		delete result[ key ];
	} else {
		result[ key ] = value;
	}
	return result;
}
export function editDocument( document, path, value ) {
	const result = writePath( document, path, value );
	return {
		...result,
		settings: result.settings || {},
		styles: result.styles || {},
	};
}
export function parseDocument( text, version ) {
	const doc = JSON.parse( text );
	if (
		! isObject( doc ) ||
		doc.version !== version ||
		! isObject( doc.settings ) ||
		! isObject( doc.styles ) ||
		Object.keys( doc ).some(
			( key ) => ! [ 'version', 'settings', 'styles' ].includes( key )
		)
	) {
		throw new Error(
			'Expected the current version, settings and styles objects only.'
		);
	}
	return doc;
}
export function stableJSON( value ) {
	if ( Array.isArray( value ) ) {
		return '[' + value.map( stableJSON ).join( ',' ) + ']';
	}
	if ( isObject( value ) ) {
		return (
			'{' +
			Object.keys( value )
				.sort()
				.map(
					( key ) =>
						JSON.stringify( key ) + ':' + stableJSON( value[ key ] )
				)
				.join( ',' ) +
			'}'
		);
	}
	return JSON.stringify( value );
}
export function updatePreset( list, slug, changes ) {
	if ( ! /^[a-z0-9][a-z0-9-]*$/.test( slug ) ) {
		throw new Error(
			'Use a lowercase preset slug with letters, numbers or hyphens.'
		);
	}
	const existing = list.find( ( item ) => item.slug === slug );
	return existing
		? list.map( ( item ) =>
				item.slug === slug ? { ...item, ...changes, slug } : item
			)
		: [ ...list, { ...changes, slug } ];
}
export function removePreset( list, slug ) {
	return list.filter( ( item ) => item.slug !== slug );
}
export function dirty( editor ) {
	return (
		!! editor &&
		( editor.name !== editor.savedName ||
			stableJSON( editor.document ) !==
				stableJSON( editor.savedDocument ) )
	);
}
export function fromRecord( record, name ) {
	const document = JSON.parse( record.document );
	return {
		id: name ? 0 : record.id,
		status: name ? 'draft' : record.status || 'draft',
		name: name || record.name,
		document,
		savedDocument: document,
		savedName: name || record.name,
		revision: name ? null : record.revision,
		undo: [],
		redo: [],
	};
}

// Save progress is deliberately independent of publication.
export function designSaveRequest( editor, draftName, publishLive = false ) {
	const fork = editor.status === 'live' && publishLive !== true;
	return {
		id: fork ? 0 : editor.id,
		status: fork ? 'draft' : editor.status,
		name: fork ? draftName || editor.name : editor.name,
		document: JSON.stringify( editor.document ),
		revision: fork ? null : editor.revision,
	};
}

/**
 * Resolve preset rows from the immutable base and current user document.
 * @param {Object|Array} base    Base preset data.
 * @param {Object|Array} current Current user preset data.
 */
export function tokenRows( base, current ) {
	const rows = new Map();
	const add = ( items, origin ) => {
		if ( ! Array.isArray( items ) ) {
			return;
		}
		for ( const item of items ) {
			if ( ! item || typeof item.slug !== 'string' ) {
				continue;
			}
			const row = rows.get( item.slug ) || { layers: [] };
			rows.set( item.slug, {
				...row,
				item,
				origin,
				layers: [ ...row.layers, { origin, item } ],
			} );
		}
	};
	if ( Array.isArray( base ) ) {
		add( base, 'theme' );
	} else {
		for ( const origin of [ 'default', 'blocks', 'theme' ] ) {
			add( base?.[ origin ], origin );
		}
	}
	add( Array.isArray( current ) ? current : current?.custom, 'custom' );
	return [ ...rows.values() ].map( ( row ) => ( {
		...row,
		group:
			row.layers.filter( ( layer ) => layer.origin !== 'custom' ).at( -1 )
				?.origin || 'custom',
	} ) );
}

// Presentation only: source grouping never alters the native user layer.
export function groupTokens( items, getGroup = ( item ) => item.group ) {
	return [ 'theme', 'custom', 'default', 'blocks' ]
		.map( ( group ) => ( {
			group,
			items: items.filter(
				( item ) => ( getGroup( item ) || 'theme' ) === group
			),
		} ) )
		.filter( ( group ) => group.items.length );
}

export function defaultTokenGroup( group ) {
	return group === 'default' || group === 'blocks';
}

// The installed runtime supplies the native default-preset setting paths.
// Resolve these scalar flags for selection only, not CSS generation.
export function designTokenRows(
	base,
	document,
	path,
	presetFlags = {},
	target = []
) {
	const scope = target[ 0 ] === 'blocks' ? target.slice( 0, 2 ) : [];
	const root = [ 'settings', ...path ];
	const global = tokenRows(
		readPath( base, root ),
		readPath( document, root )
	);
	const scoped = [ 'settings', ...scope, ...path ];
	const local = scope.length
		? tokenRows( readPath( base, scoped ), readPath( document, scoped ) )
		: [];
	const rows = new Map( global.map( ( row ) => [ row.item.slug, row ] ) );
	for ( const row of local ) {
		const inherited = rows.get( row.item.slug );
		rows.set( row.item.slug, {
			...row,
			group:
				row.origin === 'custom' && row.group === 'custom' && inherited
					? inherited.group
					: row.group,
		} );
	}
	const flag = presetFlags[ path.join( '/' ) ];
	const setting = ( prefix ) =>
		readPath( document, [ 'settings', ...prefix, ...flag ] ) ??
		readPath( base, [ 'settings', ...prefix, ...flag ] );
	const defaults = Array.isArray( flag )
		? ( scope.length
				? ( setting( scope ) ?? setting( [] ) )
				: setting( [] ) ) !== false
		: true;
	return groupTokens(
		[ ...rows.values() ].map( ( row ) => ( {
			...row,
			available: row.origin !== 'default' || defaults,
		} ) )
	).flatMap( ( group ) => group.items );
}

/**
 * Preserve native array/origin shape and remove empty custom layers on reset.
 * @param {Object|Array} current Existing preset data.
 * @param {Array}        next    Updated custom presets.
 */
export function writeTokenList( current, next ) {
	if ( Array.isArray( current ) || current === undefined ) {
		return next.length ? next : undefined;
	}
	const result = { ...current };
	if ( next.length ) {
		result.custom = next;
	} else {
		delete result.custom;
	}
	return Object.keys( result ).length ? result : undefined;
}

/* Display effective structured values without copying inherited entries
 * into the editable document. Arrays and native references are atomic. */
export function fieldValue( own, effective, inherited ) {
	const resolved = effective ?? inherited;
	if ( own === undefined ) {
		return resolved;
	}
	if (
		isObject( own ) &&
		isObject( resolved ) &&
		! own.ref &&
		! resolved.ref
	) {
		return { ...resolved, ...own };
	}
	return own;
}

/* Normalize a native scalar or side map for display only. */
export function boxValues( value, keys ) {
	return Object.fromEntries(
		keys.map( ( key ) => [ key, isObject( value ) ? value[ key ] : value ] )
	);
}

/* Native controls emit all displayed sides. Write only changed sides,
 * retaining inherited siblings unless expanding an existing scalar. */
export function boxOverride( own, value, next, keys, forceObject = false ) {
	const initial = boxValues( value, keys );
	const changed = keys.filter( ( key ) => next[ key ] !== initial[ key ] );
	if ( ! changed.length ) {
		return own;
	}
	if (
		! forceObject &&
		! isObject( own ) &&
		! isObject( value ) &&
		keys.every( ( key ) => next[ key ] === next[ keys[ 0 ] ] )
	) {
		return next[ keys[ 0 ] ];
	}
	let result = {};
	if ( isObject( own ) ) {
		result = { ...own };
	} else if (
		own !== undefined ||
		( value !== undefined && ! isObject( value ) )
	) {
		result = boxValues( own ?? value, keys );
	}
	for ( const key of changed ) {
		if ( next[ key ] === undefined ) {
			delete result[ key ];
		} else {
			result[ key ] = next[ key ];
		}
	}
	return Object.keys( result ).length ? result : undefined;
}

/**
 * Apply an agent's batch to the current unsaved user layer using the editor's
 * immutable operations. Reject ambiguous paths instead of replacing parents.
 *
 * @param {Object} document Current draft document.
 * @param {Array}  changes  Ordered set/reset operations.
 * @return {Object} The complete candidate document.
 */
export function applyLocalStyleChanges( document, changes ) {
	if (
		! Array.isArray( changes ) ||
		! changes.length ||
		changes.length > 100
	) {
		throw new Error( 'Provide between one and 100 style changes.' );
	}
	let next = document;
	for ( const change of changes ) {
		const { path, operation, valueJson } = change;
		if (
			! Array.isArray( path ) ||
			path.length < 2 ||
			path.length > 16 ||
			! [ 'settings', 'styles' ].includes( path[ 0 ] ) ||
			path.some(
				( key ) =>
					typeof key !== 'string' ||
					! key.length ||
					key.length > 200 ||
					forbidden.has( key )
			) ||
			! [ 'set', 'reset' ].includes( operation )
		) {
			throw new Error( 'Invalid style operation or path.' );
		}
		let parent = next;
		let missing = false;
		for ( const key of path.slice( 0, -1 ) ) {
			if ( ! Object.hasOwn( parent, key ) ) {
				missing = true;
				break;
			}
			parent = parent[ key ];
			if ( ! isObject( parent ) ) {
				throw new Error(
					'Replace arrays or scalar values as a whole.'
				);
			}
		}
		if ( operation === 'reset' ) {
			if ( ! missing && Object.hasOwn( parent, path.at( -1 ) ) ) {
				next = editDocument( next, path, undefined );
			}
			continue;
		}
		if ( typeof valueJson !== 'string' || valueJson.length > 1048576 ) {
			throw new Error( 'Set requires a JSON-encoded value under 1 MB.' );
		}
		const value = JSON.parse( valueJson, ( key, item ) => {
			if ( forbidden.has( key ) ) {
				throw new Error( 'Invalid object key.' );
			}
			return item;
		} );
		next = editDocument( next, path, value );
	}
	const json = JSON.stringify( next );
	if (
		new TextEncoder().encode( json ).length > 1048576 ||
		/<\/?(?:style|script)(?:[\s>/]|$)/i.test( json )
	) {
		throw new Error(
			'Draft exceeds the size limit or contains unsafe HTML.'
		);
	}
	return parseDocument( json, document.version );
}

/**
 * Compare the declared user layer, never the resolved appearance. Arrays and
 * shape changes remain atomic so restoration cannot manufacture inheritance.
 * @param {*}     before Saved declaration.
 * @param {*}     after  Current declaration.
 * @param {Array} path   Native document path.
 */
export function documentChanges( before, after, path = [] ) {
	if ( before === after || stableJSON( before ) === stableJSON( after ) ) {
		return [];
	}
	const tokens = presetListChanges( before, after, path );
	if ( tokens ) {
		return tokens;
	}
	if (
		( isObject( before ) || before === undefined ) &&
		( isObject( after ) || after === undefined ) &&
		Object.keys( before || {} ).length + Object.keys( after || {} ).length
	) {
		return [
			...new Set( [
				...Object.keys( before || {} ),
				...Object.keys( after || {} ),
			] ),
		]
			.sort()
			.flatMap( ( key ) =>
				documentChanges( before?.[ key ], after?.[ key ], [
					...path,
					key,
				] )
			);
	}
	return [ { path, before, after, kind: changeKind( before, after ) } ];
}

export function pathsOverlap( first, second ) {
	const length = Math.min( first.length, second.length );
	return first
		.slice( 0, length )
		.every( ( key, index ) => key === second[ index ] );
}

export function hasChangesAtPath( changes, path ) {
	return changes.some( ( change ) => pathsOverlap( change.path, path ) );
}

// Immutable documents retain their identity across selection and preview updates.
const changeCache = new WeakMap();
export function designChanges( editor ) {
	if ( ! editor ) {
		return [];
	}
	if ( ! changeCache.has( editor ) ) {
		const changes = documentChanges(
			editor.savedDocument,
			editor.document
		);
		if ( editor.name !== editor.savedName ) {
			changes.unshift( {
				path: [ 'name' ],
				before: editor.savedName,
				after: editor.name,
				kind: 'modified',
			} );
		}
		changeCache.set( editor, changes );
	}
	return changeCache.get( editor );
}

export function restoreDocumentPath( document, savedDocument, path ) {
	// Restore a shape change at its actual boundary, never write into a scalar.
	const ancestor = documentChanges( savedDocument, document ).find(
		( change ) =>
			change.path.length < path.length &&
			pathsOverlap( change.path, path )
	);
	const target = ancestor?.path || path;
	return editDocument( document, target, readPath( savedDocument, target ) );
}

function changeKind( before, after ) {
	if ( before === undefined ) {
		return 'added';
	}
	return after === undefined ? 'removed' : 'modified';
}

const presetPaths = new Set( [
	'color/palette',
	'color/gradients',
	'color/duotone',
	'typography/fontSizes',
	'typography/fontFamilies',
	'typography/textShadowPresets',
	'spacing/spacingSizes',
	'shadow/presets',
	'border/radiusSizes',
	'dimensions/dimensionSizes',
	'dimensions/aspectRatios',
] );

function isPresetPath( path ) {
	if ( path[ 0 ] !== 'settings' ) {
		return false;
	}
	let parts = path.slice( path[ 1 ] === 'blocks' ? 3 : 1 );
	if ( parts.at( -1 ) === 'custom' ) {
		parts = parts.slice( 0, -1 );
	}
	return presetPaths.has( parts.join( '/' ) );
}

function validPresetList( list ) {
	return (
		list === undefined ||
		( Array.isArray( list ) &&
			list.every(
				( item ) => isObject( item ) && typeof item.slug === 'string'
			) &&
			new Set( list.map( ( item ) => item.slug ) ).size === list.length )
	);
}

function presetListChanges( before, after, path ) {
	if (
		! isPresetPath( path ) ||
		! validPresetList( before ) ||
		! validPresetList( after ) ||
		! ( ( before || [] ).length + ( after || [] ).length )
	) {
		return null;
	}
	const saved = new Map(
		( before || [] ).map( ( item ) => [ item.slug, item ] )
	);
	const current = new Map(
		( after || [] ).map( ( item ) => [ item.slug, item ] )
	);
	const changes = [];
	for ( const slug of new Set( [ ...saved.keys(), ...current.keys() ] ) ) {
		const previous = saved.get( slug );
		const next = current.get( slug );
		if ( stableJSON( previous ) !== stableJSON( next ) ) {
			changes.push( {
				path,
				tokenSlug: slug,
				before: previous,
				after: next,
				kind: changeKind( previous, next ),
			} );
		}
	}
	const oldOrder = [ ...saved.keys() ].filter( ( slug ) =>
		current.has( slug )
	);
	const newOrder = [ ...current.keys() ].filter( ( slug ) =>
		saved.has( slug )
	);
	if ( stableJSON( oldOrder ) !== stableJSON( newOrder ) ) {
		changes.push( {
			path,
			before: oldOrder,
			after: newOrder,
			kind: 'reordered',
		} );
	}
	return changes;
}

export function restoreTokenChange(
	document,
	savedDocument,
	path,
	slug,
	kind
) {
	const saved = readPath( savedDocument, path );
	const current = readPath( document, path );
	if (
		! validPresetList( saved ) ||
		! validPresetList( current ) ||
		! isPresetPath( path )
	) {
		return document;
	}
	const previous = saved || [];
	const list = current || [];
	let next;
	if ( kind === 'reordered' ) {
		const bySlug = new Map( list.map( ( item ) => [ item.slug, item ] ) );
		const ordered = previous
			.filter( ( item ) => bySlug.has( item.slug ) )
			.map( ( item ) => bySlug.get( item.slug ) );
		const savedSlugs = new Set( ordered.map( ( item ) => item.slug ) );
		next = list.map( ( item ) =>
			savedSlugs.has( item.slug ) ? ordered.shift() : item
		);
	} else {
		const item = previous.find( ( entry ) => entry.slug === slug );
		const index = list.findIndex( ( entry ) => entry.slug === slug );
		next = list.filter( ( entry ) => entry.slug !== slug );
		if ( item ) {
			let insertAt = index;
			if ( insertAt < 0 ) {
				const following = previous
					.slice( previous.indexOf( item ) + 1 )
					.find( ( entry ) =>
						next.some( ( other ) => other.slug === entry.slug )
					);
				insertAt = following
					? next.findIndex(
							( entry ) => entry.slug === following.slug
						)
					: next.length;
			}
			next.splice( insertAt, 0, item );
		}
	}
	const value = next.length || Array.isArray( saved ) ? next : undefined;
	return editDocument( document, path, value );
}

export function defaultDraftName( theme, designs, date = new Date() ) {
	const base =
		date.toLocaleDateString( undefined, { dateStyle: 'medium' } ) +
		' · ' +
		theme;
	const names = new Set( designs.map( ( design ) => design.name ) );
	let name = base;
	for ( let i = 2; names.has( name ); i++ ) {
		name = base + ' (' + i + ')';
	}
	return name;
}

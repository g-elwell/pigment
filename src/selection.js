// Selection is UI context, not the persisted active preview or the published design.
export const canvasSelection = Object.freeze( { type: 'canvas' } );
export function normalizeSelection( selection ) {
	if (
		selection?.type === 'style-target' &&
		validStyleTarget( selection.target )
	) {
		return { type: 'style-target', target: [ ...selection.target ] };
	}
	if (
		[ 'tokens', 'global-styles', 'global-settings' ].includes(
			selection?.type
		)
	) {
		return { type: selection.type };
	}
	if ( typeof selection?.frameId !== 'string' || ! selection.frameId ) {
		return canvasSelection;
	}
	if ( selection.type === 'frame' ) {
		return { type: 'frame', frameId: selection.frameId };
	}
	if (
		selection.type === 'block' &&
		( selection.blockName || selection.element )
	) {
		const path =
			Array.isArray( selection.blockPath ) &&
			selection.blockPath.every(
				( i ) => Number.isInteger( i ) && i >= 0
			)
				? [ ...selection.blockPath ]
				: null;
		return {
			type: 'block',
			frameId: selection.frameId,
			blockName: selection.blockName || '',
			blockPath: path,
			element: selection.element || '',
			...( selection.hitElement
				? { hitElement: selection.hitElement }
				: {} ),
			...( selection.ancestorInstances?.length
				? { ancestorInstances: selection.ancestorInstances }
				: {} ),
			...( typeof selection.instanceId === 'string'
				? { instanceId: selection.instanceId }
				: {} ),
			...( selection.ancestors?.length &&
			Array.isArray( selection.ancestors )
				? {
						ancestors: selection.ancestors.filter(
							( name ) => typeof name === 'string'
						),
					}
				: {} ),
		};
	}
	return canvasSelection;
}
export function selectionKey( selection ) {
	return JSON.stringify( normalizeSelection( selection ) );
}
export function baseStyleTarget( target ) {
	return target.filter(
		( part ) => ! part.startsWith( ':' ) && ! part.startsWith( '@' )
	);
}

export function viewportScope( target ) {
	return (
		target.find( ( part ) => [ '@mobile', '@tablet' ].includes( part ) ) ||
		''
	);
}

// Keep the native path as the only stored representation of a style target.
export function styleTargetParts( target ) {
	const after = ( key ) =>
		target.includes( key ) ? target[ target.indexOf( key ) + 1 ] : '';
	return {
		block: after( 'blocks' ),
		variation: after( 'variations' ),
		element: after( 'elements' ),
		viewport: viewportScope( target ),
		state: target.find( ( part ) => part.startsWith( ':' ) ) || '',
	};
}

export function buildStyleTarget( {
	block,
	variation,
	element,
	viewport,
	state,
} ) {
	return [
		...( block ? [ 'blocks', block ] : [] ),
		...( variation ? [ 'variations', variation ] : [] ),
		...( block && viewport ? [ viewport ] : [] ),
		...( element ? [ 'elements', element ] : [] ),
		...( ! block && viewport ? [ viewport ] : [] ),
		...( state ? [ state ] : [] ),
	];
}

export function validStyleTarget( target ) {
	return (
		Array.isArray( target ) &&
		target.length >= 2 &&
		[ 'blocks', 'elements' ].includes( target[ 0 ] ) &&
		target.every(
			( part ) =>
				typeof part === 'string' &&
				( /^[a-zA-Z0-9_:/-]+$/.test( part ) ||
					[ '@mobile', '@tablet' ].includes( part ) ) &&
				! [ '__proto__', 'constructor', 'prototype' ].includes( part )
		)
	);
}

export function inspectorContext( selection, blockTab = 'styles' ) {
	switch ( selection.type ) {
		case 'frame':
			return { mode: 'frame', target: [], tabs: [] };
		case 'tokens':
			return { mode: 'tokens', target: [], tabs: [] };
		case 'global-styles':
			return {
				mode: 'styles',
				target: [],
				tabs: [ 'styles', 'settings' ],
			};
		case 'global-settings':
			return {
				mode: 'settings',
				target: [],
				tabs: [ 'styles', 'settings' ],
			};
		case 'style-target': {
			const target = selection.target;
			const tabs =
				target[ 0 ] === 'blocks' && target.length === 2
					? [ 'styles', 'settings' ]
					: [];
			return {
				mode:
					tabs.length && blockTab === 'settings'
						? 'settings'
						: 'styles',
				target,
				tabs,
			};
		}
		case 'block': {
			const mode =
				selection.blockName && blockTab === 'settings'
					? 'settings'
					: 'styles';
			const target = selection.blockName
				? [ 'blocks', selection.blockName ]
				: [ 'elements', selection.element ];
			return {
				mode,
				target,
				tabs: selection.blockName ? [ 'styles', 'settings' ] : [],
			};
		}
		default:
			return { mode: 'canvas', target: [], tabs: [] };
	}
}
export function sameBlockPath( a, b ) {
	return (
		Array.isArray( a ) &&
		Array.isArray( b ) &&
		a.length === b.length &&
		a.every( ( i, index ) => i === b[ index ] )
	);
}
export function isPathAncestor( ancestor, path ) {
	return (
		Array.isArray( path ) &&
		ancestor.length < path.length &&
		ancestor.every( ( i, index ) => i === path[ index ] )
	);
}
export function uniqueBlockPath( blocks, name, clientId ) {
	const matches = [];
	let exact = null;
	function visit( children, parent ) {
		children.forEach( ( block, index ) => {
			const path = [ ...parent, index ];
			if ( block.name === name ) {
				matches.push( path );
				if ( clientId && block.clientId === clientId ) {
					exact = path;
				}
			}
			if ( block.innerBlocks?.length ) {
				visit( block.innerBlocks, path );
			}
		} );
	}
	visit( blocks, [] );
	return exact || ( matches.length === 1 ? matches[ 0 ] : null );
}

// The preview supplies nearest-first native block markers, including repeats.
export function previewBlockAncestors( node ) {
	const ancestors = [];
	for ( let current = node; current; current = current.parentElement ) {
		const name =
			current.getAttribute( 'data-type' ) ||
			current.getAttribute( 'data-pigment-block' );
		if ( name ) {
			ancestors.push( name );
		}
	}
	return ancestors;
}

// Provenance describes a selected instance, never the independently edited scope.
export function selectionInstancePath( selection ) {
	if ( selection.type !== 'block' || ! selection.ancestors?.length ) {
		return [];
	}
	return selection.ancestors
		.slice()
		.reverse()
		.map( ( name ) => [ 'blocks', name ] );
}

// Breadcrumbs select the actual marked ancestor, not a guessed block type.
export function ancestorSelection( selection, index ) {
	const ancestor = selection.ancestorInstances?.[ index ];
	if ( ! ancestor ) {
		return null;
	}
	return normalizeSelection( {
		type: 'block',
		frameId: selection.frameId,
		blockName: ancestor.blockName,
		blockPath: ancestor.blockPath,
		instanceId: ancestor.instanceId,
		ancestors: selection.ancestors.slice( index ),
		ancestorInstances: selection.ancestorInstances.slice( index ),
	} );
}

// The semantic block wins over a generic DOM tag. Inline links remain elements.
export function previewStyleIdentity( renderer, block, element ) {
	if ( element === 'link' && block !== 'core/button' ) {
		return { block: '', element };
	}
	return { block: block || '', element: block ? '' : element || '' };
}

export function previewElementName( node, block ) {
	const tag = node?.tagName.toLowerCase();
	if (
		tag === 'a' &&
		( block === 'core/button' ||
			node.matches( '.wp-element-button, .wp-block-button__link' ) )
	) {
		return 'button';
	}
	return { a: 'link', figcaption: 'caption' }[ tag ] || tag || '';
}

// Enumerate only targets associated with the selected block or element.
export function contextualStyleTargets( selection, target ) {
	const current = baseStyleTarget( target );
	const parts = styleTargetParts( current );
	const block =
		selection.blockName || selection.ancestors?.[ 0 ] || parts.block;
	const element =
		selection.element ||
		selection.hitElement ||
		parts.element ||
		( block === 'core/button' ? 'button' : '' );
	const candidates = [ current ];
	if ( block ) {
		candidates.push( buildStyleTarget( { block } ) );
	}
	if ( element ) {
		candidates.push( buildStyleTarget( { element } ) );
		for ( const name of new Set(
			[ block, ...( selection.ancestors || [] ) ].filter( Boolean )
		) ) {
			candidates.push( buildStyleTarget( { block: name, element } ) );
		}
	}
	return [
		...new Map(
			candidates
				.filter( ( path ) => path.length )
				.map( ( path ) => [ JSON.stringify( path ), path ] )
		).values(),
	];
}

export function compatiblePreviewTarget( target, next ) {
	const parts = styleTargetParts( target );
	if ( next.element ) {
		if ( parts.element !== next.element ) {
			return null;
		}
		if ( parts.block && ! next.ancestors?.includes( parts.block ) ) {
			return buildStyleTarget( {
				element: next.element,
				state: parts.state,
			} );
		}
		return parts.variation ? null : target;
	}
	return parts.block === next.blockName &&
		! parts.element &&
		! parts.variation
		? target
		: null;
}

/**
 * Identify a preview node without depending on generated CSS or mutable styles.
 * Restore only a matching content signature at the same structural path.
 * @param {Element} node Selected preview element.
 * @param {Element} root Root of the preview document.
 */
export function previewNodeIdentity( node, root ) {
	const path = [];
	for (
		let current = node;
		current && current !== root;
		current = current.parentElement
	) {
		const parent = current.parentElement;
		if ( ! parent ) {
			return null;
		}
		path.unshift( Array.from( parent.children ).indexOf( current ) );
	}
	return {
		path,
		signature: JSON.stringify( [
			node.tagName,
			node.getAttribute( 'data-type' ),
			node.getAttribute( 'data-pigment-block' ),
			node.getAttribute( 'id' ),
			node.getAttribute( 'href' ),
			node.textContent,
		] ),
	};
}

export function restorePreviewNode( root, identity ) {
	if ( ! root || ! identity ) {
		return null;
	}
	let node = root;
	for ( const index of identity.path ) {
		node = node?.children[ index ];
	}
	if (
		! node ||
		previewNodeIdentity( node, root )?.signature !== identity.signature
	) {
		return null;
	}
	return node;
}

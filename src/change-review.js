// Presentation metadata only. The native change path remains the mutation identity.
const tokenGroups = {
	'color/palette': 'Colours',
	'color/gradients': 'Gradients',
	'color/duotone': 'Duotone',
	'typography/fontSizes': 'Font sizes',
	'typography/fontFamilies': 'Font families',
	'typography/textShadowPresets': 'Text shadows',
	'spacing/spacingSizes': 'Spacing',
	'shadow/presets': 'Shadows',
	'border/radiusSizes': 'Border radii',
	'dimensions/dimensionSizes': 'Dimensions',
	'dimensions/aspectRatios': 'Aspect ratios',
};

export function changeLocation( path ) {
	const [ root, ...parts ] = path;
	if ( root === 'name' ) {
		return { section: 'design', target: [], field: [ 'name' ] };
	}
	if ( root === 'settings' && parts[ 0 ] === 'custom' ) {
		return {
			section: 'tokens',
			target: [ 'Custom variables' ],
			field: parts.slice( 1 ),
		};
	}
	const tokenGroup =
		root === 'settings' && tokenGroups[ parts.slice( 0, 2 ).join( '/' ) ];
	if ( tokenGroup ) {
		return {
			section: 'tokens',
			target: [ tokenGroup ],
			field: parts.slice( 2 ).filter( ( part ) => part !== 'custom' ),
		};
	}
	if ( ! [ 'styles', 'settings' ].includes( root ) ) {
		return { section: 'other', target: [], field: path };
	}
	const target = [];
	let index = 0;
	while ( index < parts.length ) {
		const part = parts[ index ];
		if (
			[ 'blocks', 'elements', 'variations' ].includes( part ) &&
			parts[ index + 1 ]
		) {
			target.push( part, parts[ index + 1 ] );
			index += 2;
		} else if ( part.startsWith( ':' ) || part.startsWith( '@' ) ) {
			target.push( part );
			index++;
		} else {
			break;
		}
	}
	return {
		section: target[ 0 ] || 'global',
		target,
		mode: root,
		field: parts.slice( index ),
	};
}

export function groupDesignChanges( changes ) {
	const groups = new Map();
	for ( const change of changes ) {
		const location = changeLocation( change.path );
		const { section, target, mode } = location;
		const key = JSON.stringify( [ section, target, mode ] );
		if ( ! groups.has( key ) ) {
			groups.set( key, { key, section, target, mode, changes: [] } );
		}
		groups.get( key ).changes.push( { change, location } );
	}
	const order = [
		'design',
		'tokens',
		'global',
		'elements',
		'blocks',
		'other',
	];
	return [ ...groups.values() ].sort(
		( first, second ) =>
			order.indexOf( first.section ) - order.indexOf( second.section )
	);
}

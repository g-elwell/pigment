import { __, sprintf } from '@wordpress/i18n';
import { readPath } from './document';
import { styleTargetParts } from './selection';

export function targetName( target, blocks = [] ) {
	const { block, variation, element } = styleTargetParts( target );
	const name = block
		? blocks.find( ( item ) => item.name === block )?.title || block
		: '';
	return [ name, variation, element ]
		.filter( Boolean )
		.map( ( part ) => part.charAt( 0 ).toUpperCase() + part.slice( 1 ) )
		.join( ' / ' );
}

function declaredNames( registered, base, document, path ) {
	return [
		...new Set( [
			...registered,
			...Object.keys( readPath( base, path ) || {} ),
			...Object.keys( readPath( document, path ) || {} ),
		] ),
	].filter( Boolean );
}

export function styleElementNames( schema, base, document ) {
	return declaredNames( schema?.elements || [], base, document, [
		'styles',
		'elements',
	] );
}

export function blockVariationNames( block, base, document ) {
	return declaredNames(
		( block.styles || [] ).map( ( item ) => item.name ),
		base,
		document,
		[ 'styles', 'blocks', block.name, 'variations' ]
	);
}

export function styleTargetCatalogue( blocks, schema, base, document ) {
	const elementNames = styleElementNames( schema, base, document ).sort();
	const element = ( prefix, name ) => ( {
		name,
		target: [ ...prefix, 'elements', name ],
	} );
	return {
		elements: elementNames.map( ( name ) => element( [], name ) ),
		blocks: blocks.map( ( block ) => {
			const target = [ 'blocks', block.name ];
			return {
				name: block.title || block.name,
				target,
				icon: block.icon?.src,
				children: [
					...blockVariationNames( block, base, document ).map(
						( name ) => {
							const path = [ ...target, 'variations', name ];
							return {
								name,
								target: path,
								children: elementNames.map( ( item ) =>
									element( path, item )
								),
							};
						}
					),
					...elementNames.map( ( name ) => element( target, name ) ),
				],
			};
		} ),
	};
}

export function targetContains( parent, child = [] ) {
	return parent.every( ( part, index ) => child[ index ] === part );
}

export function interactionTarget( target, state ) {
	const base = target.filter( ( part ) => ! part.startsWith( ':' ) );
	return state ? [ ...base, state ] : base;
}

/**
 * Keep the implicit native default separate from explicit style classes.
 * Use the same discovery catalogue as navigation, including theme declarations.
 * @param {string} block    Registered block name.
 * @param {Array}  blocks   Registered block descriptors.
 * @param {Object} schema   Native style schema.
 * @param {Object} base     Inherited theme configuration.
 * @param {Object} document Editable user configuration.
 */
export function blockStyleGroups( block, blocks, schema, base, document ) {
	const registered = blocks.find( ( item ) => item.name === block );
	const root = [ 'blocks', block ];
	const defaultStyle = registered?.styles?.find( ( item ) => item.isDefault );
	const variants =
		styleTargetCatalogue( blocks, schema, base, document )
			.blocks.find( ( item ) => item.target[ 1 ] === block )
			?.children.filter(
				( item ) => item.target[ 2 ] === 'variations'
			) || [];
	const name = registered?.title || block;
	const label = ( slug ) =>
		registered?.styles?.find( ( item ) => item.name === slug )?.label ||
		slug;
	return [
		{
			title: variants.length
				? sprintf(
						/* translators: 1: block name, 2: default style name. */
						__( '%1$s — %2$s', 'pigment' ),
						name,
						defaultStyle
							? sprintf(
									/* translators: %s: style name. */
									__( '%s (default)', 'pigment' ),
									label( defaultStyle.name )
								)
							: __( 'Default', 'pigment' )
					)
				: name,
			target: root,
		},
		...variants
			.filter( ( item ) => item.name !== defaultStyle?.name )
			.map( ( item ) => ( {
				title: label( item.name ),
				target: item.target,
			} ) ),
	];
}

import { __, sprintf } from '@wordpress/i18n';
import { readPath } from './document';

export function targetName( target, blocks = [] ) {
	const block = target[ 0 ] === 'blocks' ? target[ 1 ] : '';
	const name = block
		? blocks.find( ( item ) => item.name === block )?.title || block
		: '';
	const parts = block ? [ name ] : [];
	for ( const scope of [ 'variations', 'elements' ] ) {
		const index = target.indexOf( scope );
		if ( index !== -1 && target[ index + 1 ] ) {
			parts.push( target[ index + 1 ] );
		}
	}
	if ( ! parts.length ) {
		return '';
	}
	return parts
		.map( ( part ) => part.charAt( 0 ).toUpperCase() + part.slice( 1 ) )
		.join( ' / ' );
}

export function styleTargetCatalogue( blocks, schema, base, document ) {
	const elementNames = [
		...new Set( [
			...( schema?.elements || [] ),
			...Object.keys( readPath( base, [ 'styles', 'elements' ] ) || {} ),
			...Object.keys(
				readPath( document, [ 'styles', 'elements' ] ) || {}
			),
		] ),
	].sort();
	const variations = ( block ) =>
		[
			...new Set( [
				...( block.styles || [] ).map( ( item ) => item.name ),
				...Object.keys(
					readPath( base, [
						'styles',
						'blocks',
						block.name,
						'variations',
					] ) || {}
				),
				...Object.keys(
					readPath( document, [
						'styles',
						'blocks',
						block.name,
						'variations',
					] ) || {}
				),
			] ),
		].filter( Boolean );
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
					...variations( block ).map( ( name ) => {
						const path = [ ...target, 'variations', name ];
						return {
							name,
							target: path,
							children: elementNames.map( ( item ) =>
								element( path, item )
							),
						};
					} ),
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

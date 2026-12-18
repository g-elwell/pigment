import { Button, SelectControl, TextControl } from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import {
	buildStyleTarget,
	selectionInstancePath,
	styleTargetParts,
} from '../selection';
import {
	blockVariationNames,
	styleElementNames,
	targetName,
} from '../style-targets';
import { InspectorHeading } from './mobile-sheet';

export function StyleSelectionHeading( { selection, target, blocks } ) {
	const parts = styleTargetParts( target );
	const title = parts.element
		? targetName(
				buildStyleTarget( {
					element: parts.element,
					state: parts.state,
				} ),
				blocks
			)
		: targetName( target, blocks ) || __( 'Global', 'pigment' );
	let description;
	if ( parts.element && parts.block ) {
		description = sprintf(
			/* translators: %s: block or block variation name. */
			__( 'Element · Within %s', 'pigment' ),
			targetName(
				buildStyleTarget( {
					block: parts.block,
					variation: parts.variation,
				} ),
				blocks
			)
		);
	} else if ( parts.element ) {
		description = __( 'Element · Site-wide styles', 'pigment' );
	} else if ( parts.block ) {
		description = __( 'Block · Site-wide styles', 'pigment' );
	}
	return (
		<InspectorHeading
			title={ title }
			description={ description }
			provenance={ selectionInstancePath( selection ).map( ( path ) =>
				targetName( path, blocks )
			) }
		/>
	);
}

export function ScopeOptions( {
	mode,
	target,
	setTarget,
	blockTypes,
	ancestors = [],
	document,
	base,
	schema,
} ) {
	const {
		block,
		element,
		variation,
		viewport: breakpoint,
		state,
	} = styleTargetParts( target );
	const mediaQueries = schema?.viewportMediaQueries || {};
	const breakpoints = Object.keys( mediaQueries );
	const [ customVariation, setCustomVariation ] = useState( '' );
	const selectTarget = ( scope ) =>
		setTarget( buildStyleTarget( { block, ...scope } ) );
	const knownElements = styleElementNames( schema, base, document );
	const scopeBlocks = [
		...[ ...new Set( ancestors ) ]
			.map( ( name ) =>
				blockTypes.find( ( item ) => item.name === name )
			)
			.filter( Boolean ),
		...blockTypes.filter( ( item ) => ! ancestors.includes( item.name ) ),
	];
	const states =
		( element
			? schema?.elementStates?.[ element ]
			: schema?.blockStates?.[ block ] ) || [];
	const registered = blockTypes.find( ( item ) => item.name === block ) || {
		name: block,
	};
	const variations = [
		...new Set( [
			...blockVariationNames( registered, base, document ),
			...( variation ? [ variation ] : [] ),
		] ),
	];

	return (
		<div className="pigment-scope-options">
			{ mode === 'styles' && (
				<>
					{ element && (
						<SelectControl
							label={ __( 'Scope', 'pigment' ) }
							value={ block }
							options={ [
								{ label: __( 'Global', 'pigment' ), value: '' },
								...scopeBlocks.map( ( item ) => ( {
									label: item.title || item.name,
									value: item.name,
								} ) ),
							] }
							onChange={ ( next ) =>
								selectTarget( {
									block: next,
									element,
									viewport: breakpoint,
									state: next || ! breakpoint ? state : '',
								} )
							}
						/>
					) }
					{ block && (
						<>
							<SelectControl
								label={ __(
									'Block style variation',
									'pigment'
								) }
								value={ variation }
								options={ [
									{
										label: __( 'Default', 'pigment' ),
										value: '',
									},
									...variations.map( ( item ) => ( {
										label: item,
										value: item,
									} ) ),
								] }
								onChange={ ( next ) =>
									selectTarget( {
										variation: next,
										element,
										viewport: breakpoint,
										state,
									} )
								}
							/>
							<TextControl
								label={ __(
									'Other variation slug',
									'pigment'
								) }
								value={ customVariation }
								onChange={ setCustomVariation }
							/>
							<Button
								variant="tertiary"
								disabled={
									! /^[a-z0-9-]+$/.test( customVariation )
								}
								onClick={ () =>
									selectTarget( {
										variation: customVariation,
										element,
										viewport: breakpoint,
										state,
									} )
								}
							>
								{ __( 'Select variation', 'pigment' ) }
							</Button>
						</>
					) }
					<SelectControl
						label={ __( 'Element', 'pigment' ) }
						value={ element }
						options={ [
							{ label: __( 'Default', 'pigment' ), value: '' },
							...knownElements.map( ( item ) => ( {
								label: item,
								value: item,
							} ) ),
						] }
						onChange={ ( next ) =>
							selectTarget( { element: next, variation } )
						}
					/>
					{ ( block || element ) &&
						( breakpoints.length > 0 || breakpoint ) && (
							<SelectControl
								label={ __( 'Responsive style', 'pigment' ) }
								value={ breakpoint }
								options={ [
									{
										label: __(
											'Base (all viewports)',
											'pigment'
										),
										value: '',
									},
									...breakpoints.map( ( item ) => ( {
										label: `${ item } — ${ mediaQueries[ item ].replace( /^@media\s+/, '' ) }`,
										value: item,
									} ) ),
									...( breakpoint &&
									! breakpoints.includes( breakpoint )
										? [
												{
													label: `${ breakpoint } — ${ __( 'Not active', 'pigment' ) }`,
													value: breakpoint,
												},
											]
										: [] ),
								] }
								onChange={ ( next ) =>
									selectTarget( {
										element,
										variation,
										viewport: next,
									} )
								}
							/>
						) }
					{ states.length > 0 && ( block || ! breakpoint ) && (
						<SelectControl
							label={ __( 'Interaction state', 'pigment' ) }
							value={ state }
							options={ [
								{
									label: __( 'Default', 'pigment' ),
									value: '',
								},
								...states.map( ( item ) => ( {
									label: item,
									value: item,
								} ) ),
							] }
							onChange={ ( next ) =>
								selectTarget( {
									element,
									variation,
									viewport: breakpoint,
									state: next,
								} )
							}
						/>
					) }
				</>
			) }
		</div>
	);
}


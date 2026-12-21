import { Button, SelectControl } from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';
import { previewStateForTarget } from '../frames';
import {
	ancestorSelection,
	baseStyleTarget,
	buildStyleTarget,
	contextualStyleTargets,
	inspectorContext,
	selectionInstancePath,
	styleTargetParts,
} from '../selection';
import { blockVariationNames, targetName } from '../style-targets';
import { InspectorHeading } from './mobile-sheet';
import styles from './style-selection.module.css';

function scopeLabel( target, blocks ) {
	const { block, element, variation } = styleTargetParts( target );
	const blockLabel = targetName(
		buildStyleTarget( { block, variation } ),
		blocks
	);
	const elementLabel = targetName( buildStyleTarget( { element } ), blocks );
	if ( block && element ) {
		return sprintf(
			/* translators: 1: element name, 2: block name. */
			__( '%1$s elements in %2$s blocks', 'pigment' ),
			elementLabel,
			blockLabel
		);
	}
	if ( block ) {
		return sprintf(
			/* translators: %s: block name. */
			__( 'All %s blocks', 'pigment' ),
			blockLabel
		);
	}
	return sprintf(
		/* translators: %s: element name. */
		__( 'All %s elements', 'pigment' ),
		elementLabel
	);
}

export function StyleSelectionHeading( {
	selection,
	target,
	blocks,
	onSelect,
} ) {
	const selectedTarget =
		selection.type === 'block'
			? inspectorContext( selection ).target
			: baseStyleTarget( target );
	const parts = styleTargetParts( selectedTarget );
	const title = targetName( selectedTarget, blocks );
	const path = selectionInstancePath( selection );
	return (
		<InspectorHeading
			title={ title }
			description={
				parts.element
					? __( 'Element', 'pigment' )
					: __( 'Block', 'pigment' )
			}
		>
			{ path.length > 0 && (
				<nav
					className={
						styles.breadcrumb + ' pigment-selection-provenance'
					}
					aria-label={ __( 'Block hierarchy', 'pigment' ) }
				>
					{ path.map( ( item, index ) => {
						const next = ancestorSelection(
							selection,
							path.length - 1 - index
						);
						const name = targetName( item, blocks );
						const current =
							! selection.element && index === path.length - 1;
						return (
							<span key={ index } className={ styles.crumb }>
								{ index > 0 && (
									<span aria-hidden="true">›</span>
								) }
								{ next && onSelect && ! current ? (
									<Button
										variant="link"
										onClick={ () => onSelect( next ) }
									>
										{ name }
									</Button>
								) : (
									<span
										aria-current={
											current ? 'location' : undefined
										}
									>
										{ name }
									</span>
								) }
							</span>
						);
					} ) }
				</nav>
			) }
		</InspectorHeading>
	);
}

export function ScopeOptions( {
	target,
	setTarget,
	blockTypes,
	selection = {},
	document,
	base,
	schema,
	previewFrame,
	canvasStatus,
	onPinPreview,
} ) {
	if ( ! target.length ) {
		return null;
	}
	const { block, element, variation, viewport, state } =
		styleTargetParts( target );
	const mediaQueries = schema?.viewportMediaQueries || {};
	const breakpoints = Object.keys( mediaQueries );
	const getStates = ( parts ) =>
		( parts.element
			? schema?.elementStates?.[ parts.element ]
			: schema?.blockStates?.[ parts.block ] ) || [];
	const states = getStates( { block, element } );
	const registered = blockTypes.find( ( item ) => item.name === block ) || {
		name: block,
	};
	const variations = block
		? [
				...new Set( [
					...blockVariationNames( registered, base, document ),
					...( variation ? [ variation ] : [] ),
				] ),
			]
		: [];
	const candidates = contextualStyleTargets( selection, target );
	const hasScopeOptions = candidates.length > 1;
	const hasViewportOptions = breakpoints.length > 0 || !! viewport;
	const hasStateOptions =
		( states.length > 0 || !! state ) && ( !! block || ! viewport );
	if (
		! hasScopeOptions &&
		! variations.length &&
		! hasViewportOptions &&
		! hasStateOptions
	) {
		return null;
	}
	const preview = previewStateForTarget( target );
	const canPin =
		hasStateOptions && preview.state && previewFrame && onPinPreview;
	const savedPreview = previewFrame?.previewState;
	const matchesPin =
		savedPreview?.state === preview.state &&
		savedPreview?.target?.join( '/' ) === preview.target.join( '/' );
	const pinned = matchesPin && canvasStatus === 'saved';
	const pinning = matchesPin && canvasStatus === 'saving';
	const stateName =
		states.find( ( item ) => item?.value === state )?.label ||
		state.slice( 1 );
	let pinLabel;
	if ( canPin ) {
		if ( pinned ) {
			pinLabel = sprintf(
				/* translators: %s: frame name. */
				__( 'Preview pinned to %s', 'pigment' ),
				previewFrame.name
			);
		} else if ( pinning ) {
			pinLabel = __( 'Pinning preview…', 'pigment' );
		} else {
			pinLabel = sprintf(
				/* translators: 1: interaction state, 2: frame name. */
				__( 'Pin %1$s preview to %2$s', 'pigment' ),
				stateName,
				previewFrame.name
			);
		}
	}
	const changeScope = ( value ) => {
		const next = styleTargetParts( JSON.parse( value ) );
		setTarget(
			buildStyleTarget( {
				...next,
				viewport,
				state:
					getStates( next ).includes( state ) &&
					( next.block || ! viewport )
						? state
						: '',
			} )
		);
	};
	const update = ( patch ) =>
		setTarget(
			buildStyleTarget( {
				block,
				element,
				variation,
				viewport,
				state,
				...patch,
			} )
		);

	return (
		<div className={ styles.options }>
			{ hasScopeOptions && (
				<SelectControl
					label={ __( 'Editing styles for', 'pigment' ) }
					value={ JSON.stringify( baseStyleTarget( target ) ) }
					options={ candidates.map( ( item ) => ( {
						label: scopeLabel( item, blockTypes ),
						value: JSON.stringify( item ),
					} ) ) }
					onChange={ changeScope }
				/>
			) }
			{ variations.length > 0 && (
				<SelectControl
					label={ __( 'Block style variation', 'pigment' ) }
					value={ variation }
					options={ [
						{ label: __( 'Default', 'pigment' ), value: '' },
						...variations.map( ( item ) => ( {
							label: item,
							value: item,
						} ) ),
					] }
					onChange={ ( next ) => update( { variation: next } ) }
				/>
			) }
			<div className={ styles.conditions }>
				{ hasViewportOptions && (
					<SelectControl
						label={ __( 'Viewport', 'pigment' ) }
						value={ viewport }
						help={ mediaQueries[ viewport ]?.replace(
							/^@media\s+/,
							''
						) }
						options={ [
							{ label: __( 'All sizes', 'pigment' ), value: '' },
							...breakpoints.map( ( item ) => ( {
								label:
									item === '@mobile'
										? __( 'Mobile', 'pigment' )
										: __( 'Tablet', 'pigment' ),
								value: item,
							} ) ),
							...( viewport && ! breakpoints.includes( viewport )
								? [
										{
											label:
												viewport +
												' — ' +
												__( 'Not active', 'pigment' ),
											value: viewport,
										},
									]
								: [] ),
						] }
						onChange={ ( next ) =>
							update( {
								viewport: next,
								state: block || ! next ? state : '',
							} )
						}
					/>
				) }
				{ hasStateOptions && (
					<SelectControl
						label={ __( 'State', 'pigment' ) }
						value={ state }
						options={ [
							{ label: __( 'Default', 'pigment' ), value: '' },
							...new Set( [
								...states,
								...( state ? [ state ] : [] ),
							] ),
						].map( ( item ) =>
							typeof item === 'string'
								? { label: item.slice( 1 ), value: item }
								: item
						) }
						onChange={ ( next ) => update( { state: next } ) }
					/>
				) }
			</div>
			{ canPin && (
				<div className={ styles.pinPreview }>
					<Button
						variant="secondary"
						aria-disabled={ pinned || pinning }
						onClick={ () => {
							if ( ! pinned && ! pinning ) {
								onPinPreview( preview );
							}
						} }
					>
						<span aria-live="polite">{ pinLabel }</span>
					</Button>
					<p>
						{ __(
							'Sets the frame’s default preview state on your canvas.',
							'pigment'
						) }
					</p>
				</div>
			) }
		</div>
	);
}

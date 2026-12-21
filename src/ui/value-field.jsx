import {
	Button,
	CustomSelectControl,
	SelectControl,
} from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { defaultTokenGroup } from '../document';
import { VisualChoices } from './visual-choices';
import { FontPresetField } from './native';
import { PRESET_FIELDS, choices } from './field-definitions';
import { tokenGroupLabel } from './token-group';
import { FieldStack } from './field-stack';
import { ValueSample } from './value-sample';
import { CustomValue } from './custom-value';
import styles from './value-field.module.css';
import { weightLabel } from './weight-label';

export function referencedSlug( value, type ) {
	if ( typeof value !== 'string' || ! type ) {
		return undefined;
	}
	const prefix = 'var:preset|' + type + '|';
	if ( value.startsWith( prefix ) ) {
		return value.slice( prefix.length );
	}
	const cssPrefix = 'var(--wp--preset--' + type + '--';
	if ( value.startsWith( cssPrefix ) && value.endsWith( ')' ) ) {
		return value.slice( cssPrefix.length, -1 );
	}
	return undefined;
}

function literalValue( value, definition, tokens ) {
	const slug = referencedSlug( value, definition.preset );
	const metadata = PRESET_FIELDS[ definition.preset ];
	if ( slug && metadata ) {
		return tokens.find( ( item ) => item.slug === slug )?.[ metadata.key ];
	}
	return value;
}

export function hasCustomValue( definition ) {
	return (
		definition.kind !== 'choice' ||
		[
			'background-size',
			'background-position',
			'font-weight',
			'text-decoration',
		].includes( definition.css )
	);
}

/* One preset-first field for CSS scalar properties. The custom editor is
 * explicit; opening it, browsing a token or changing units never writes. */
export function ValueField( {
	label,
	value,
	definition,
	tokens = [],
	units = [ 'px', 'rem', 'em', '%', 'vh', 'vw' ],
	onChange,
	allowTokens = true,
	presetOnly = false,
	hideLabelFromVision = false,
} ) {
	const metadata = PRESET_FIELDS[ definition.preset ];
	const slug = referencedSlug( value, definition.preset );
	const [ custom, setCustom ] = useState( false );
	const [ showDefaults, setShowDefaults ] = useState( false );
	const inherited = tokens.filter( ( token ) =>
		defaultTokenGroup( token.pigmentGroup )
	);
	const visibleTokens = tokens.filter(
		( token ) =>
			presetOnly ||
			showDefaults ||
			! defaultTokenGroup( token.pigmentGroup ) ||
			token.slug === slug
	);
	const presetOptions =
		allowTokens && metadata
			? visibleTokens.map( ( item ) => ( {
					label:
						( item.name || item.slug ) +
						( definition.preset === 'gradient'
							? ''
							: ' · ' + String( item[ metadata.key ] ) ) +
						( defaultTokenGroup( item.pigmentGroup )
							? ' · ' + tokenGroupLabel( item.pigmentGroup )
							: '' ),
					value: 'var:preset|' + definition.preset + '|' + item.slug,
				} ) )
			: [];
	const options = [
		...presetOptions,
		...choices( definition.options || [] ).map( ( option ) =>
			definition.css === 'font-weight'
				? { ...option, label: weightLabel( option.value ) }
				: option
		),
	];
	const hasChoices = options.length > 0;
	const fontPresets =
		allowTokens &&
		definition.preset === 'font-size' &&
		visibleTokens.length > 0;
	const familyPresets =
		allowTokens &&
		definition.preset === 'font-family' &&
		visibleTokens.length > 0;
	const sizeToken =
		fontPresets && visibleTokens.find( ( token ) => token.slug === slug );
	const showCustom = ! presetOnly && ( ! hasChoices || custom );
	let selected = String( value ?? '' );
	if ( slug && presetOptions.length ) {
		selected = 'var:preset|' + definition.preset + '|' + slug;
	}
	const hasSelected = options.some( ( item ) => item.value === selected );
	if ( hasChoices && selected && ! hasSelected ) {
		options.push( {
			value: selected,
			label: selected,
			disabled: presetOnly,
		} );
	}
	const closedChoice = presetOnly || ! hasCustomValue( definition );
	return (
		<FieldStack>
			{ ! showCustom && (
				<ValueSample
					presetName={
						sizeToken && ( sizeToken.name || sizeToken.slug )
					}
					definition={ definition }
					value={ literalValue( value, definition, tokens ) }
				/>
			) }
			<VisualChoices
				options={ options }
				definition={ definition }
				value={ value }
				label={ label }
				onChange={ ( next ) => {
					onChange( next );
					setCustom( false );
				} }
			/>
			{ allowTokens && ! presetOnly && inherited.length > 0 && (
				<Button
					variant="tertiary"
					aria-expanded={ showDefaults }
					onClick={ () => setShowDefaults( ! showDefaults ) }
				>
					{ showDefaults
						? __( 'Hide inherited presets', 'pigment' )
						: __( 'Show inherited presets', 'pigment' ) }
				</Button>
			) }
			{ fontPresets && (
				<FontPresetField
					slug={ slug }
					tokens={ visibleTokens }
					hidePresetLabel={ hideLabelFromVision }
					onChange={ ( next ) => {
						onChange( next );
						setCustom( false );
					} }
				/>
			) }
			{ familyPresets && (
				<CustomSelectControl
					className={ styles.family }
					hideLabelFromVision={ hideLabelFromVision }
					label={ label }
					options={ options.map( ( option ) => ( {
						key: option.value,
						name: option.label,
						style: {
							fontFamily: literalValue(
								option.value,
								definition,
								tokens
							),
						},
					} ) ) }
					value={ {
						key: selected,
						name:
							options.find(
								( option ) => option.value === selected
							)?.label || __( 'Choose…', 'pigment' ),
					} }
					onChange={ ( { selectedItem } ) => {
						if ( selectedItem?.key ) {
							onChange( selectedItem.key );
							setCustom( false );
						}
					} }
					__next40pxDefaultSize
				/>
			) }
			{ hasChoices &&
				! fontPresets &&
				! familyPresets &&
				definition.css !== 'text-align' && (
					<SelectControl
						label={ label }
						hideLabelFromVision
						value={ selected }
						options={ [
							{
								value: '',
								label: __( 'Choose…', 'pigment' ),
								disabled: true,
							},
							...options,
						] }
						onChange={ ( next ) => {
							if ( next && next !== selected ) {
								onChange( next );
								setCustom( false );
							}
						} }
					/>
				) }
			{ presetOnly && ! hasChoices && (
				<span>
					{ selected ||
						__( 'No shadow tokens available.', 'pigment' ) }
				</span>
			) }
			{ ! closedChoice && (
				<>
					{ hasChoices && (
						<Button
							variant="tertiary"
							aria-expanded={ custom }
							onClick={ () => setCustom( ! custom ) }
						>
							{ custom
								? __( 'Hide custom value', 'pigment' )
								: __( 'Custom value…', 'pigment' ) }
						</Button>
					) }
					{ showCustom && (
						<CustomValue
							key={ selected }
							label={ label }
							hideLabelFromVision={ hideLabelFromVision }
							value={ literalValue( value, definition, tokens ) }
							definition={ definition }
							units={ units }
							allowTokens={ allowTokens }
							onChange={ ( next ) => {
								onChange( next );
								setCustom( false );
							} }
						/>
					) }
				</>
			) }
		</FieldStack>
	);
}

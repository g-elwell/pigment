import {
	Button,
	CustomSelectControl,
	SelectControl,
} from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { defaultTokenGroup } from '../document';
import { FontPresetField, PositionField } from './native';
import { PRESET_FIELDS, choices } from './field-definitions';
import { tokenGroupLabel } from './token-group';
import { FieldStack } from './field-stack';
import { ValueSample } from './value-sample';
import { CustomValue } from './custom-value';
import styles from './value-field.module.css';

function referencedSlug( value, type ) {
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

function VisualChoices( { definition, value, onChange, label } ) {
	if ( definition.css === 'background-position' ) {
		return (
			<PositionField
				label={ label }
				value={ value }
				onChange={ onChange }
			/>
		);
	}
	if ( definition.css !== 'text-align' ) {
		return null;
	}
	const labels = {
		left: __( 'Left', 'pigment' ),
		center: __( 'Centre', 'pigment' ),
		right: __( 'Right', 'pigment' ),
		justify: __( 'Justify', 'pigment' ),
	};
	return (
		<div
			className={
				styles.choices + ' pigment-visual-choices is-alignment'
			}
			role="group"
			aria-label={ label }
		>
			{ Object.entries( labels ).map( ( [ option, name ] ) => (
				<Button
					key={ option }
					label={ name }
					aria-pressed={ value === option }
					onClick={ () => onChange( option ) }
				>
					<span
						className={ styles.mark + ' pigment-alignment-mark' }
						aria-hidden="true"
						style={ {
							alignItems: {
								left: 'flex-start',
								center: 'center',
								right: 'flex-end',
								justify: 'stretch',
							}[ option ],
						} }
					>
						<span />
						<span />
						<span />
					</span>
				</Button>
			) ) }
		</div>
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
			showDefaults ||
			! defaultTokenGroup( token.pigmentGroup ) ||
			token.slug === slug
	);
	const presetOptions =
		allowTokens && metadata
			? visibleTokens.map( ( item ) => ( {
					label:
						( item.name || item.slug ) +
						' · ' +
						String( item[ metadata.key ] ) +
						( defaultTokenGroup( item.pigmentGroup )
							? ' · ' + tokenGroupLabel( item.pigmentGroup )
							: '' ),
					value: 'var:preset|' + definition.preset + '|' + item.slug,
				} ) )
			: [];
	const options = [
		...presetOptions,
		...choices( definition.options || [] ),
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
	const showCustom = ! hasChoices || custom;
	let selected = String( value ?? '' );
	if ( slug && presetOptions.length ) {
		selected = 'var:preset|' + definition.preset + '|' + slug;
	}
	const hasSelected = options.some( ( item ) => item.value === selected );
	if ( hasChoices && selected && ! hasSelected ) {
		options.push( { value: selected, label: selected } );
	}
	const closedChoice =
		definition.kind === 'choice' &&
		! [
			'background-size',
			'background-position',
			'font-weight',
			'text-decoration',
		].includes( definition.css );
	return (
		<FieldStack>
			<ValueSample
				definition={ definition }
				value={ literalValue( value, definition, tokens ) }
			/>
			<VisualChoices
				definition={ definition }
				value={ value }
				label={ label }
				onChange={ ( next ) => {
					onChange( next );
					setCustom( false );
				} }
			/>
			{ allowTokens && inherited.length > 0 && (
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
			{ hasChoices && ! fontPresets && ! familyPresets && (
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

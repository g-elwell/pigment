import {
	BoxControl,
	// eslint-disable-next-line @wordpress/no-unsafe-wp-apis -- Compatibility adapter.
	__experimentalUnitControl as UnitControl,
	// eslint-disable-next-line @wordpress/no-unsafe-wp-apis -- Compatibility adapter.
	__experimentalNumberControl as NumberControl,
	Button,
	TextControl,
} from '@wordpress/components';
import { __experimentalBorderRadiusControl as BorderRadiusControl } from '@wordpress/block-editor'; // eslint-disable-line import/no-unresolved, @wordpress/no-unsafe-wp-apis
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { boxOverride, boxValues, defaultTokenGroup } from '../document';
import { simpleLength } from './field-definitions';
import { FieldStack } from './field-stack';
import styles from './native.module.css';

export { PositionField } from './position-field';
export { FontPresetField, SearchSelect } from './native-presets';
export {
	NativeDuotoneField,
	NativeBorderField,
	supportsNativeBorder,
} from './native-literal-fields';

/* All experimental WordPress imports are contained in this adapter.
 * Keep application state, token identity and the Apply boundary here. */

export function NativeNumber( {
	label,
	value,
	units,
	onChange,
	dimension,
	validation,
	hideLabelFromVision = false,
} ) {
	if ( ! dimension && typeof NumberControl === 'undefined' ) {
		return (
			<TextControl
				{ ...validation }
				label={ label }
				hideLabelFromVision={ hideLabelFromVision }
				type="number"
				value={ value }
				onChange={ onChange }
			/>
		);
	}
	if ( dimension && typeof UnitControl === 'undefined' ) {
		return (
			<TextControl
				{ ...validation }
				label={ label }
				hideLabelFromVision={ hideLabelFromVision }
				value={ value }
				onChange={ onChange }
			/>
		);
	}
	if ( ! dimension ) {
		return (
			<NumberControl
				{ ...validation }
				label={ label }
				hideLabelFromVision={ hideLabelFromVision }
				value={ value }
				step={ 1 }
				onChange={ ( next ) => onChange( String( next ?? '' ) ) }
				__next40pxDefaultSize
			/>
		);
	}
	return (
		<UnitControl
			{ ...validation }
			className={
				units.includes( '' ) && /^-?\d*\.?\d+$/.test( value )
					? 'pigment-unitless'
					: undefined
			}
			label={ label }
			hideLabelFromVision={ hideLabelFromVision }
			value={ value }
			units={ units.map( ( unit ) => ( {
				value: unit,
				label: unit || __( 'Unitless', 'pigment' ),
				default: 0,
				step: unit === 'px' ? 1 : 0.1,
			} ) ) }
			onChange={ ( next ) => onChange( String( next ?? '' ) ) }
			step="any"
			__next40pxDefaultSize
		/>
	);
}

const sides = [ 'top', 'right', 'bottom', 'left' ];
const corners = [ 'topLeft', 'topRight', 'bottomRight', 'bottomLeft' ];

export function supportsNativeBox( value, definition, tokens = [], units ) {
	if ( definition.axes ) {
		return false;
	}
	const radius = definition.kind === 'radius';
	const keys = radius ? corners : sides;
	if (
		radius &&
		( typeof BorderRadiusControl === 'undefined' ||
			tokens.length ||
			( Array.isArray( units ) &&
				units.some(
					( unit ) => ! [ 'px', 'em', 'rem' ].includes( unit )
				) ) )
	) {
		return false;
	}
	if (
		value &&
		typeof value === 'object' &&
		Object.keys( value ).some( ( key ) => ! keys.includes( key ) )
	) {
		return false;
	}
	return Object.values( boxValues( value, keys ) ).every( ( item ) => {
		if ( item === undefined ) {
			return true;
		}
		if ( typeof item !== 'string' && item !== 0 ) {
			return false;
		}
		const literal = String( item );
		if ( radius ) {
			return /^(?:\d*\.?\d+(?:px|em|rem)|0)$/.test( literal );
		}
		return (
			simpleLength.test( literal ) ||
			tokens.some(
				( token ) => literal === 'var:preset|spacing|' + token.slug
			)
		);
	} );
}

export function NativeBoxField( {
	label,
	value,
	own,
	definition,
	tokens = [],
	units,
	onChange,
} ) {
	const radius = definition.kind === 'radius';
	const keys = radius ? corners : sides;
	const initial = boxValues( value, keys );
	const [ draft, setDraft ] = useState( initial );
	const changed = keys.some( ( key ) => draft[ key ] !== initial[ key ] );
	const [ showDefaults, setShowDefaults ] = useState( false );
	const inherited = tokens.filter( ( token ) =>
		defaultTokenGroup( token.pigmentGroup )
	);
	const visible = tokens.filter(
		( token ) =>
			showDefaults ||
			! defaultTokenGroup( token.pigmentGroup ) ||
			[ ...Object.values( initial ), ...Object.values( draft ) ].includes(
				'var:preset|spacing|' + token.slug
			)
	);
	const presetProps = visible.length
		? {
				presets: visible.map( ( token ) => ( {
					name: token.name || token.slug,
					slug: token.slug,
					value: token.size,
				} ) ),
				presetKey: 'spacing',
			}
		: {};
	const unitOptions = units?.map( ( unit ) => ( {
		label: unit,
		value: unit,
	} ) );
	return (
		<FieldStack className={ styles.box + ' pigment-native-box' }>
			{ inherited.length > 0 && (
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
			{ radius ? (
				<BorderRadiusControl
					values={ draft }
					presets={ {} }
					onChange={ setDraft }
				/>
			) : (
				<BoxControl
					label={ label }
					values={ draft }
					onChange={ setDraft }
					allowReset={ false }
					units={ unitOptions }
					inputProps={ {
						min: definition.css === 'margin' ? -Infinity : 0,
					} }
					__next40pxDefaultSize
					{ ...presetProps }
				/>
			) }
			<Button
				className={ styles.apply }
				variant="primary"
				disabled={ ! changed }
				onClick={ () =>
					onChange(
						boxOverride(
							own,
							value,
							draft,
							keys,
							definition.css === 'padding'
						)
					)
				}
			>
				{ __( 'Apply value', 'pigment' ) }
			</Button>
		</FieldStack>
	);
}

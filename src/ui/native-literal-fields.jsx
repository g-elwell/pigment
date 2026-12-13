import { BorderControl, Button, DuotonePicker } from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { defaultTokenGroup } from '../document';
import { simpleLength } from './field-definitions';
import { FieldStack } from './field-stack';

export function NativeDuotoneField( {
	label,
	value,
	tokens = [],
	colours = [],
	onChange,
} ) {
	const [ draft, setDraft ] = useState(
		Array.isArray( value ) ? value : undefined
	);
	const [ showDefaults, setShowDefaults ] = useState( false );
	const hasDefaults = [ ...tokens, ...colours ].some( ( token ) =>
		defaultTokenGroup( token.pigmentGroup )
	);
	const visible = ( items ) =>
		items.filter(
			( item ) => showDefaults || ! defaultTokenGroup( item.pigmentGroup )
		);
	return (
		<FieldStack>
			{ hasDefaults && (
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
			<DuotonePicker
				aria-label={ label }
				colorPalette={ visible( colours ) }
				duotonePalette={ visible( tokens ) }
				value={ draft }
				onChange={ setDraft }
				unsetable={ false }
				clearable={ false }
			/>
			<Button
				variant="primary"
				disabled={
					! Array.isArray( draft ) ||
					JSON.stringify( draft ) === JSON.stringify( value )
				}
				onClick={ () => onChange( draft ) }
			>
				{ __( 'Apply colours', 'pigment' ) }
			</Button>
		</FieldStack>
	);
}

/* Native BorderControl returns literal colours and may normalise the width.
 * Only use it for representable literal borders without palette tokens. */
const borderKeys = [ 'color', 'width', 'style' ];

export function supportsNativeBorder( value, tokens = [] ) {
	return (
		! tokens.length &&
		( value === undefined ||
			( value &&
				typeof value === 'object' &&
				Object.keys( value ).every( ( key ) =>
					borderKeys.includes( key )
				) &&
				( value.color === undefined ||
					( ! /var\s*\(/i.test( value.color ) &&
						window.CSS.supports( 'color', value.color ) ) ) &&
				( value.width === undefined ||
					simpleLength.test( String( value.width ) ) ) &&
				( value.style === undefined ||
					[ 'solid', 'dotted', 'dashed' ].includes(
						value.style
					) ) ) )
	);
}

export function NativeBorderField( { label, value, own, onChange } ) {
	const initial = value || {};
	const [ draft, setDraft ] = useState( initial );
	const changed = borderKeys.filter(
		( key ) => draft[ key ] !== initial[ key ]
	);
	const apply = () => {
		const result = { ...own };
		for ( const key of changed ) {
			if ( draft[ key ] === undefined ) {
				delete result[ key ];
			} else {
				result[ key ] = draft[ key ];
			}
		}
		onChange( Object.keys( result ).length ? result : undefined );
	};
	return (
		<FieldStack>
			<BorderControl
				label={ label }
				colors={ [] }
				value={ draft }
				onChange={ ( next ) => setDraft( next || {} ) }
				shouldSanitizeBorder={ false }
				enableAlpha
				__next40pxDefaultSize
			/>
			<Button
				variant="primary"
				disabled={ ! changed.length }
				onClick={ apply }
			>
				{ __( 'Apply border', 'pigment' ) }
			</Button>
		</FieldStack>
	);
}

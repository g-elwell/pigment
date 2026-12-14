import {
	Button,
	GradientPicker,
	RangeControl,
	TextControl,
} from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { NativeNumber } from './native';
import { FieldStack } from './field-stack';
import { ValueSample } from './value-sample';
import { ShadowLayers } from './shadow-layers';
import styles from './custom-value.module.css';

export function CustomValue( {
	label,
	value,
	definition,
	onChange,
	units,
	allowTokens,
	hideLabelFromVision = false,
} ) {
	const [ draft, setDraft ] = useState( String( value ?? '' ) );
	const [ editingGradient, setEditingGradient ] = useState( false );
	const [ simpleShadow, setSimpleShadow ] = useState( false );
	const match = /^(-?\d*\.?\d+)([a-z%]*)$/i.exec( draft );
	const isDimension = [ 'dimension', 'radius', 'box' ].includes(
		definition.kind
	);
	const numeric = isDimension || definition.kind === 'number';
	const [ advanced, setAdvanced ] = useState( !! draft && ! match );
	const useNumeric = numeric && ! advanced;
	const allowedUnits = [
		...new Set( [
			...( definition.unitless || match?.[ 2 ] === '' ? [ '' ] : [] ),
			...( Array.isArray( units ) ? units : [ 'px', 'rem', 'em', '%' ] ),
			...( match?.[ 2 ] ? [ match[ 2 ] ] : [] ),
		] ),
	];
	const valid =
		!! draft.trim() &&
		window.CSS.supports( definition.css || 'width', draft.trim() ) &&
		( definition.css !== 'background-image' ||
			! /url\s*\(/i.test( draft ) ) &&
		( allowTokens || ! /\bvar\s*\(/i.test( draft ) );
	const canSlide =
		isDimension &&
		! advanced &&
		( ! draft || ( match && match[ 2 ] === 'px' ) );
	if (
		definition.css === 'background-image' &&
		! value &&
		! editingGradient
	) {
		return (
			<Button
				variant="tertiary"
				onClick={ () => setEditingGradient( true ) }
			>
				{ __( 'Add gradient', 'pigment' ) }
			</Button>
		);
	}
	return (
		<FieldStack variant="custom">
			<ValueSample definition={ definition } value={ draft } />
			{ canSlide && definition.css === 'border-radius' && (
				<RangeControl
					label={ __( 'Corner radius (px)', 'pigment' ) }
					withInputField={ false }
					value={ match ? Number( match[ 1 ] ) : 0 }
					min={ 0 }
					max={ Math.max( 64, Number( match?.[ 1 ] || 0 ) ) }
					onChange={ ( next ) => {
						setDraft( next + 'px' );
					} }
				/>
			) }
			{ definition.css === 'background-image' && (
				<GradientPicker
					value={
						/^(linear|radial)-gradient\(/i.test( draft )
							? draft
							: null
					}
					gradients={ [] }
					clearable={ false }
					onChange={ ( next ) => setDraft( next || '' ) }
				/>
			) }
			{ [ 'box-shadow', 'text-shadow' ].includes( definition.css ) && (
				<>
					<Button
						variant="tertiary"
						aria-expanded={ simpleShadow }
						onClick={ () => setSimpleShadow( ! simpleShadow ) }
					>
						{ __( 'Edit shadow layers…', 'pigment' ) }
					</Button>
					{ simpleShadow && (
						<ShadowLayers
							value={ draft }
							text={ definition.css === 'text-shadow' }
							onChange={ setDraft }
						/>
					) }
				</>
			) }
			{ ! simpleShadow && (
				<div className={ styles.input + ' pigment-value-input' }>
					{ useNumeric ? (
						<NativeNumber
							label={ label }
							hideLabelFromVision={ hideLabelFromVision }
							value={ draft }
							units={ allowedUnits }
							dimension={ isDimension }
							onChange={ setDraft }
						/>
					) : (
						<TextControl
							label={ label }
							hideLabelFromVision={ hideLabelFromVision }
							value={ draft }
							onChange={ setDraft }
						/>
					) }
				</div>
			) }
			{ numeric && (
				<Button
					variant="tertiary"
					onClick={ () => {
						if ( ! match && advanced ) {
							// Clear only the uncommitted draft; never write on mode switch.
							setDraft( '' );
						}
						setAdvanced( ! advanced );
					} }
				>
					{ advanced
						? __( 'Use number and unit', 'pigment' )
						: __( 'Enter CSS expression…', 'pigment' ) }
				</Button>
			) }
			<Button
				variant="primary"
				disabled={ ! valid }
				onClick={ () => onChange( draft.trim() ) }
			>
				{ __( 'Apply value', 'pigment' ) }
			</Button>
			{ editingGradient && (
				<Button
					variant="tertiary"
					onClick={ () => {
						setDraft( '' );
						setEditingGradient( false );
					} }
				>
					{ __( 'Cancel gradient', 'pigment' ) }
				</Button>
			) }
			{ !! draft && ! valid && (
				<small>{ __( 'Enter a valid CSS value.', 'pigment' ) }</small>
			) }
		</FieldStack>
	);
}

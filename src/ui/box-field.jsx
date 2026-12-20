import { ChromeIcon } from './chrome-icon';
import { Segments } from './segments';
import { Button } from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { NativeBoxField, supportsNativeBox } from './native';
import { FieldStack } from './field-stack';
import { ValueSample } from './value-sample';
import { ValueField } from './value-field';
import styles from './box-field.module.css';

const sideKeys = [ 'top', 'right', 'bottom', 'left' ];
const cornerKeys = [ 'topLeft', 'topRight', 'bottomRight', 'bottomLeft' ];
const sideLabel = ( key ) =>
	( {
		top: __( 'Top', 'pigment' ),
		right: __( 'Right', 'pigment' ),
		bottom: __( 'Bottom', 'pigment' ),
		left: __( 'Left', 'pigment' ),
		topLeft: __( 'Top left', 'pigment' ),
		topRight: __( 'Top right', 'pigment' ),
		bottomRight: __( 'Bottom right', 'pigment' ),
		bottomLeft: __( 'Bottom left', 'pigment' ),
		horizontal: __( 'Horizontal', 'pigment' ),
		vertical: __( 'Vertical', 'pigment' ),
	} )[ key ];

export function BoxField( props ) {
	const [ advanced, setAdvanced ] = useState( false );
	const native = supportsNativeBox(
		props.value,
		props.definition,
		props.tokens,
		props.units
	);
	if ( ! native ) {
		return <AdvancedBoxField { ...props } />;
	}
	return (
		<FieldStack>
			{ advanced ? (
				<AdvancedBoxField { ...props } />
			) : (
				<>
					{ props.definition.kind === 'radius' &&
						typeof props.value === 'string' && (
							<ValueSample
								definition={ props.definition }
								value={ props.value }
							/>
						) }
					<NativeBoxField
						key={ JSON.stringify( props.value ) }
						{ ...props }
					/>
				</>
			) }
			<Button
				variant="tertiary"
				onClick={ () => setAdvanced( ! advanced ) }
			>
				{ advanced
					? __( 'Use visual control', 'pigment' )
					: __( 'Advanced box values', 'pigment' ) }
			</Button>
		</FieldStack>
	);
}

function AdvancedBoxField( {
	label,
	value,
	own,
	definition,
	tokens,
	units,
	onChange,
} ) {
	const object =
		!! value && typeof value === 'object' && ! Array.isArray( value );
	const [ split, setSplit ] = useState( object );
	const radius = definition.kind === 'radius';
	let keys = sideKeys;
	if ( radius ) {
		keys = cornerKeys;
	} else if ( definition.axes ) {
		keys = [ 'top', 'left' ];
	}
	let mixed = false;
	let uniform = value;
	if ( object ) {
		const values = keys.map( ( key ) => value[ key ] );
		mixed = values.some( ( item ) => item !== values[ 0 ] );
		uniform = mixed ? undefined : values[ 0 ];
	}
	const update = ( key, next ) => {
		let current = {};
		if ( own && typeof own === 'object' && ! Array.isArray( own ) ) {
			current = { ...own };
		} else if ( typeof own === 'string' ) {
			current = Object.fromEntries(
				keys.map( ( side ) => [ side, own ] )
			);
		} else if ( typeof value === 'string' ) {
			// Explicitly splitting a scalar requires retaining its other sides.
			current = Object.fromEntries(
				keys.map( ( side ) => [ side, value ] )
			);
		}
		onChange( { ...current, [ key ]: next } );
	};
	const nameFor = ( key ) => {
		if ( definition.axes ) {
			return key === 'top'
				? __( 'Row gap', 'pigment' )
				: __( 'Column gap', 'pigment' );
		}
		return sideLabel( key );
	};
	const field = ( key ) => (
		<ValueField
			key={ key }
			label={ nameFor( key ) }
			hideLabelFromVision
			value={ object ? value[ key ] : uniform }
			definition={ definition }
			tokens={ tokens }
			units={ units }
			onChange={ ( next ) => update( key, next ) }
		/>
	);
	return (
		<FieldStack variant="box">
			<Segments className="pigment-box-modes" label={ label }>
				<Button
					aria-pressed={ ! split }
					onClick={ () => setSplit( false ) }
				>
					{ __( 'Together', 'pigment' ) }
				</Button>
				<Button
					aria-pressed={ split }
					onClick={ () => setSplit( true ) }
				>
					{ radius
						? __( 'Corners', 'pigment' )
						: __( 'Individual', 'pigment' ) }
				</Button>
			</Segments>
			{ ! split && mixed && (
				<small>
					{ __(
						'Mixed values. Applying a value replaces them all.',
						'pigment'
					) }
				</small>
			) }
			{ split ? (
				<div className={ styles.grid + ' pigment-box-grid' }>
					{ keys.map( ( key ) => (
						<div key={ key }>
							<small>{ nameFor( key ) }</small>
							{ field( key ) }
						</div>
					) ) }
				</div>
			) : (
				<ValueField
					label={ label }
					hideLabelFromVision
					value={ uniform }
					definition={ definition }
					tokens={ tokens }
					units={ units }
					onChange={ ( next ) => {
						if ( definition.css === 'padding' || object ) {
							const previous =
								own && typeof own === 'object' ? own : {};
							onChange( {
								...previous,
								...Object.fromEntries(
									keys.map( ( key ) => [ key, next ] )
								),
							} );
						} else {
							onChange( next );
						}
					} }
				/>
			) }
		</FieldStack>
	);
}

export function UnitsField( {
	label = __( 'Allowed units', 'pigment' ),
	value,
	onChange,
} ) {
	const selected = Array.isArray( value ) ? value : [];
	const units = [
		...new Set( [
			'px',
			'rem',
			'em',
			'%',
			'vw',
			'vh',
			'ch',
			'vmin',
			'vmax',
			...selected,
		] ),
	];
	return (
		<div
			role="group"
			aria-label={ label }
			className={ styles.units + ' pigment-unit-options' }
		>
			{ units.map( ( unit ) => (
				<Button
					key={ unit }
					aria-pressed={ selected.includes( unit ) }
					onClick={ () =>
						onChange(
							selected.includes( unit )
								? selected.filter( ( item ) => item !== unit )
								: [ ...selected, unit ]
						)
					}
				>
					<span>{ unit }</span>
					{ selected.includes( unit ) && <ChromeIcon name="check" /> }
				</Button>
			) ) }
		</div>
	);
}

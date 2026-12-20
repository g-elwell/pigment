import { Button, RangeControl, TextControl } from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { ColourField } from './colour-field';
import { ChromeIcon } from './chrome-icon';
import { isLiteralColour } from './colour-value';
import { FieldStack } from './field-stack';
import styles from './shadow-layers.module.css';

function ShadowBuilder( { text, onChange, initial: shadow } ) {
	const update = ( key, value ) => {
		const next = { ...shadow, [ key ]: value };
		const lengths = [ next.x, next.y, next.blur ];
		if ( ! text ) {
			lengths.push( next.spread );
		}
		onChange(
			lengths.map( ( length ) => length + 'px' ).join( ' ' ) +
				' ' +
				next.colour +
				( next.inset ? ' inset' : '' )
		);
	};
	return (
		<FieldStack variant="custom">
			{ [ 'x', 'y', 'blur', ...( text ? [] : [ 'spread' ] ) ].map(
				( key ) => (
					<RangeControl
						key={ key }
						label={
							{
								x: __( 'Horizontal offset', 'pigment' ),
								y: __( 'Vertical offset', 'pigment' ),
								blur: __( 'Blur', 'pigment' ),
								spread: __( 'Spread', 'pigment' ),
							}[ key ]
						}
						min={
							key === 'blur' ? 0 : Math.min( -40, shadow[ key ] )
						}
						max={ Math.max( 80, shadow[ key ] ) }
						value={ shadow[ key ] }
						onChange={ ( next ) => update( key, next ) }
					/>
				)
			) }
			<ColourField
				label={ __( 'Shadow colour', 'pigment' ) }
				value={ shadow.colour }
				allowTokens={ false }
				inline
				onChange={ ( next ) => update( 'colour', next ) }
			/>
		</FieldStack>
	);
}

function splitShadowLayers( value ) {
	if ( ! value || value === 'none' ) {
		return [];
	}
	const layers = [];
	let depth = 0;
	let start = 0;
	for ( let index = 0; index < value.length; index++ ) {
		const char = value[ index ];
		if ( char === '(' ) {
			depth++;
		} else if ( char === ')' ) {
			depth--;
		} else if ( char === ',' && depth === 0 ) {
			layers.push( value.slice( start, index ).trim() );
			start = index + 1;
		}
	}
	layers.push( value.slice( start ).trim() );
	return layers;
}

/* Recognise the simple px subset only; do not guess at CSS expressions. */
function simpleShadowValue( value, text ) {
	const parts = value
		.trim()
		.match(
			/^(inset\s+)?(-?\d*\.?\d+px|0)\s+(-?\d*\.?\d+px|0)(?:\s+(-?\d*\.?\d+px|0))?(?:\s+(-?\d*\.?\d+px|0))?\s+(.+?)(\s+inset)?$/
		);
	if ( ! parts ) {
		return null;
	}
	const [ , leadingInset, x, y, blur, spread, colour, trailingInset ] = parts;
	const inset = !! ( leadingInset || trailingInset );
	if (
		( text && ( inset || spread !== undefined ) ) ||
		! isLiteralColour( colour ) ||
		parseFloat( blur || '0' ) < 0
	) {
		return null;
	}
	return {
		x: parseFloat( x ),
		y: parseFloat( y ),
		blur: parseFloat( blur || '0' ),
		spread: parseFloat( spread || '0' ),
		colour,
		inset,
	};
}

export function ShadowLayers( { value, text, onChange } ) {
	const [ layers, setLayers ] = useState( () => splitShadowLayers( value ) );
	const [ editing, setEditing ] = useState( -1 );
	const update = ( next ) => {
		setLayers( next );
		onChange( next.join( ', ' ) || 'none' );
	};
	return (
		<div className={ styles.layers + ' pigment-shadow-layers' }>
			{ layers.map( ( layer, index ) => (
				<div
					key={ index }
					className={ styles.layer + ' pigment-shadow-layer' }
				>
					<TextControl
						label={
							__( 'Shadow layer', 'pigment' ) +
							' ' +
							( index + 1 )
						}
						value={ layer }
						onChange={ ( next ) =>
							update(
								layers.map( ( previous, position ) =>
									position === index ? next : previous
								)
							)
						}
					/>
					<div
						className={
							styles.actions + ' pigment-shadow-layer-actions'
						}
					>
						<Button
							variant="tertiary"
							aria-expanded={ editing === index }
							disabled={ ! simpleShadowValue( layer, text ) }
							onClick={ () =>
								setEditing( editing === index ? -1 : index )
							}
						>
							{ __( 'Visual editor', 'pigment' ) }
						</Button>
						<Button
							className={ styles.move }
							variant="tertiary"
							disabled={ index === 0 }
							label={ __( 'Move shadow up', 'pigment' ) }
							onClick={ () => {
								const next = [ ...layers ];
								[ next[ index - 1 ], next[ index ] ] = [
									next[ index ],
									next[ index - 1 ],
								];
								setEditing( -1 );
								update( next );
							} }
						>
							<ChromeIcon name="arrowUp" />
						</Button>
						<Button
							variant="tertiary"
							isDestructive
							onClick={ () => {
								setEditing( -1 );
								update(
									layers.filter(
										( _, position ) => position !== index
									)
								);
							} }
						>
							{ __( 'Remove', 'pigment' ) }
						</Button>
					</div>
					{ editing === index && simpleShadowValue( layer, text ) && (
						<ShadowBuilder
							text={ text }
							initial={ simpleShadowValue( layer, text ) }
							onChange={ ( next ) =>
								update(
									layers.map( ( previous, position ) =>
										position === index ? next : previous
									)
								)
							}
						/>
					) }
				</div>
			) ) }
			<Button
				variant="secondary"
				onClick={ () =>
					update( [
						...layers,
						text ? '0 2px 4px #0003' : '0 4px 12px #0003',
					] )
				}
			>
				{ __( 'Add shadow layer', 'pigment' ) }
			</Button>
		</div>
	);
}

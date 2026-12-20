import { Button, GradientPicker, TextareaControl } from '@wordpress/components';
import { useId, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { FieldStack } from './field-stack';
import { Segments } from './segments';
import { ValueSample } from './value-sample';
import styles from './custom-value.module.css';

// The native picker falls back to a different gradient for unsupported CSS.
function canPick( value ) {
	return (
		/^(linear|radial)-gradient\(/i.test( value ) &&
		! /\b(?!rgba?\(|hsla?\()[a-z-]+\(/i.test(
			value.slice( value.indexOf( '(' ) + 1 )
		) &&
		! /\d(?:px|em|rem|vw|vh)\b/i.test( value ) &&
		window.CSS.supports( 'background-image', value )
	);
}

export function GradientField( { value, definition, allowTokens, onChange } ) {
	const errorId = useId();
	const [ draft, setDraft ] = useState( value || '' );
	const [ editing, setEditing ] = useState( !! value );
	const [ css, setCss ] = useState( !! value && ! canPick( value ) );
	const next = draft.trim();
	const valid =
		!! next &&
		window.CSS.supports( 'background-image', next ) &&
		! /url\s*\(/i.test( next ) &&
		( allowTokens || ! /\bvar\s*\(/i.test( next ) );
	if ( ! editing ) {
		return (
			<Button
				variant="tertiary"
				onClick={ () => {
					setDraft( 'linear-gradient(90deg, #000 0%, #fff 100%)' );
					setCss( false );
					setEditing( true );
				} }
			>
				{ __( 'Add gradient', 'pigment' ) }
			</Button>
		);
	}
	return (
		<FieldStack variant="custom">
			<Segments label={ __( 'Gradient editor', 'pigment' ) }>
				<Button
					aria-pressed={ ! css }
					disabled={ ! valid || ! canPick( next ) }
					onClick={ () => setCss( false ) }
				>
					{ __( 'Picker', 'pigment' ) }
				</Button>
				<Button aria-pressed={ css } onClick={ () => setCss( true ) }>
					{ __( 'CSS', 'pigment' ) }
				</Button>
			</Segments>
			{ css ? (
				<>
					{ valid && (
						<ValueSample definition={ definition } value={ next } />
					) }
					<TextareaControl
						label={ __( 'Gradient CSS', 'pigment' ) }
						rows={ 3 }
						value={ draft }
						onChange={ setDraft }
						aria-invalid={ ! valid || undefined }
						aria-errormessage={ ! valid ? errorId : undefined }
						__nextHasNoMarginBottom
					/>
					{ ! valid && (
						<small
							id={ errorId }
							role="status"
							className={ styles.error }
						>
							{ __(
								'Enter a valid CSS gradient without URLs.',
								'pigment'
							) }
						</small>
					) }
				</>
			) : (
				<GradientPicker
					value={ next }
					gradients={ [] }
					clearable={ false }
					onChange={ ( gradient ) => setDraft( gradient || '' ) }
				/>
			) }
			<div className={ styles.actions }>
				{ ! value && (
					<Button
						variant="tertiary"
						onClick={ () => setEditing( false ) }
					>
						{ __( 'Cancel gradient', 'pigment' ) }
					</Button>
				) }
				<Button
					variant="primary"
					disabled={ ! valid }
					onClick={ () => onChange( next ) }
				>
					{ __( 'Apply value', 'pigment' ) }
				</Button>
			</div>
		</FieldStack>
	);
}

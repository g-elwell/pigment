import { Button, ColorPicker, TextControl } from '@wordpress/components';
import { useId, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { colourReference, isLiteralColour } from './colour-value';
import styles from './custom-colour.module.css';

export function CustomColour( {
	value,
	setDraft,
	linked,
	allowExpressions,
	onApply,
	renderActions,
} ) {
	const errorId = useId();
	const colour = value.trim();
	const hex = /^#(?:[\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i.test(
		colour
	);
	const [ css, setCss ] = useState( !! colour && ! hex );
	const literal = isLiteralColour( colour );
	const valid =
		literal ||
		( allowExpressions &&
			! colourReference( colour ) &&
			window.CSS.supports( 'color', colour ) );
	const invalid = !! colour && ! valid;
	const apply = () => onApply( colour );
	const disabled = ! valid || ( ! css && ! hex );
	return (
		<div className={ styles.custom + ' pigment-colour-custom' }>
			{ css ? (
				<>
					<div className={ styles.value }>
						<span
							className={ styles.preview }
							aria-hidden="true"
							style={ {
								backgroundColor: literal ? colour : undefined,
							} }
						/>{ ' ' }
						<TextControl
							label={ __( 'CSS colour', 'pigment' ) }
							value={ value }
							onChange={ setDraft }
							aria-invalid={ invalid }
							aria-errormessage={ invalid ? errorId : undefined }
							__nextHasNoMarginBottom
						/>
					</div>
					{ invalid && (
						<span
							id={ errorId }
							className={ styles.hint }
							role="status"
						>
							{ allowExpressions
								? __(
										'Enter a valid CSS colour or choose a token.',
										'pigment'
									)
								: __(
										'Enter a colour without a token reference.',
										'pigment'
									) }
						</span>
					) }
				</>
			) : (
				<div className={ styles.picker + ' pigment-colour-picker' }>
					<ColorPicker
						color={ hex ? colour : '#000000' }
						onChange={ setDraft }
						enableAlpha
					/>
				</div>
			) }
			<Button variant="tertiary" onClick={ () => setCss( ! css ) }>
				{ css
					? __( 'Show colour picker', 'pigment' )
					: __( 'Enter CSS colour', 'pigment' ) }
			</Button>
			{ ! css && ! hex && colour && (
				<span className={ styles.hint }>
					{ __(
						'Choose a colour to replace the CSS value.',
						'pigment'
					) }
				</span>
			) }
			{ linked && (
				<span className={ styles.hint }>
					{ __(
						'Applying a custom colour unlinks this property from its token.',
						'pigment'
					) }
				</span>
			) }
			{ renderActions ? (
				renderActions( apply, disabled )
			) : (
				<Button
					variant="primary"
					disabled={ disabled }
					onClick={ apply }
				>
					{ __( 'Apply colour', 'pigment' ) }
				</Button>
			) }
		</div>
	);
}

import { Segments } from './segments';
import { Button, SelectControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { ChromeIcon } from './chrome-icon';
import { PositionField } from './native';
import styles from './visual-choices.module.css';

export function VisualChoices( {
	definition,
	value,
	onChange,
	label,
	options,
} ) {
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
	const extra = options.filter(
		( option ) => ! Object.hasOwn( labels, option.value )
	);
	const current = extra.find( ( option ) => option.value === value );
	return (
		<div className={ styles.row }>
			<Segments
				className={
					styles.choices + ' pigment-visual-choices is-alignment'
				}
				label={ label }
			>
				{ Object.entries( labels ).map( ( [ option, name ] ) => (
					<Button
						key={ option }
						label={ name }
						showTooltip
						aria-pressed={ value === option }
						onClick={ () => onChange( option ) }
					>
						<ChromeIcon name={ option } />
					</Button>
				) ) }
			</Segments>
			{ extra.length > 0 && (
				<SelectControl
					label={ label }
					hideLabelFromVision
					value={ current?.value || '' }
					options={ [
						{
							value: '',
							label: __( 'More…', 'pigment' ),
							disabled: true,
						},
						...extra.map( ( option ) => ( {
							...option,
							label:
								{
									start: __( 'Start', 'pigment' ),
									end: __( 'End', 'pigment' ),
								}[ option.value ] || option.label,
						} ) ),
					] }
					onChange={ ( next ) => {
						if ( next && next !== value ) {
							onChange( next );
						}
					} }
					__nextHasNoMarginBottom
				/>
			) }
		</div>
	);
}

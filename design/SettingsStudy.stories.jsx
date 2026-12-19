import { useState } from '@wordpress/element';
import { ToggleControl, TextControl } from '@wordpress/components';
import { PropertyRow } from '../src/ui/property-row';
import styles from './SettingsStudy.module.css';

export default { title: 'Compositions/Settings study', id: 'settings-study' };

const options = [
	[ 'Custom colours', true, undefined ],
	[ 'Default palette', true, false ],
	[ 'Custom gradients', false, undefined ],
	[ 'Default duotone presets', true, true ],
];

function Study( { compare } ) {
	const [ values, setValues ] = useState( options.map( ( item ) => item[ 2 ] ) );
	const [ width, setWidth ] = useState( '680px' );
	function update( index, next ) {
		setValues( ( previous ) => previous.map( ( value, i ) => i === index ? next : value ) );
	}
	return (
		<div className={ styles.study }>
			{ ( compare ? [ 'Stacked', 'Aligned' ] : [ 'Aligned' ] ).map( ( mode ) => (
				<section key={ mode } aria-label={ mode } className={ styles.panel + ' pigment-inspector' }>
					<h2>{ mode }</h2>
					<h3>Colour</h3>
					{ options.map( ( [ name, inherited, saved ], index ) => {
						const own = values[ index ];
						return (
							<div key={ name }>
								<PropertyRow
									name={ name }
									settingToggle={ mode === 'Aligned' }
									inheritedValue={ inherited }
									wide
									mobileCompact
									source={ own === undefined ? 'inherited' : 'override' }
									onReset={ own === undefined ? undefined : () => update( index, undefined ) }
									modified={ own !== saved }
									savedValue={ saved }
									currentValue={ own }
									onRestore={ () => update( index, saved ) }
								>
									<ToggleControl label={ name } hideLabelFromVision checked={ own ?? inherited } onChange={ ( next ) => update( index, next ) } />
								</PropertyRow>
							</div>
						);
					} ) }
					<h3>Layout</h3>
					<PropertyRow name="Content width" source={ width === undefined ? 'inherited' : 'override' }
						wide modified={ width !== '680px' } savedValue="680px" currentValue={ width }
						onRestore={ () => setWidth( '680px' ) }
						onReset={ width === undefined ? undefined : () => setWidth( undefined ) }>
						<TextControl label="Content width" hideLabelFromVision value={ width ?? '620px' } onChange={ setWidth } />
					</PropertyRow>
				</section>
			) ) }
		</div>
	);
}

export const Comparison = { render: () => <Study compare /> };
export const Narrow = { render: () => <Study /> };

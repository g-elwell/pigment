import { useState } from '@wordpress/element';
import { FormToggle, SelectControl, TextControl } from '@wordpress/components';
import { NativeNumber } from '../src/ui/native';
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
	const [ values, setValues ] = useState(
		options.map( ( item ) => item[ 2 ] )
	);
	const [ width, setWidth ] = useState( '680px' );
	function update( index, next ) {
		setValues( ( previous ) =>
			previous.map( ( value, i ) => ( i === index ? next : value ) )
		);
	}
	return (
		<div className={ styles.study }>
			{ ( compare ? [ 'Stacked', 'Aligned' ] : [ 'Aligned' ] ).map(
				( mode ) => (
					<section
						key={ mode }
						aria-label={ mode }
						className={ styles.panel + ' pigment-inspector' }
					>
						<h2>{ mode }</h2>
						<h3>Colour</h3>
						{ options.map(
							( [ name, inherited, saved ], index ) => {
								const own = values[ index ];
								return (
									<div key={ name }>
										<PropertyRow
											name={ name }
											settingToggle={ mode === 'Aligned' }
											inheritedValue={ inherited }
											wide
											mobileCompact
											source={
												own === undefined
													? 'inherited'
													: 'override'
											}
											onReset={
												own === undefined
													? undefined
													: () =>
															update(
																index,
																undefined
															)
											}
											modified={ own !== saved }
											savedValue={ saved }
											currentValue={ own }
											onRestore={ () =>
												update( index, saved )
											}
										>
											<FormToggle
												aria-label={ name }
												checked={ own ?? inherited }
												onChange={ ( event ) =>
													update(
														index,
														event.target.checked
													)
												}
											/>
										</PropertyRow>
									</div>
								);
							}
						) }
						<h3>Layout</h3>
						<PropertyRow
							name="Content width"
							source={
								width === undefined ? 'inherited' : 'override'
							}
							wide
							modified={ width !== '680px' }
							savedValue="680px"
							currentValue={ width }
							onRestore={ () => setWidth( '680px' ) }
							onReset={
								width === undefined
									? undefined
									: () => setWidth( undefined )
							}
						>
							<TextControl
								label="Content width"
								hideLabelFromVision
								value={ width ?? '620px' }
								onChange={ setWidth }
							/>
						</PropertyRow>
					</section>
				)
			) }
		</div>
	);
}

export const Comparison = { render: () => <Study compare /> };
export const Narrow = { render: () => <Study /> };

const fields = [
	{ name: 'Custom colours', inherited: true },
	{
		name: 'Allow custom spacing between blocks',
		inherited: false,
		saved: true,
	},
	{ name: 'Steps', inherited: '5', saved: '7', Control: NativeNumber },
	{
		name: 'Measurement unit',
		inherited: 'rem',
		saved: 'px',
		Control: SelectControl,
	},
	{
		name: 'Scale name',
		inherited: 'Default spacing scale',
		Control: TextControl,
	},
];

function MixedSettings() {
	const [ values, setValues ] = useState(
		fields.map( ( field ) => field.saved )
	);
	return (
		<div className={ styles.study }>
			{ [ 'Visible sources', 'Contextual sources' ].map(
				( mode, index ) => (
					<section
						key={ mode }
						aria-label={ mode }
						className={ [
							styles.panel,
							styles.mixed,

							'pigment-inspector',
						]
							.filter( Boolean )
							.join( ' ' ) }
					>
						<h2>{ mode }</h2>
						{ fields.map(
							( { name, inherited, saved, Control }, i ) => {
								const own = values[ i ];
								const value = own ?? inherited;
								const update = ( next ) =>
									setValues( ( prev ) =>
										prev.map( ( item, key ) =>
											key === i ? next : item
										)
									);
								return (
									<PropertyRow
										key={ name }
										name={ name }
										settingToggle={ ! Control }
										setting={ !! index }
										wide={
											! index || Control === TextControl
										}
										inheritedValue={ inherited }
										source={
											own === undefined
												? 'inherited'
												: 'override'
										}
										sourceDetails={ () => (
											<span>
												Inherited value:{ ' ' }
												{ String( inherited ) }
											</span>
										) }
										onReset={
											own === undefined
												? undefined
												: () => update( undefined )
										}
										modified={ own !== saved }
										savedValue={ saved }
										currentValue={ own }
										onRestore={ () => update( saved ) }
									>
										{ Control ? (
											<Control
												label={ name }
												hideLabelFromVision
												value={ value }
												onChange={ update }
												{ ...( Control === SelectControl
													? {
															options: [
																'px',
																'rem',
																'em',
															].map(
																( unit ) => ( {
																	label: unit,
																	value: unit,
																} )
															),
														}
													: {} ) }
											/>
										) : (
											<FormToggle
												aria-label={ name }
												checked={ value }
												onChange={ ( event ) =>
													update(
														event.target.checked
													)
												}
											/>
										) }
									</PropertyRow>
								);
							}
						) }
					</section>
				)
			) }
		</div>
	);
}

export const Mixed = { render: MixedSettings };

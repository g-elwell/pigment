import {
	SelectControl,
	TextControl,
	ToggleControl,
} from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { choices, dimension } from './field-definitions';
import { FieldStack } from './field-stack';
import { ValueField } from './value-field';

export function StructuredSettingsField( {
	label,
	kind,
	value,
	own,
	onChange,
} ) {
	const isFluid = kind === 'fluid';
	const current = value && typeof value === 'object' ? value : {};
	const update = ( key, next ) =>
		onChange( {
			...( own && typeof own === 'object' ? own : {} ),
			[ key ]: next,
		} );
	if ( kind === 'setting-choice' ) {
		const options = [
			{ label: __( 'Disabled', 'pigment' ), value: 'false' },
			{ label: __( 'Enabled', 'pigment' ), value: 'true' },
			{
				label: __( 'Subsequent paragraphs', 'pigment' ),
				value: 'subsequent',
			},
		];
		return (
			<SelectControl
				label={ label }
				value={ String( value ?? '' ) }
				options={ [
					{
						label: __( 'Choose…', 'pigment' ),
						value: '',
						disabled: true,
					},
					...options,
				] }
				onChange={ ( next ) => {
					if ( next ) {
						onChange(
							next === 'subsequent' ? next : next === 'true'
						);
					}
				} }
			/>
		);
	}
	return (
		<FieldStack>
			{ isFluid && (
				<ToggleControl
					label={ __( 'Enable fluid typography', 'pigment' ) }
					checked={
						value === true ||
						!! ( value && typeof value === 'object' )
					}
					onChange={ onChange }
				/>
			) }
			{ ( ! isFluid || value ) && (
				<>
					{ isFluid ? (
						[
							'minFontSize',
							'minViewportWidth',
							'maxViewportWidth',
						].map( ( key ) => (
							<ValueField
								key={ key }
								label={
									{
										minFontSize: __(
											'Minimum font size',
											'pigment'
										),
										minViewportWidth: __(
											'Minimum viewport',
											'pigment'
										),
										maxViewportWidth: __(
											'Maximum viewport',
											'pigment'
										),
									}[ key ]
								}
								definition={ dimension( 'width' ) }
								value={ current[ key ] }
								onChange={ ( next ) => update( key, next ) }
							/>
						) )
					) : (
						<>
							<SelectControl
								label={ __( 'Scale operator', 'pigment' ) }
								value={ current.operator || '' }
								options={ [
									{
										label: __( 'Choose…', 'pigment' ),
										value: '',
										disabled: true,
									},
									{
										label: __( 'Multiply', 'pigment' ),
										value: '*',
									},
									{
										label: __( 'Add', 'pigment' ),
										value: '+',
									},
								] }
								onChange={ ( next ) => {
									if ( next ) {
										update( 'operator', next );
									}
								} }
							/>
							{ [ 'increment', 'steps', 'mediumStep' ].map(
								( key ) => (
									<TextControl
										key={ key }
										type="number"
										label={
											{
												increment: __(
													'Increment',
													'pigment'
												),
												steps: __( 'Steps', 'pigment' ),
												mediumStep: __(
													'Middle size',
													'pigment'
												),
											}[ key ]
										}
										value={ current[ key ] ?? '' }
										min={ 0 }
										step={ key === 'steps' ? 1 : 'any' }
										onChange={ ( next ) => {
											if (
												next !== '' &&
												Number.isFinite(
													Number( next )
												) &&
												Number( next ) >= 0
											) {
												update( key, Number( next ) );
											}
										} }
									/>
								)
							) }
							<SelectControl
								label={ __( 'Unit', 'pigment' ) }
								value={ current.unit || '' }
								options={ [
									{
										label: __( 'Choose…', 'pigment' ),
										value: '',
										disabled: true,
									},
									...choices( [
										'px',
										'rem',
										'em',
										'%',
										'vw',
										'vh',
									] ),
								] }
								onChange={ ( next ) => {
									if ( next ) {
										update( 'unit', next );
									}
								} }
							/>
						</>
					) }
				</>
			) }
		</FieldStack>
	);
}

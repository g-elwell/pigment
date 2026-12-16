import { Disclosure } from './disclosure';
import { Button, Modal, Notice, TextControl } from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { ColourField } from './colour-field';
import { FieldStack } from './field-stack';
import styles from './create-token.module.css';

export function CreateToken( { type, onCreate, onClose } ) {
	const [ name, setName ] = useState( '' );
	const [ slug, setSlug ] = useState( null );
	const [ error, setError ] = useState( '' );
	const nextSlug =
		slug ??
		name
			.normalize( 'NFKD' )
			.replace( /[\u0300-\u036f]/g, '' )
			.toLowerCase()
			.replace( /[^a-z0-9]+/g, '-' )
			.replace( /^-+|-+$/g, '' );
	const create = ( value ) => {
		try {
			onCreate( nextSlug, { name: name.trim(), [ type.field ]: value } );
		} catch ( e ) {
			setError( e.message );
		}
	};
	const actions = ( apply, disabled ) => (
		<>
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			<div className={ styles.actions }>
				<Button variant="tertiary" onClick={ onClose }>
					{ __( 'Cancel', 'pigment' ) }
				</Button>
				<Button
					variant="primary"
					disabled={ disabled || ! name.trim() || ! nextSlug }
					onClick={ apply }
				>
					{ __( 'Create token', 'pigment' ) }
				</Button>
			</div>
		</>
	);
	return (
		<Modal
			title={ __( 'Add token', 'pigment' ) }
			onRequestClose={ onClose }
			className={ styles.modal }
		>
			<FieldStack variant="form">
				<TextControl
					label={ __( 'Name', 'pigment' ) }
					value={ name }
					onChange={ setName }
					__nextHasNoMarginBottom
				/>
				<Disclosure title={ __( 'Advanced', 'pigment' ) }>
					<TextControl
						label={ __( 'Preset slug', 'pigment' ) }
						value={ nextSlug }
						onChange={ setSlug }
						__nextHasNoMarginBottom
					/>
				</Disclosure>
				{ type.field === 'color' ? (
					<ColourField
						label={ __( 'Colour', 'pigment' ) }
						inline
						allowTokens={ false }
						onChange={ create }
						renderActions={ actions }
					/>
				) : (
					actions( () => create( type.initial ), false )
				) }
			</FieldStack>
		</Modal>
	);
}

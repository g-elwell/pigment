import { Button, TextControl } from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { FieldStack } from './field-stack';

export function ImageValueField( { label, value, onChange, selectImage } ) {
	const initial = typeof value === 'string' ? value : value?.url || '';
	const [ draft, setDraft ] = useState( initial );
	const valid = /^https?:\/\//i.test( draft ) || /^\/(?!\/)/.test( draft );
	const browse = () => {
		if ( selectImage ) {
			selectImage( setDraft );
			return;
		}
		const frame = window.wp.media( {
			title: __( 'Select background image', 'pigment' ),
			button: { text: __( 'Use image', 'pigment' ) },
			library: { type: 'image' },
			multiple: false,
		} );
		frame.once( 'select', () => {
			const image = frame.state().get( 'selection' ).first()?.toJSON();
			if ( image?.url ) {
				setDraft( image.url );
			}
		} );
		frame.open();
	};
	return (
		<FieldStack>
			{ ( selectImage || window.wp?.media ) && (
				<Button variant="secondary" onClick={ browse }>
					{ __( 'Choose from media library', 'pigment' ) }
				</Button>
			) }
			<TextControl
				label={ label }
				value={ draft }
				onChange={ setDraft }
				help={ __( 'Image URL or site-relative path.', 'pigment' ) }
			/>
			<Button
				variant="secondary"
				disabled={ ! valid }
				onClick={ () =>
					onChange( {
						...( typeof value === 'object' ? value : {} ),
						url: draft,
					} )
				}
			>
				{ __( 'Apply image', 'pigment' ) }
			</Button>
		</FieldStack>
	);
}

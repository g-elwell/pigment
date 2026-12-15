import { __ } from '@wordpress/i18n';

export function weightLabel( value ) {
	const name = {
		100: __( 'Thin', 'pigment' ),
		200: __( 'Extra light', 'pigment' ),
		300: __( 'Light', 'pigment' ),
		400: __( 'Regular', 'pigment' ),
		500: __( 'Medium', 'pigment' ),
		600: __( 'Semi-bold', 'pigment' ),
		700: __( 'Bold', 'pigment' ),
		800: __( 'Extra bold', 'pigment' ),
		900: __( 'Black', 'pigment' ),
	}[ value ];
	return name ? name + ' · ' + value : value;
}

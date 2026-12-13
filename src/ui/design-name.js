import { __ } from '@wordpress/i18n';

export function designDisplayName( design ) {
	const defaults = [
		'custom styles',
		__( 'Custom Styles' ).toLowerCase(),
		'live design',
		__( 'Live design', 'pigment' ).toLowerCase(),
	];
	if ( defaults.includes( design.name?.toLowerCase() ) ) {
		return design.status === 'live'
			? __( 'Published styles', 'pigment' )
			: __( 'Previous published styles', 'pigment' );
	}
	return design.name;
}

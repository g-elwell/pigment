import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { defaultTokenGroup } from '../document';
import styles from './token-group.module.css';
import { Disclosure } from './disclosure';

export const tokenGroupLabel = ( group ) =>
	( {
		theme: __( 'Theme', 'pigment' ),
		custom: __( 'Custom', 'pigment' ),
		default: __( 'WordPress defaults', 'pigment' ),
		blocks: __( 'Block defaults', 'pigment' ),
	} )[ group ];

export function TokenGroup( {
	group,
	children,
	reveal = false,
	initialOpen = false,
	title,
} ) {
	const [ expanded, setExpanded ] = useState(
		initialOpen || ! defaultTokenGroup( group )
	);
	const open = reveal || expanded;
	return (
		<Disclosure
			title={ title || tokenGroupLabel( group ) }
			className={ styles.group + ' pigment-token-group' }
			data-token-group={ group }
			open={ open }
			onToggle={ ( event ) => {
				if ( ! reveal ) {
					setExpanded( event.currentTarget.open );
				}
			} }
		>
			{ open && children }
		</Disclosure>
	);
}

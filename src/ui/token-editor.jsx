import { Button, Modal, Popover } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import styles from './token-editor.module.css';

export function TokenEditor( { narrow, anchor, onClose, children } ) {
	const Overlay = narrow ? Modal : Popover;
	return (
		<Overlay
			{ ...( narrow
				? {
						title: __( 'Edit token', 'pigment' ),
						onRequestClose: onClose,
						className: styles.sheet + ' pigment-token-sheet',
					}
				: {
						anchor,
						placement: 'left-start',
						focusOnMount: 'firstElement',
						offset: 8,
						onClose,
						className: styles.popover + ' pigment-token-popover',
					} ) }
		>
			{ children }
		</Overlay>
	);
}

export function TokenDetail( { children } ) {
	return (
		<div
			className={ styles.detail + ' pigment-token pigment-token-detail' }
		>
			{ children }
		</div>
	);
}

export function TokenTitle( { children } ) {
	return (
		<div className={ styles.title + ' pigment-token-title' }>
			{ children }
		</div>
	);
}

export function TokenClose( props ) {
	return (
		<Button
			{ ...props }
			className={ styles.close + ' pigment-token-close' }
		/>
	);
}

export function TokenLayers( { children } ) {
	return (
		<div className={ styles.layers + ' pigment-token-layers' }>
			{ children }
		</div>
	);
}

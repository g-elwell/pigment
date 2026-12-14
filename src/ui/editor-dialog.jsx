import { Modal } from '@wordpress/components';
import styles from './editor-dialog.module.css';

export function EditorDialog( { composition = false, children, ...props } ) {
	return (
		<Modal
			{ ...props }
			className={
				composition
					? styles.composition + ' pigment-composition-dialog'
					: styles.code + ' pigment-code-modal'
			}
		>
			{ children }
		</Modal>
	);
}

export function CodeField( { children } ) {
	return (
		<div className={ styles.field + ' pigment-json-field' }>
			{ children }
		</div>
	);
}

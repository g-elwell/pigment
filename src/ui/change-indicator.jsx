import { __ } from '@wordpress/i18n';
import styles from './change-indicator.module.css';

export function ChangeIndicator() {
	return (
		<span
			className={ styles.indicator + ' pigment-change-indicator' }
			role="img"
			aria-label={ __( 'Unsaved changes', 'pigment' ) }
		/>
	);
}

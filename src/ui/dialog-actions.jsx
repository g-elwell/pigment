import styles from './dialog-actions.module.css';

export function DialogActions( { children, className = '' } ) {
	return (
		<div
			className={
				styles.actions + ' pigment-dialog-actions ' + className
			}
		>
			{ children }
		</div>
	);
}

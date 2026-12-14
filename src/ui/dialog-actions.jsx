import styles from './dialog-actions.module.css';

export function DialogActions( { children, sticky = false, className = '' } ) {
	return (
		<div
			className={
				styles.actions +
				' pigment-dialog-actions ' +
				className +
				( sticky ? ' ' + styles.sticky : '' )
			}
		>
			{ children }
		</div>
	);
}

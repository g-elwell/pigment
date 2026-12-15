import styles from './segments.module.css';

export function Segments( { label, className = '', children } ) {
	return (
		<div
			className={ styles.group + ' ' + className }
			role="group"
			aria-label={ label }
		>
			{ children }
		</div>
	);
}

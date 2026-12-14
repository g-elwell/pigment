import styles from './app-shell.module.css';

export function AppShell( { children, className = '', ...props } ) {
	return (
		<div
			{ ...props }
			className={ styles.app + ' pigment-app ' + className }
		>
			{ children }
		</div>
	);
}

export function AppLoading( { children } ) {
	return (
		<div className={ styles.loading + ' pigment-loading' }>
			{ children }
		</div>
	);
}

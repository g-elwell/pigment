import { Button } from '@wordpress/components';
import styles from './token-grid.module.css';

export function TokenGrid( { children } ) {
	return (
		<div
			className={
				styles.grid + ' pigment-palette-grid pigment-token-grid'
			}
		>
			{ children }
		</div>
	);
}

export function TokenTile( { selected, children, ...props } ) {
	return (
		<Button
			{ ...props }
			className={
				styles.tile +
				' pigment-palette-tile' +
				( selected ? ' ' + styles.selected + ' is-selected' : '' )
			}
		>
			{ children }
		</Button>
	);
}

export function TokenOrigin( { children } ) {
	return (
		<small className={ styles.origin + ' pigment-token-origin' }>
			{ children }
		</small>
	);
}

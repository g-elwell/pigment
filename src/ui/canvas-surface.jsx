import { __ } from '@wordpress/i18n';
import styles from './canvas-surface.module.css';

export function CanvasSurface( {
	as: Surface = 'div',
	loading,
	updating,
	children,
	...props
} ) {
	return (
		<Surface
			{ ...props }
			className={
				styles.surface +
				' pigment-canvas' +
				( loading ? ' ' + styles.loading + ' pigment-loading' : '' )
			}
		>
			{ children }
			{ updating && (
				<span className={ styles.updating } role="status">
					{ __( 'Updating preview…', 'pigment' ) }
				</span>
			) }
		</Surface>
	);
}

export function CanvasStage( { mode, stageRef, children, ...props } ) {
	return (
		<div
			{ ...props }
			ref={ stageRef }
			className={ styles.stage + ' pigment-stage is-' + mode }
			data-mode={ mode }
		>
			{ children }
		</div>
	);
}

export function CanvasBoard( { focus, children, ...props } ) {
	return (
		<div
			{ ...props }
			className={ styles.board + ' pigment-board' }
			data-focus={ focus ? 'true' : undefined }
		>
			{ children }
		</div>
	);
}

export function EmptyCanvas( { children } ) {
	return (
		<div className={ styles.empty + ' pigment-empty-canvas' }>
			{ children }
		</div>
	);
}

export function IsolateEmpty( { children } ) {
	return (
		<p className={ styles.isolateEmpty + ' pigment-isolate-empty' }>
			{ children }
		</p>
	);
}

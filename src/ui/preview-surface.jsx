import styles from './preview-surface.module.css';
import selectionStyles from './canvas-selection.module.css';

export function PreviewCard( { selected, cardRef, children, ...props } ) {
	return (
		<article
			{ ...props }
			ref={ cardRef }
			className={
				styles.card +
				' pigment-preview-card' +
				( selected ? ' is-selected' : '' )
			}
			data-selected={ selected ? 'true' : undefined }
		>
			{ children }
		</article>
	);
}

export function FrameViewport( { children, ...props } ) {
	return (
		<div
			{ ...props }
			className={
				styles.viewport +
				' ' +
				selectionStyles.frameOutline +
				' pigment-frame-viewport'
			}
		>
			{ children }
		</div>
	);
}

export function FrameRender( { bodyRef, children, ...props } ) {
	return (
		<div
			{ ...props }
			ref={ bodyRef }
			className={ styles.render + ' pigment-frame-render' }
		>
			{ children }
		</div>
	);
}

export function FramePlaceholder( { children } ) {
	return (
		<div className={ styles.placeholder + ' pigment-frame-placeholder' }>
			{ children }
		</div>
	);
}

export function MeasuredPreview( { measureRef, children } ) {
	return (
		<div
			ref={ measureRef }
			className={ styles.measured + ' pigment-measured-preview' }
		>
			{ children }
		</div>
	);
}

export function PreviewUpdating( { children } ) {
	return (
		<span className={ styles.updating + ' pigment-frame-updating' }>
			{ children }
		</span>
	);
}

export function PreviewError( { children } ) {
	return (
		<div className={ styles.error + ' pigment-preview-error' }>
			{ children }
		</div>
	);
}

/* Selection chrome stays outside the rendered theme document. */
export function PreviewSelection( { bounds, label } ) {
	return (
		<div
			aria-hidden="true"
			className={
				styles.selection +
				' ' +
				selectionStyles.outline +
				' pigment-preview-selection'
			}
			style={ bounds }
		>
			<span
				className={
					styles.selectionLabel + ' ' + selectionStyles.label
				}
			>
				{ label }
			</span>
		</div>
	);
}

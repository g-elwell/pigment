import { Button } from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';
import { MIN_CANVAS_ZOOM } from '../frames';
import { ChromeIcon } from './chrome-icon';
import styles from './canvas-toolbar.module.css';

export function CanvasToolbar( {
	focus,
	isolate = false,
	canIsolate = false,
	frameIndex = -1,
	frameCount = 0,
	onCycleFrame,
	zoom,
	hasSelection,
	onModeChange,
	onZoomChange,
	onFit,
} ) {
	return (
		<div className={ styles.toolbar + ' pigment-floating-tools' }>
			<div className={ styles.segment + ' pigment-segment' }>
				<Button
					aria-pressed={ focus }
					className={ focus ? styles.active + ' is-active' : '' }
					onClick={ () => onModeChange( 'focus' ) }
				>
					{ __( 'Focus', 'pigment' ) }
				</Button>
				<Button
					aria-pressed={ ! focus && ! isolate }
					className={
						! focus && ! isolate ? styles.active + ' is-active' : ''
					}
					onClick={ () => onModeChange( 'canvas' ) }
				>
					{ __( 'Canvas', 'pigment' ) }
				</Button>
				{ canIsolate && (
					<Button
						aria-pressed={ isolate }
						className={
							isolate ? styles.active + ' is-active' : ''
						}
						onClick={ () => onModeChange( 'isolate' ) }
					>
						{ __( 'Isolate', 'pigment' ) }
					</Button>
				) }
			</div>
			{ focus && frameCount > 0 && (
				<div
					className={
						styles.segment +
						' ' +
						styles.zoom +
						' pigment-segment pigment-zoom'
					}
					role="group"
					aria-label={ __( 'Frame navigation', 'pigment' ) }
				>
					<Button
						label={ __( 'Previous frame', 'pigment' ) }
						disabled={ frameCount < 2 }
						onClick={ () => onCycleFrame( -1 ) }
					>
						<ChromeIcon name="chevronLeft" />
					</Button>
					<span aria-live="polite">
						{ sprintf(
							/* translators: %1$d: Current frame number, %2$d: Total frames. */
							__( '%1$d / %2$d', 'pigment' ),
							frameIndex + 1,
							frameCount
						) }
					</span>
					<Button
						label={ __( 'Next frame', 'pigment' ) }
						disabled={ frameCount < 2 }
						onClick={ () => onCycleFrame( 1 ) }
					>
						<ChromeIcon name="chevronRight" />
					</Button>
				</div>
			) }
			{ ! focus && ! isolate && (
				<div
					className={
						styles.segment +
						' ' +
						styles.zoom +
						' pigment-segment pigment-zoom'
					}
				>
					<Button
						label={ __( 'Zoom out', 'pigment' ) }
						disabled={ zoom <= MIN_CANVAS_ZOOM }
						onClick={ () =>
							onZoomChange(
								Math.max( MIN_CANVAS_ZOOM, zoom - 10 )
							)
						}
					>
						<ChromeIcon name="minus" />
					</Button>
					<span>{ zoom }%</span>
					<Button
						label={ __( 'Zoom in', 'pigment' ) }
						disabled={ zoom >= 100 }
						onClick={ () =>
							onZoomChange( Math.min( 100, zoom + 10 ) )
						}
					>
						<ChromeIcon name="plus" />
					</Button>
					<Button
						title={ __( 'Fit all frames (Shift + 1)', 'pigment' ) }
						onClick={ () => onFit( false ) }
					>
						{ __( 'Fit', 'pigment' ) }
					</Button>
					<Button
						disabled={ ! hasSelection }
						title={ __(
							'Fit selected frame (Shift + 2)',
							'pigment'
						) }
						onClick={ () => onFit( true ) }
					>
						{ __( 'Fit selection', 'pigment' ) }
					</Button>
				</div>
			) }
		</div>
	);
}

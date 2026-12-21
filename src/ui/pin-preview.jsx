import { Button } from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';
import { previewStateForTarget } from '../frames';
import styles from './pin-preview.module.css';

export function PinPreview( {
	target,
	state,
	states,
	previewFrame,
	canvasStatus,
	onPinPreview,
} ) {
	const preview = previewStateForTarget( target );
	if ( ! preview.state || ! previewFrame || ! onPinPreview ) {
		return null;
	}
	const savedPreview = previewFrame?.previewState;
	const matchesPin =
		savedPreview?.state === preview.state &&
		savedPreview?.target?.join( '/' ) === preview.target.join( '/' );
	const pinned = matchesPin && canvasStatus === 'saved';
	const pinning = matchesPin && canvasStatus === 'saving';
	const stateName =
		states.find( ( item ) => item?.value === state )?.label ||
		state.slice( 1 );
	let pinLabel;
	if ( pinned ) {
		pinLabel = sprintf(
			/* translators: %s: frame name. */
			__( 'Preview pinned to %s', 'pigment' ),
			previewFrame.name
		);
	} else if ( pinning ) {
		pinLabel = __( 'Pinning preview…', 'pigment' );
	} else {
		pinLabel = sprintf(
			/* translators: 1: interaction state, 2: frame name. */
			__( 'Pin %1$s preview to %2$s', 'pigment' ),
			stateName,
			previewFrame.name
		);
	}
	return (
		<div className={ styles.pinPreview }>
			<Button
				variant="secondary"
				aria-disabled={ pinned || pinning }
				onClick={ () => {
					if ( ! pinned && ! pinning ) {
						onPinPreview( preview );
					}
				} }
			>
				<span aria-live="polite">{ pinLabel }</span>
			</Button>
			<p>
				{ __(
					'Sets the frame’s default preview state on your canvas.',
					'pigment'
				) }
			</p>
		</div>
	);
}

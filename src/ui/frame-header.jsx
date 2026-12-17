import { Button } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { ChromeIcon } from './chrome-icon';
import styles from './frame-header.module.css';
import selectionStyles from './canvas-selection.module.css';

/* Shared frame chrome. Canvas retains ownership of drag and selection state. */
export function FrameHeader( { frame, onConfigure, ...events } ) {
	return (
		<header className={ styles.bar + ' pigment-frame-bar' } { ...events }>
			<span
				className={
					styles.name +
					' ' +
					selectionStyles.frameLabel +
					' pigment-frame-name'
				}
				title={ frame.name }
			>
				{ frame.name }
			</span>
			{ frame.previewState?.state && (
				<span className={ styles.size + ' pigment-frame-size' }>
					{ frame.previewState.state }
				</span>
			) }
			<span className={ styles.size + ' pigment-frame-size' }>
				{ frame.width } × { frame.height }
			</span>
			<Button
				size="small"
				label={ __( 'Edit frame', 'pigment' ) }
				onClick={ onConfigure }
			>
				<ChromeIcon name="more" />
			</Button>
		</header>
	);
}

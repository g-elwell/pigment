import { Button, Dropdown } from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';
import { ChromeIcon } from './chrome-icon';
import { FrameRendererControl } from './frame-renderer';
import styles from './frame-header.module.css';
import selectionStyles from './canvas-selection.module.css';

/* Shared frame chrome. Canvas retains ownership of drag and selection state. */
export function FrameHeader( {
	frame,
	onChooseContent,
	onRendererChange,
	onConfigure,
	draggable = false,
	...events
} ) {
	const nameClass =
		styles.name + ' ' + selectionStyles.frameLabel + ' pigment-frame-name';
	const frontend = frame.renderer === 'frontend' || frame.source === 'url';
	const renderer = frontend
		? __( 'Front end', 'pigment' )
		: __( 'Editor', 'pigment' );
	return (
		<header className={ styles.bar + ' pigment-frame-bar' } { ...events }>
			{ onChooseContent ? (
				<button
					type="button"
					aria-haspopup="dialog"
					className={ nameClass }
					aria-label={ sprintf(
						/* translators: %s: frame name. */
						__( 'Choose preview content for %s', 'pigment' ),
						frame.name
					) }
					title={ frame.name }
					onClick={ onChooseContent }
				>
					<span className={ styles.nameText }>{ frame.name }</span>
					<ChromeIcon name="chevronDown" />
				</button>
			) : (
				<span className={ nameClass } title={ frame.name }>
					{ frame.name }
				</span>
			) }
			{ draggable && (
				<span
					className={ styles.drag }
					title={ __( 'Drag frame', 'pigment' ) }
				>
					<ChromeIcon name="position" />
				</span>
			) }
			{ frame.previewState?.state && (
				<span
					className={ styles.state }
					title={ frame.previewState.state }
				>
					{ frame.previewState.state }
				</span>
			) }
			{ onRendererChange &&
				( frame.source === 'url' ? (
					<span className={ styles.fixedRenderer } title={ renderer }>
						<ChromeIcon name="global" />
						<span className={ styles.rendererText }>
							{ renderer }
						</span>
					</span>
				) : (
					<Dropdown
						className={ styles.renderer }
						popoverProps={ {
							placement: 'bottom-end',
							className: 'pigment-frame-renderer-popover',
						} }
						renderToggle={ ( { isOpen, onToggle } ) => (
							<Button
								size="small"
								className={ styles.rendererToggle }
								aria-expanded={ isOpen }
								label={ sprintf(
									/* translators: %s: current preview renderer. */
									__( 'Preview renderer: %s', 'pigment' ),
									renderer
								) }
								onClick={ onToggle }
							>
								<ChromeIcon
									name={ frontend ? 'global' : 'layout' }
								/>
								<span className={ styles.rendererText }>
									{ renderer }
								</span>
								<ChromeIcon name="chevronDown" />
							</Button>
						) }
						renderContent={ ( { onClose } ) => (
							<div className={ styles.rendererPanel }>
								<FrameRendererControl
									value={ frontend ? 'frontend' : 'editor' }
									onChange={ ( next ) => {
										if (
											next !==
											( frontend ? 'frontend' : 'editor' )
										) {
											onRendererChange( next );
										}
										onClose();
									} }
								/>
							</div>
						) }
					/>
				) ) }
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

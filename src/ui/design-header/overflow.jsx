import { Button, Dropdown } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { ChromeIcon } from '../chrome-icon';
import styles from './styles.module.css';

export function DesignOverflow( {
	design,
	dirty,
	busy,
	sidebars,
	isLive,
	previewLabel,
	onDuplicate,
	onDelete,
	onPublish,
	onUndo,
	onRedo,
	onPreview,
	onEditJSON,
	onExport,
	onExportLive,
} ) {
	return (
		<Dropdown
			className={ styles.more + ' pigment-header-more' }
			popoverProps={ { placement: 'bottom-end' } }
			renderToggle={ ( { isOpen, onToggle } ) => (
				<Button
					label={ __( 'More actions', 'pigment' ) }
					aria-expanded={ isOpen }
					onClick={ onToggle }
				>
					<ChromeIcon name="more" />
				</Button>
			) }
			renderContent={ ( { onClose } ) => (
				<div
					className={
						styles.menu +
						' ' +
						styles.overflow +
						' pigment-draft-menu-content pigment-header-menu'
					}
				>
					<div className={ styles.menuSection + ' pigment-menu-section' }>
						<Button
							disabled={ busy || ! onDuplicate }
							onClick={ () => {
								onDuplicate();
								onClose();
							} }
						>
							{ __( 'Duplicate design', 'pigment' ) }
						</Button>
						{ ( ! isLive || dirty ) && (
							<>
								<Button
									disabled={
										busy ||
										! design.id ||
										( isLive ? ! dirty : dirty ) ||
										! design.name.trim() ||
										! onPublish
									}
									onClick={ () => {
										onPublish();
										onClose();
									} }
								>
									{ __(
										'Publish design…',
										'pigment'
									) }
								</Button>
								{ ! isLive && (
									<Button
										isDestructive
										disabled={
											busy ||
											! design.id ||
											! onDelete
										}
										onClick={ () => {
											onDelete();
											onClose();
										} }
									>
										{ __(
											'Delete design',
											'pigment'
										) }
									</Button>
								) }
							</>
						) }
					</div>
					{ sidebars }
					<div className={ styles.menuActions + ' pigment-draft-menu-actions' }>
						<Button
							disabled={
								busy ||
								! onUndo ||
								! design.undo?.length
							}
							onClick={ () => {
								onUndo();
								onClose();
							} }
						>
							{ __( 'Undo', 'pigment' ) }
						</Button>
						<Button
							disabled={
								busy ||
								! onRedo ||
								! design.redo?.length
							}
							onClick={ () => {
								onRedo();
								onClose();
							} }
						>
							{ __( 'Redo', 'pigment' ) }
						</Button>
						<Button
							disabled={
								! onPreview ||
								busy ||
								dirty ||
								! design.id
							}
							onClick={ () => {
								onPreview();
								onClose();
							} }
						>
							{ previewLabel }
						</Button>
						<Button
							disabled={ busy || ! onEditJSON }
							onClick={ () => {
								onEditJSON();
								onClose();
							} }
						>
							{ __( 'Edit design JSON', 'pigment' ) }
						</Button>
						<Button
							disabled={ ! onExport }
							onClick={ () => {
								onExport();
								onClose();
							} }
						>
							{ __( 'Export design JSON', 'pigment' ) }
						</Button>
						<Button
							disabled={ ! onExportLive }
							onClick={ () => {
								onExportLive();
								onClose();
							} }
						>
							{ __( 'Export live styles', 'pigment' ) }
						</Button>
					</div>
				</div>
			) }
		/>
	);
}

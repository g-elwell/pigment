import { Button, Modal } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { documentChanges } from '../document';
import { ChangeList } from './change-list';
import { designDisplayName } from './design-name';
import { DesignState } from './design-status';
import { DialogActions } from './dialog-actions';
import styles from './publication-dialog.module.css';

export function PublicationDialog( {
	design,
	live,
	onClose,
	onPublish,
	busy = false,
	error = '',
} ) {
	const changes =
		typeof live.document === 'string' && design.savedDocument
			? documentChanges(
					JSON.parse( live.document ),
					design.savedDocument
				)
			: null;
	return (
		<Modal
			title={ __( 'Publish design?', 'pigment' ) }
			onRequestClose={ onClose }
			className={ styles.dialog + ' pigment-publication-dialog' }
		>
			<p>
				{ __(
					'This will replace the styles on your live website. Both designs will be retained.',
					'pigment'
				) }
			</p>
			<div
				className={
					styles.transition + ' pigment-publication-transition'
				}
			>
				<div>
					<strong>{ designDisplayName( live ) }</strong>
					<span>{ __( 'Live → Draft', 'pigment' ) }</span>
				</div>
				<div>
					<strong>{ designDisplayName( design ) }</strong>
					<DesignState live>
						{ __( 'Draft → Live', 'pigment' ) }
					</DesignState>
				</div>
			</div>
			{ changes && (
				<>
					<h2 className={ styles.heading }>
						{ __( 'Changes to published styles', 'pigment' ) }
					</h2>
					{ changes.length ? (
						<ChangeList
							changes={ changes }
							beforeLabel={ __( 'Published', 'pigment' ) }
							afterLabel={ __( 'Draft', 'pigment' ) }
						/>
					) : (
						<p>
							{ __(
								'No style differences. The selected design will become live.',
								'pigment'
							) }
						</p>
					) }
				</>
			) }
			{ error && <p role="alert">{ error }</p> }
			<DialogActions className="pigment-publication-actions">
				<Button
					variant="secondary"
					onClick={ onClose }
					disabled={ busy }
				>
					{ __( 'Cancel', 'pigment' ) }
				</Button>
				<Button
					variant="primary"
					onClick={ onPublish }
					disabled={ busy }
				>
					{ __( 'Publish design', 'pigment' ) }
				</Button>
			</DialogActions>
		</Modal>
	);
}

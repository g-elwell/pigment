import { Button, Modal } from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { ChangeDetails, ChangeList } from './change-list';
import { DialogActions } from './dialog-actions';
import styles from './change-review.module.css';

export function ChangeReview( {
	changes,
	live = false,
	busy = false,
	error = '',
	onRestore,
	onNavigate,
	onDiscard,
	onSave,
	onPublish,
	onClose,
} ) {
	const [ confirmDiscard, setConfirmDiscard ] = useState( false );
	return (
		<Modal
			title={ __( 'Unsaved changes', 'pigment' ) }
			onRequestClose={ onClose }
			className={ styles.dialog + ' pigment-change-review' }
		>
			{ live && (
				<p>
					{ __( 'Publishing updates the live website.', 'pigment' ) }
				</p>
			) }
			{ error && <p role="alert">{ error }</p> }
			{ changes.length ? (
				<ChangeList
					changes={ changes }
					onRestore={ onRestore }
					onNavigate={ onNavigate }
					busy={ busy }
				/>
			) : (
				<p>{ __( 'No unsaved changes.', 'pigment' ) }</p>
			) }
			{ confirmDiscard && changes.length > 0 && (
				<ChangeDetails>
					<p>
						{ __(
							'Discard all unsaved changes? The last saved design will be restored.',
							'pigment'
						) }
					</p>
					<Button
						variant="secondary"
						onClick={ () => setConfirmDiscard( false ) }
					>
						{ __( 'Keep changes', 'pigment' ) }
					</Button>
					<Button
						variant="secondary"
						isDestructive
						disabled={ busy }
						onClick={ () => {
							onDiscard();
							setConfirmDiscard( false );
						} }
					>
						{ __( 'Discard changes', 'pigment' ) }
					</Button>
				</ChangeDetails>
			) }
			<DialogActions className="pigment-change-actions">
				{ onDiscard && !! changes.length && ! confirmDiscard && (
					<Button
						variant="tertiary"
						isDestructive
						disabled={ busy }
						onClick={ () => setConfirmDiscard( true ) }
					>
						{ __( 'Discard all', 'pigment' ) }
					</Button>
				) }
				<Button variant="secondary" onClick={ onClose }>
					{ __( 'Done', 'pigment' ) }
				</Button>
				<Button
					variant={ live ? 'secondary' : 'primary' }
					disabled={ busy || ! changes.length || ! onSave }
					onClick={ onSave }
				>
					{ live
						? __( 'Save as draft', 'pigment' )
						: __( 'Save draft', 'pigment' ) }
				</Button>
				{ live && onPublish && (
					<Button
						variant="primary"
						disabled={ busy || ! changes.length }
						onClick={ onPublish }
					>
						{ __( 'Publish changes', 'pigment' ) }
					</Button>
				) }
			</DialogActions>
		</Modal>
	);
}

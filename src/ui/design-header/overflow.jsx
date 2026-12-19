import { Button } from '@wordpress/components';
import { useEffect, useRef, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { ChromeIcon } from '../chrome-icon';
import { ChangeIndicator } from '../change-indicator';
import { DesignChoices, DesignNameField } from './switcher';
import styles from './menu.module.css';

export function DocumentMenu( {
	design,
	live,
	drafts,
	themeStyles,
	onThemeStyle,
	dirty,
	changeCount,
	busy,
	backUrl,
	sidebars,
	onClose,
	onSwitch,
	onNew,
	onRename,
	onDuplicate,
	onReset,
	onDelete,
	onPublish,
	onReview,
	onPreview,
	onUndo,
	onRedo,
	onEditJSON,
	onExport,
	onExportTheme,
	onExportVariation,
	onExportLive,
} ) {
	const [ page, setPage ] = useState( 'root' );
	const menu = useRef( null );
	const previous = useRef( 'root' );
	useEffect( () => {
		if ( page !== 'root' ) {
			menu.current?.querySelector( '[data-menu-back]' )?.focus();
		} else if ( previous.current !== 'root' ) {
			menu.current
				?.querySelector( '[data-menu-page="' + previous.current + '"]' )
				?.focus();
		}
		previous.current = page;
	}, [ page ] );
	const isLive = design.status === 'live';
	const previewLabel = isLive
		? __( 'View site', 'pigment' )
		: __( 'Preview site', 'pigment' );
	const publishAvailable = ! isLive || dirty;
	const canPublish =
		! busy &&
		!! onPublish &&
		!! design.id &&
		!! design.name.trim() &&
		( isLive ? dirty : ! dirty );
	const reviewLabel = sprintf(
		/* translators: %d: number of unsaved changes. */
		__( 'Unsaved changes (%d)', 'pigment' ),
		changeCount
	);
	const run = ( action ) => () => {
		onClose();
		action?.();
	};
	const pages = {
		switch: __( 'Switch design', 'pigment' ),
		manage: __( 'Manage design', 'pigment' ),
		history: __( 'History and advanced', 'pigment' ),
		view: __( 'View options', 'pigment' ),
	};
	const openPage = ( key ) => (
		<Button data-menu-page={ key } onClick={ () => setPage( key ) }>
			{ pages[ key ] }
			<ChromeIcon name="chevronRight" />
		</Button>
	);
	return (
		<div
			ref={ menu }
			className={
				styles.menu + ' pigment-draft-menu-content pigment-design-menu'
			}
			role="group"
			aria-label={ __( 'Document menu', 'pigment' ) }
		>
			{ page !== 'root' && (
				<Button
					data-menu-back
					aria-label={ sprintf(
						/* translators: %s: current document menu section. */
						__( 'Back to document menu: %s', 'pigment' ),
						pages[ page ]
					) }
					onClick={ () => setPage( 'root' ) }
					className={ styles.back }
				>
					<ChromeIcon name="chevronLeft" />
					<span>{ pages[ page ] }</span>
				</Button>
			) }
			{ page === 'root' && (
				<>
					<div
						className={
							styles.lifecycle + ' pigment-document-lifecycle'
						}
						role="group"
						aria-label={ __( 'Design lifecycle', 'pigment' ) }
					>
						{ dirty && onReview && (
							<Button
								className="pigment-review-trigger"
								aria-label={ reviewLabel }
								disabled={ busy }
								onClick={ run( onReview ) }
							>
								<span>
									{ __( 'Review changes', 'pigment' ) }
								</span>
								<span className={ styles.reviewCount }>
									<ChangeIndicator />
									{ changeCount }
								</span>
							</Button>
						) }
						<Button
							className="pigment-site-action"
							disabled={
								! onPreview || busy || dirty || ! design.id
							}
							onClick={ run( onPreview ) }
						>
							{ previewLabel }
							<ChromeIcon name="external" />
						</Button>
						{ publishAvailable && (
							<Button
								className={
									styles.publish + ' pigment-header-publish'
								}
								variant="primary"
								disabled={ ! canPublish }
								onClick={ run( onPublish ) }
								title={
									! isLive && ( ! design.id || dirty )
										? __(
												'Save draft before publishing',
												'pigment'
											)
										: undefined
								}
							>
								{ __( 'Publish design…', 'pigment' ) }
							</Button>
						) }
					</div>
					<div className={ styles.actions }>
						{ openPage( 'switch' ) }
						<Button
							disabled={ busy || ! onNew }
							onClick={ run( onNew ) }
						>
							{ __( 'Create draft', 'pigment' ) }
							<ChromeIcon name="plus" />
						</Button>
						{ openPage( 'manage' ) }
						{ openPage( 'history' ) }
						{ sidebars && (
							<div className={ styles.desktopOnly }>
								{ openPage( 'view' ) }
							</div>
						) }
					</div>
					<div className={ styles.exit }>
						<Button href={ backUrl } disabled={ ! backUrl }>
							{ __( 'Exit to WordPress', 'pigment' ) }
							<ChromeIcon name="external" />
						</Button>
					</div>
				</>
			) }
			{ page === 'switch' && (
				<DesignChoices
					design={ design }
					live={ live }
					drafts={ drafts }
					themeStyles={ themeStyles }
					onThemeStyle={ onThemeStyle }
					busy={ busy }
					onSwitch={ onSwitch }
					onClose={ onClose }
				/>
			) }
			{ page === 'manage' && (
				<>
					<DesignNameField
						design={ design }
						busy={ busy }
						onRename={ onRename }
					/>
					<div className={ styles.actions }>
						<Button
							disabled={ busy || ! onDuplicate }
							onClick={ run( onDuplicate ) }
						>
							{ __( 'Duplicate design', 'pigment' ) }
						</Button>
						{ onReset && (
							<Button
								disabled={ busy }
								onClick={ run( onReset ) }
							>
								{ __( 'Reset to theme defaults', 'pigment' ) }
							</Button>
						) }
						{ ! isLive && (
							<Button
								isDestructive
								disabled={ busy || ! design.id || ! onDelete }
								onClick={ run( onDelete ) }
							>
								{ __( 'Delete design', 'pigment' ) }
							</Button>
						) }
					</div>
				</>
			) }
			{ page === 'history' && (
				<div className={ styles.actions }>
					<Button
						disabled={ busy || ! onUndo || ! design.undo?.length }
						onClick={ run( onUndo ) }
					>
						{ __( 'Undo', 'pigment' ) }
					</Button>
					<Button
						disabled={ busy || ! onRedo || ! design.redo?.length }
						onClick={ run( onRedo ) }
					>
						{ __( 'Redo', 'pigment' ) }
					</Button>
					<Button
						disabled={ busy || ! onEditJSON }
						onClick={ run( onEditJSON ) }
					>
						{ __( 'Edit design JSON', 'pigment' ) }
					</Button>
					{ onExportTheme && (
						<Button
							disabled={ busy }
							onClick={ run( onExportTheme ) }
						>
							{ __( 'Export theme.json', 'pigment' ) }
						</Button>
					) }
					{ onExportVariation && (
						<Button
							disabled={ busy || ! design.name.trim() }
							onClick={ run( onExportVariation ) }
						>
							{ __( 'Export style variation', 'pigment' ) }
						</Button>
					) }
					<Button disabled={ ! onExport } onClick={ run( onExport ) }>
						{ __( 'Export design JSON', 'pigment' ) }
					</Button>
					<Button
						disabled={ ! onExportLive }
						onClick={ run( onExportLive ) }
					>
						{ __( 'Export live styles', 'pigment' ) }
					</Button>
				</div>
			) }
			{ page === 'view' && sidebars }
		</div>
	);
}

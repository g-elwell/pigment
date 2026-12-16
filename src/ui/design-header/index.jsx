import { Button } from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';
import { Brand } from '../brand';
import { DesignState } from '../design-status';
import { ChromeIcon } from '../chrome-icon';
import { ChangeIndicator } from '../change-indicator';
import { DesignSwitcher } from './switcher';
import { DesignOverflow } from './overflow';
import styles from './styles.module.css';

export function DesignHeader( {
	themeName,
	design,
	live,
	drafts = [],
	dirty = false,
	changeCount = 0,
	onReview,
	busy = false,
	backUrl,
	sidebars,
	onSwitch,
	onNew,
	onRename,
	onDuplicate,
	onDelete,
	onPublish,
	onSave,
	onPreview,
	onUndo,
	onRedo,
	onEditJSON,
	onExport,
	onExportLive,
} ) {
	const isLive = design.status === 'live';
	const status = isLive ? __( 'Live', 'pigment' ) : __( 'Draft', 'pigment' );
	const previewLabel = isLive
		? __( 'View site', 'pigment' )
		: __( 'Preview site', 'pigment' );
	const reviewLabel = sprintf(
		/* translators: %d: number of unsaved changes. */
		__( 'Unsaved changes (%d)', 'pigment' ),
		changeCount
	);
	return (
		<header
			className={
				styles.header + ' pigment-header pigment-design-header'
			}
		>
			<Button
				className={ styles.back + ' pigment-header-back' }
				href={ backUrl }
				label={ __( 'Back to WordPress', 'pigment' ) }
				disabled={ ! backUrl }
			>
				<ChromeIcon name="back" />
			</Button>
			<Brand compact />
			<div className={ styles.breadcrumb + ' pigment-design-breadcrumb' }>
				<span
					className={ styles.theme + ' pigment-design-theme' }
					title={ themeName }
				>
					{ themeName }
				</span>
				<span
					className={ styles.separator + ' pigment-design-separator' }
					aria-hidden="true"
				>
					/
				</span>
				<DesignSwitcher
					design={ design }
					live={ live }
					drafts={ drafts }
					busy={ busy }
					onSwitch={ onSwitch }
					onRename={ onRename }
					onNew={ onNew }
				/>
				<DesignState live={ isLive } breadcrumb>
					{ status }
				</DesignState>
			</div>
			<div className={ styles.actions + ' pigment-header-actions' }>
				{ dirty && onReview && (
					<Button
						className="pigment-review-trigger"
						aria-label={ reviewLabel }
						onClick={ onReview }
						disabled={ busy }
					>
						<ChangeIndicator />
						<span
							className={
								styles.reviewLabel + ' pigment-review-label'
							}
						>
							{ reviewLabel }
						</span>
						<span
							className={
								styles.reviewCount + ' pigment-review-count'
							}
							aria-hidden="true"
						>
							{ changeCount }
						</span>
					</Button>
				) }
				<Button
					className={ styles.site + ' pigment-site-action' }
					disabled={ ! onPreview || busy || dirty || ! design.id }
					onClick={ onPreview }
					label={ previewLabel }
				>
					<span>{ previewLabel }</span>
					<ChromeIcon name="external" />
				</Button>
				<Button
					className="pigment-header-save"
					variant={
						isLive || ( design.id && ! dirty )
							? 'secondary'
							: 'primary'
					}
					disabled={
						busy ||
						! design.name.trim() ||
						( !! design.id && ! dirty ) ||
						! onSave
					}
					onClick={ onSave }
				>
					{ isLive
						? __( 'Save as draft', 'pigment' )
						: __( 'Save draft', 'pigment' ) }
				</Button>
				{ ( ( isLive && dirty ) ||
					( ! isLive && design.id && ! dirty ) ) && (
					<Button
						className={ styles.publish + ' pigment-header-publish' }
						variant="primary"
						disabled={ busy || ! onPublish || ! design.name.trim() }
						onClick={ onPublish }
					>
						{ __( 'Publish…', 'pigment' ) }
					</Button>
				) }
				<DesignOverflow
					design={ design }
					dirty={ dirty }
					busy={ busy }
					sidebars={ sidebars }
					isLive={ isLive }
					previewLabel={ previewLabel }
					onDuplicate={ onDuplicate }
					onDelete={ onDelete }
					onPublish={ onPublish }
					onUndo={ onUndo }
					onRedo={ onRedo }
					onPreview={ onPreview }
					onEditJSON={ onEditJSON }
					onExport={ onExport }
					onExportLive={ onExportLive }
				/>
			</div>
		</header>
	);
}

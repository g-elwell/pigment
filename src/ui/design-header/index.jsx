import { Button, Dropdown } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { Brand } from '../brand';
import { DesignState } from '../design-status';
import { ChromeIcon } from '../chrome-icon';
import { ChangeIndicator } from '../change-indicator';
import { designDisplayName } from '../design-name';
import { DocumentMenu } from './overflow';
import styles from './styles.module.css';

export function DesignHeader( {
	themeName,
	design,
	live,
	drafts = [],
	themeStyles = [],
	onThemeStyle,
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
	onReset,
	onDelete,
	onPublish,
	onSave,
	onPreview,
	onUndo,
	onRedo,
	onEditJSON,
	onExport,
	onExportTheme,
	onExportVariation,
	onExportLive,
} ) {
	const isLive = design.status === 'live';
	const name = designDisplayName( design );
	let status = isLive ? __( 'Live', 'pigment' ) : __( 'Draft', 'pigment' );
	if ( design.themeStyleKey && ! dirty ) {
		status = __( 'Theme style', 'pigment' );
	}
	return (
		<header
			className={
				styles.header + ' pigment-header pigment-design-header'
			}
		>
			<Dropdown
				className={ styles.switcher + ' pigment-design-switcher' }
				popoverProps={ { placement: 'bottom-start' } }
				renderToggle={ ( { isOpen, onToggle } ) => (
					<Button
						className={
							styles.switcherToggle +
							' pigment-design-switcher-toggle pigment-design-breadcrumb'
						}
						aria-expanded={ isOpen }
						title={ __( 'Document menu', 'pigment' ) }
						onClick={ onToggle }
					>
						<Brand compact markOnly />
						<span className={ styles.identity }>
							<span
								className={
									styles.theme + ' pigment-design-theme'
								}
								title={ themeName }
							>
								{ themeName }
							</span>
							<span className={ styles.nameRow }>
								<span
									className={
										styles.name + ' pigment-design-name'
									}
									title={ name }
								>
									{ name }
								</span>
								<DesignState live={ isLive }>
									{ status }
								</DesignState>
								{ dirty && <ChangeIndicator /> }
							</span>
						</span>
						<ChromeIcon name="chevronDown" />
					</Button>
				) }
				renderContent={ ( { onClose } ) => (
					<DocumentMenu
						design={ design }
						live={ live }
						drafts={ drafts }
						themeStyles={ themeStyles }
						onThemeStyle={ onThemeStyle }
						dirty={ dirty }
						changeCount={ changeCount }
						busy={ busy }
						backUrl={ backUrl }
						sidebars={ sidebars }
						onClose={ onClose }
						onSwitch={ onSwitch }
						onNew={ onNew }
						onRename={ onRename }
						onDuplicate={ onDuplicate }
						onReset={ onReset }
						onDelete={ onDelete }
						onPublish={ onPublish }
						onReview={ onReview }
						onPreview={ onPreview }
						onUndo={ onUndo }
						onRedo={ onRedo }
						onEditJSON={ onEditJSON }
						onExport={ onExport }
						onExportTheme={ onExportTheme }
						onExportVariation={ onExportVariation }
						onExportLive={ onExportLive }
					/>
				) }
			/>
			<div className={ styles.actions + ' pigment-header-actions' }>
				<Button
					className="pigment-header-save"
					variant="secondary"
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
			</div>
		</header>
	);
}

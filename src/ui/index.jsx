import {
	Button,
	Dropdown,
	Modal,
	TextControl,
	SelectControl,
	ToggleControl,
} from '@wordpress/components';
import {
	createContext,
	Fragment,
	useContext,
	useEffect,
	useRef,
	useState,
} from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { NativeDuotoneField } from './native';
import { MIN_CANVAS_ZOOM } from '../frames';
import { documentChanges } from '../document';
import { ChangeList } from './change-list';
import { choices, dimension } from './field-definitions';
import { ChromeIcon } from './chrome-icon';
import { ChangeIndicator } from './change-indicator';
import { FieldStack } from './field-stack';
import { ValueField } from './value-field';
export { PRESET_FIELDS, fieldDefinition } from './field-definitions';
export { ChromeIcon } from './chrome-icon';
export { ChangeIndicator } from './change-indicator';
export { ChangeReview } from './change-review';
export {
	NavigationRow,
	DesignSystemNavigation,
	NavigationGroup,
	NavigationList,
	FrameSection,
} from './navigation';
export { LayerRow } from './layer-row';
export { PropertyRow, PropertyDetails } from './property-row';
export { InspectorTabs } from './inspector-tabs';
export { ChangeDetails } from './change-list';
export { ColourField } from './colour-field';
export { TokenGroup, tokenGroupLabel } from './token-group';
export { SearchSelect } from './native';
export { ValueField } from './value-field';
export { BoxField, UnitsField } from './box-field';
export { FieldStack } from './field-stack';

export function Brand( { themeName } ) {
	return (
		<div className="pigment-brand">
			<svg
				className="pigment-mark"
				aria-hidden="true"
				focusable="false"
				viewBox="0 0 100 100"
				fill="currentColor"
			>
				<path d="M58.856 2.039C45.98 2.193 33.641 9.35 27.215 20.126C24.214 25.158 22.502 30.98 22.169 37.165C21.873 42.651 22.661 48.424 21.62 53.567C21.008 56.593 19.763 59.401 17.895 61.893C15.716 64.801 12.691 67.279 10.515 70.278C6.901 75.259 5.63 81.676 7.674 87.131C9.85 92.938 15.781 97.655 22.298 98.088C28.524 98.503 35.285 95.008 37.75 89.695C40.018 84.807 38.65 78.382 39.453 72.669C39.915 69.386 41.094 66.339 43.44 64.457C45.645 62.688 48.881 61.948 52.04 61.64C57.687 61.088 63.088 61.913 68.503 61.187C74.729 60.351 80.974 57.466 85.388 53.015C93.981 44.353 95.637 29.763 90.157 19.225C84.544 8.431 71.443 1.889 58.856 2.039Z" />
			</svg>
			<div>
				<strong>Pigment</strong>
				{ themeName && <small>{ themeName }</small> }
			</div>
		</div>
	);
}

export function designDisplayName( design ) {
	const defaults = [
		'custom styles',
		__( 'Custom Styles' ).toLowerCase(),
		'live design',
		__( 'Live design', 'pigment' ).toLowerCase(),
	];
	if ( defaults.includes( design.name?.toLowerCase() ) ) {
		return design.status === 'live'
			? __( 'Published styles', 'pigment' )
			: __( 'Previous published styles', 'pigment' );
	}
	return design.name;
}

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
		<header className="pigment-header pigment-design-header">
			<Button
				className="pigment-header-back"
				href={ backUrl }
				label={ __( 'Back to WordPress', 'pigment' ) }
				disabled={ ! backUrl }
			>
				<ChromeIcon name="back" />
			</Button>
			<Brand />
			<div className="pigment-design-breadcrumb">
				<span className="pigment-design-theme" title={ themeName }>
					{ themeName }
				</span>
				<span className="pigment-design-separator" aria-hidden="true">
					/
				</span>
				<Dropdown
					className="pigment-design-switcher"
					popoverProps={ { placement: 'bottom-start' } }
					renderToggle={ ( { isOpen, onToggle } ) => (
						<Button
							className="pigment-design-switcher-toggle"
							aria-expanded={ isOpen }
							onClick={ onToggle }
						>
							<span
								className="pigment-design-name"
								title={ designDisplayName( design ) }
							>
								{ designDisplayName( design ) }
							</span>
							<ChromeIcon name="chevronDown" />
						</Button>
					) }
					renderContent={ ( { onClose } ) => (
						<div className="pigment-draft-menu-content pigment-design-menu">
							<div className="pigment-design-rename">
								<TextControl
									label={ __( 'Design name', 'pigment' ) }
									hideLabelFromVision
									value={
										designDisplayName( design ) ===
										design.name
											? design.name
											: ''
									}
									placeholder={ designDisplayName( design ) }
									disabled={ busy }
									onChange={ onRename }
								/>
							</div>
							<div className="pigment-design-list">
								{ [ live, ...drafts ]
									.filter( Boolean )
									.map( ( record, index ) => (
										<Fragment key={ record.id }>
											{ ( index === 0 ||
												( index === 1 && live ) ) && (
												<div className="pigment-design-list-heading">
													{ record.status === 'live'
														? __(
																'Published',
																'pigment'
															)
														: __(
																'Drafts',
																'pigment'
															) }
												</div>
											) }
											<Button
												className="pigment-design-choice"
												aria-label={
													designDisplayName(
														record
													) +
													' ' +
													( record.status === 'live'
														? __(
																'Live',
																'pigment'
															)
														: __(
																'Draft',
																'pigment'
															) )
												}
												aria-pressed={
													design.id === record.id
												}
												disabled={ busy }
												onClick={ () => {
													onSwitch(
														String( record.id )
													);
													onClose();
												} }
											>
												<span className="pigment-design-choice-name">
													{ designDisplayName(
														record
													) }
												</span>
												<span
													className={
														'pigment-design-state' +
														( record.status ===
														'live'
															? ' is-live'
															: '' )
													}
												>
													{ record.status === 'live'
														? __(
																'Live',
																'pigment'
															)
														: __(
																'Draft',
																'pigment'
															) }
												</span>
												{ design.id === record.id && (
													<ChromeIcon name="check" />
												) }
											</Button>
										</Fragment>
									) ) }
							</div>
							<div className="pigment-draft-menu-actions pigment-design-new">
								<Button
									disabled={ busy || ! onNew }
									title={ __(
										'Start from live styles',
										'pigment'
									) }
									onClick={ () => {
										onNew();
										onClose();
									} }
								>
									<ChromeIcon name="plus" />
									{ __( 'Create draft', 'pigment' ) }
								</Button>
							</div>
						</div>
					) }
				/>
				<span
					className={
						'pigment-design-state' + ( isLive ? ' is-live' : '' )
					}
				>
					{ status }
				</span>
			</div>
			<div className="pigment-header-actions">
				{ dirty && onReview && (
					<Button
						className="pigment-review-trigger"
						aria-label={ reviewLabel }
						onClick={ onReview }
						disabled={ busy }
					>
						<ChangeIndicator />
						<span className="pigment-review-label">
							{ reviewLabel }
						</span>
						<span
							className="pigment-review-count"
							aria-hidden="true"
						>
							{ changeCount }
						</span>
					</Button>
				) }
				<Button
					className="pigment-site-action"
					disabled={ ! onPreview || busy || dirty || ! design.id }
					onClick={ onPreview }
					label={ previewLabel }
				>
					<span>{ previewLabel }</span>
					<ChromeIcon name="external" />
				</Button>
				<Button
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
						className="pigment-header-publish"
						variant="primary"
						disabled={ busy || ! onPublish || ! design.name.trim() }
						onClick={ onPublish }
					>
						{ __( 'Publish…', 'pigment' ) }
					</Button>
				) }
				<Dropdown
					className="pigment-header-more"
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
						<div className="pigment-draft-menu-content pigment-header-menu">
							<div className="pigment-menu-section">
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
							<div className="pigment-draft-menu-actions">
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
			</div>
		</header>
	);
}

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
		>
			<p>
				{ __(
					'This will replace the styles on your live website. Both designs will be retained.',
					'pigment'
				) }
			</p>
			<div className="pigment-publication-transition">
				<div>
					<strong>{ designDisplayName( live ) }</strong>
					<span>{ __( 'Live → Draft', 'pigment' ) }</span>
				</div>
				<div>
					<strong>{ designDisplayName( design ) }</strong>
					<span className="pigment-design-state is-live">
						{ __( 'Draft → Live', 'pigment' ) }
					</span>
				</div>
			</div>
			{ changes && (
				<>
					<h2>{ __( 'Changes to published styles', 'pigment' ) }</h2>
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
			<div className="pigment-publication-actions">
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
			</div>
		</Modal>
	);
}

export function DraftStatus( { dirty, saved } ) {
	const savedLabel = saved
		? __( 'Saved draft', 'pigment' )
		: __( 'New draft', 'pigment' );
	let statusClass = '';
	if ( dirty ) {
		statusClass = ' is-dirty';
	} else if ( saved ) {
		statusClass = ' is-saved';
	}
	return (
		<span className={ 'pigment-draft-label' + statusClass }>
			{ dirty ? __( 'Unsaved draft', 'pigment' ) : savedLabel }
		</span>
	);
}

const InspectorSheetContext = createContext( null );

export function InspectorHeading( { title, description } ) {
	const sheet = useContext( InspectorSheetContext );
	return (
		<div
			className={
				'pigment-inspector-heading' +
				( sheet ? ' has-sheet-controls' : '' )
			}
		>
			{ sheet ? (
				<MobileSheetControls { ...sheet } title={ title } />
			) : (
				<h2>{ title }</h2>
			) }
			{ description && <small>{ description }</small> }
		</div>
	);
}

export function SidebarToggles( {
	leftCollapsed,
	rightCollapsed,
	onToggleLeft,
	onToggleRight,
} ) {
	return (
		<div
			className="pigment-sidebar-toggles"
			role="group"
			aria-label={ __( 'Sidebars', 'pigment' ) }
		>
			<p className="pigment-design-menu-heading">
				{ __( 'View', 'pigment' ) }
			</p>
			<Button
				label={ __( 'Layers', 'pigment' ) }
				aria-pressed={ ! leftCollapsed }
				onClick={ onToggleLeft }
			>
				<ChromeIcon name="layers" />
				<span>{ __( 'Layers', 'pigment' ) }</span>
				{ ! leftCollapsed && <ChromeIcon name="check" /> }
			</Button>
			<Button
				label={ __( 'Inspector', 'pigment' ) }
				aria-pressed={ ! rightCollapsed }
				onClick={ onToggleRight }
			>
				<ChromeIcon name="inspector" />
				<span>{ __( 'Inspector', 'pigment' ) }</span>
				{ ! rightCollapsed && <ChromeIcon name="check" /> }
			</Button>
		</div>
	);
}

// Tokens and Inspect share the existing inspector sheet and selection.
export function useMobileWorkspaceTabs( {
	panel,
	setPanel,
	selection,
	onSelect,
	designId,
} ) {
	const previous = useRef( null );
	useEffect( () => {
		if ( selection.type !== 'tokens' ) {
			previous.current = { designId, selection };
		}
	}, [ designId, selection ] );
	const active =
		panel === 'inspector' && selection.type === 'tokens' ? 'tokens' : panel;
	const onChange = ( next ) => {
		if ( next === 'tokens' ) {
			if ( selection.type !== 'tokens' ) {
				previous.current = { designId, selection };
				onSelect( { type: 'tokens' } );
			}
			setPanel( 'inspector' );
			return;
		}
		if ( next === 'inspector' && selection.type === 'tokens' ) {
			onSelect(
				previous.current?.designId === designId
					? previous.current.selection
					: { type: 'global-styles' }
			);
		}
		setPanel( next );
	};
	return { active, onChange };
}

export function MobileTabs( { active, onChange } ) {
	const items = [
		[ 'layers', __( 'Layers', 'pigment' ), 'layers' ],
		[ 'canvas', __( 'Canvas', 'pigment' ), 'frame' ],
		[ 'tokens', __( 'Tokens', 'pigment' ), 'tokens' ],
		[ 'inspector', __( 'Inspect', 'pigment' ), 'styles' ],
	];
	return (
		<div
			className="pigment-mobile-tabs"
			role="group"
			aria-label={ __( 'Workspace tools', 'pigment' ) }
		>
			{ items.map( ( [ value, label, icon ] ) => (
				<Button
					key={ value }
					data-mobile-tool={ value }
					aria-pressed={ active === value }
					className={ active === value ? 'is-active' : '' }
					onClick={ () =>
						onChange( active === value ? 'canvas' : value )
					}
				>
					<ChromeIcon name={ icon } />
					{ label }
				</Button>
			) ) }
		</div>
	);
}

const sheetStops = [ 32, 55, 90 ];

function MobileSheetControls( { title, height, onHeight, onDrag, onClose } ) {
	const drag = useRef( null );
	const moved = useRef( false );
	const nextHeight = () =>
		onHeight(
			sheetStops[
				( sheetStops.indexOf( height ) + 1 ) % sheetStops.length
			]
		);
	return (
		<div className="pigment-mobile-sheet-controls">
			<Button
				className="pigment-sheet-grabber"
				label={ __( 'Resize panel', 'pigment' ) }
				onPointerDown={ ( event ) => {
					if ( event.button !== 0 ) {
						return;
					}
					const layout =
						event.currentTarget.closest( '.pigment-layout' );
					drag.current = {
						y: event.clientY,
						height: layout.clientHeight,
					};
					moved.current = false;
					event.currentTarget.setPointerCapture( event.pointerId );
				} }
				onPointerMove={ ( event ) => {
					if ( ! drag.current?.height ) {
						return;
					}
					const delta = drag.current.y - event.clientY;
					if ( Math.abs( delta ) > 5 ) {
						moved.current = true;
					}
					if ( moved.current ) {
						onDrag(
							Math.max(
								25,
								Math.min(
									95,
									height +
										( delta / drag.current.height ) * 100
								)
							)
						);
					}
				} }
				onPointerUp={ ( event ) => {
					if ( moved.current && drag.current?.height ) {
						const target =
							height +
							( ( drag.current.y - event.clientY ) /
								drag.current.height ) *
								100;
						onHeight(
							sheetStops.reduce( ( best, stop ) =>
								Math.abs( stop - target ) <
								Math.abs( best - target )
									? stop
									: best
							)
						);
					}
					drag.current = null;
					onDrag( null );
				} }
				onPointerCancel={ () => {
					drag.current = null;
					moved.current = false;
					onDrag( null );
				} }
				onClick={ () => {
					if ( ! moved.current ) {
						nextHeight();
					}
					moved.current = false;
				} }
			>
				<span aria-hidden="true" />
			</Button>
			{ title ? (
				<h2 className="pigment-sheet-label">{ title }</h2>
			) : (
				<span className="pigment-sheet-label">
					{ __( 'Layers', 'pigment' ) }
				</span>
			) }
			<Button
				className="pigment-sheet-close"
				label={ __( 'Close panel', 'pigment' ) }
				onClick={ onClose }
			>
				<ChromeIcon name="close" />
			</Button>
		</div>
	);
}

export function WorkspaceLayout( {
	left,
	canvas,
	inspector,
	handles,
	leftCollapsed = false,
	rightCollapsed = false,
	mobilePanel = 'canvas',
	onMobilePanelChange,
	panelWidths = { left: 240, right: 320 },
} ) {
	const [ height, setHeight ] = useState( 55 );
	const [ dragHeight, setDragHeight ] = useState( null );
	const layout = useRef();
	const close = () => {
		onMobilePanelChange?.( 'canvas' );
		layout.current
			?.closest( '.pigment-app' )
			?.querySelector( '[data-mobile-tool="canvas"]' )
			?.focus();
	};
	const sheet = onMobilePanelChange
		? {
				height,
				onHeight: setHeight,
				onDrag: setDragHeight,
				onClose: close,
			}
		: null;
	return (
		<div
			ref={ layout }
			className={
				'pigment-layout' +
				( leftCollapsed ? ' is-left-collapsed' : '' ) +
				( rightCollapsed ? ' is-right-collapsed' : '' )
			}
			data-panel={ mobilePanel }
			data-sheet-dragging={ dragHeight !== null ? 'true' : undefined }
			style={ {
				'--left-preferred': panelWidths.left + 'px',
				'--right-preferred': panelWidths.right + 'px',
				'--pigment-sheet-height': ( dragHeight ?? height ) + '%',
			} }
		>
			<aside className="pigment-left">
				{ sheet && <MobileSheetControls { ...sheet } /> }
				{ left }
			</aside>
			{ canvas }
			<aside className="pigment-inspector">
				<InspectorSheetContext.Provider value={ sheet }>
					{ inspector }
				</InspectorSheetContext.Provider>
			</aside>
			{ handles }
		</div>
	);
}

/* Shared frame chrome. Canvas retains ownership of drag and selection state. */
export function FrameHeader( { frame, onConfigure, ...events } ) {
	return (
		<header className="pigment-frame-bar" { ...events }>
			<span className="pigment-frame-name" title={ frame.name }>
				{ frame.name }
			</span>
			{ frame.previewState?.state && (
				<span className="pigment-frame-size">
					{ frame.previewState.state }
				</span>
			) }
			<span className="pigment-frame-size">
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
		<div className="pigment-floating-tools">
			<div className="pigment-segment">
				<Button
					aria-pressed={ focus }
					className={ focus ? 'is-active' : '' }
					onClick={ () => onModeChange( 'focus' ) }
				>
					{ __( 'Focus', 'pigment' ) }
				</Button>
				<Button
					aria-pressed={ ! focus && ! isolate }
					className={ ! focus && ! isolate ? 'is-active' : '' }
					onClick={ () => onModeChange( 'canvas' ) }
				>
					{ __( 'Canvas', 'pigment' ) }
				</Button>
				{ canIsolate && (
					<Button
						aria-pressed={ isolate }
						className={ isolate ? 'is-active' : '' }
						onClick={ () => onModeChange( 'isolate' ) }
					>
						{ __( 'Isolate', 'pigment' ) }
					</Button>
				) }
			</div>
			{ focus && frameCount > 0 && (
				<div
					className="pigment-segment pigment-zoom"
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
				<div className="pigment-segment pigment-zoom">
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

export function DuotoneField( props ) {
	return (
		<NativeDuotoneField
			key={ JSON.stringify( props.value ) }
			{ ...props }
		/>
	);
}

export function ImageValueField( { label, value, onChange, selectImage } ) {
	const initial = typeof value === 'string' ? value : value?.url || '';
	const [ draft, setDraft ] = useState( initial );
	const valid = /^https?:\/\//i.test( draft ) || /^\/(?!\/)/.test( draft );
	const browse = () => {
		if ( selectImage ) {
			selectImage( setDraft );
			return;
		}
		const frame = window.wp.media( {
			title: __( 'Select background image', 'pigment' ),
			button: { text: __( 'Use image', 'pigment' ) },
			library: { type: 'image' },
			multiple: false,
		} );
		frame.once( 'select', () => {
			const image = frame.state().get( 'selection' ).first()?.toJSON();
			if ( image?.url ) {
				setDraft( image.url );
			}
		} );
		frame.open();
	};
	return (
		<FieldStack>
			{ ( selectImage || window.wp?.media ) && (
				<Button variant="secondary" onClick={ browse }>
					{ __( 'Choose from media library', 'pigment' ) }
				</Button>
			) }
			<TextControl
				label={ label }
				value={ draft }
				onChange={ setDraft }
				help={ __( 'Image URL or site-relative path.', 'pigment' ) }
			/>
			<Button
				variant="secondary"
				disabled={ ! valid }
				onClick={ () =>
					onChange( {
						...( typeof value === 'object' ? value : {} ),
						url: draft,
					} )
				}
			>
				{ __( 'Apply image', 'pigment' ) }
			</Button>
		</FieldStack>
	);
}

export function StructuredSettingsField( {
	label,
	kind,
	value,
	own,
	onChange,
} ) {
	const isFluid = kind === 'fluid';
	const current = value && typeof value === 'object' ? value : {};
	const update = ( key, next ) =>
		onChange( {
			...( own && typeof own === 'object' ? own : {} ),
			[ key ]: next,
		} );
	if ( kind === 'setting-choice' ) {
		const options = [
			{ label: __( 'Disabled', 'pigment' ), value: 'false' },
			{ label: __( 'Enabled', 'pigment' ), value: 'true' },
			{
				label: __( 'Subsequent paragraphs', 'pigment' ),
				value: 'subsequent',
			},
		];
		return (
			<SelectControl
				label={ label }
				value={ String( value ?? '' ) }
				options={ [
					{
						label: __( 'Choose…', 'pigment' ),
						value: '',
						disabled: true,
					},
					...options,
				] }
				onChange={ ( next ) => {
					if ( next ) {
						onChange(
							next === 'subsequent' ? next : next === 'true'
						);
					}
				} }
			/>
		);
	}
	return (
		<FieldStack>
			{ isFluid && (
				<ToggleControl
					label={ __( 'Enable fluid typography', 'pigment' ) }
					checked={
						value === true ||
						!! ( value && typeof value === 'object' )
					}
					onChange={ onChange }
				/>
			) }
			{ ( ! isFluid || value ) && (
				<>
					{ isFluid ? (
						[
							'minFontSize',
							'minViewportWidth',
							'maxViewportWidth',
						].map( ( key ) => (
							<ValueField
								key={ key }
								label={
									{
										minFontSize: __(
											'Minimum font size',
											'pigment'
										),
										minViewportWidth: __(
											'Minimum viewport',
											'pigment'
										),
										maxViewportWidth: __(
											'Maximum viewport',
											'pigment'
										),
									}[ key ]
								}
								definition={ dimension( 'width' ) }
								value={ current[ key ] }
								onChange={ ( next ) => update( key, next ) }
							/>
						) )
					) : (
						<>
							<SelectControl
								label={ __( 'Scale operator', 'pigment' ) }
								value={ current.operator || '' }
								options={ [
									{
										label: __( 'Choose…', 'pigment' ),
										value: '',
										disabled: true,
									},
									{
										label: __( 'Multiply', 'pigment' ),
										value: '*',
									},
									{
										label: __( 'Add', 'pigment' ),
										value: '+',
									},
								] }
								onChange={ ( next ) => {
									if ( next ) {
										update( 'operator', next );
									}
								} }
							/>
							{ [ 'increment', 'steps', 'mediumStep' ].map(
								( key ) => (
									<TextControl
										key={ key }
										type="number"
										label={
											{
												increment: __(
													'Increment',
													'pigment'
												),
												steps: __( 'Steps', 'pigment' ),
												mediumStep: __(
													'Middle size',
													'pigment'
												),
											}[ key ]
										}
										value={ current[ key ] ?? '' }
										min={ 0 }
										step={ key === 'steps' ? 1 : 'any' }
										onChange={ ( next ) => {
											if (
												next !== '' &&
												Number.isFinite(
													Number( next )
												) &&
												Number( next ) >= 0
											) {
												update( key, Number( next ) );
											}
										} }
									/>
								)
							) }
							<SelectControl
								label={ __( 'Unit', 'pigment' ) }
								value={ current.unit || '' }
								options={ [
									{
										label: __( 'Choose…', 'pigment' ),
										value: '',
										disabled: true,
									},
									...choices( [
										'px',
										'rem',
										'em',
										'%',
										'vw',
										'vh',
									] ),
								] }
								onChange={ ( next ) => {
									if ( next ) {
										update( 'unit', next );
									}
								} }
							/>
						</>
					) }
				</>
			) }
		</FieldStack>
	);
}

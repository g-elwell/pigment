import {
	Button,
	TextControl,
	SelectControl,
	ToggleControl,
} from '@wordpress/components';
import {
	createContext,
	useContext,
	useEffect,
	useRef,
	useState,
} from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { NativeDuotoneField } from './native';
import { MIN_CANVAS_ZOOM } from '../frames';
import { choices, dimension } from './field-definitions';
import { ChromeIcon } from './chrome-icon';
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

export { Brand } from './brand';
export { designDisplayName } from './design-name';
export { DesignHeader } from './design-header';
export { PublicationDialog } from './publication-dialog';
export { DraftStatus } from './design-status';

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

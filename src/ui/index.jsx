import {
	Button,
	TextControl,
	SelectControl,
	RangeControl,
	ToggleControl,
	GradientPicker,
	CustomSelectControl,
} from '@wordpress/components';
import {
	createContext,
	useContext,
	useEffect,
	useRef,
	useState,
} from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import {
	NativeNumber,
	PositionField,
	FontPresetField,
	NativeBoxField,
	supportsNativeBox,
	NativeDuotoneField,
} from './native';
import { MIN_CANVAS_ZOOM } from '../frames';
import { defaultTokenGroup } from '../document';
import { PRESET_FIELDS, choices, dimension } from './field-definitions';
import { ChromeIcon } from './chrome-icon';
import { ColourField, isLiteralColour } from './colour-field';
import { tokenGroupLabel } from './token-group';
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

/* Keep the native WordPress value as the contract. Never infer a reference
 * from a matching hex value: different presets may have the same colour. */
/* Native theme.json preset metadata. The server still owns property support
 * and resolution. These entries only choose suitable controls and references. */
function referencedSlug( value, type ) {
	if ( typeof value !== 'string' || ! type ) {
		return undefined;
	}
	const prefix = 'var:preset|' + type + '|';
	if ( value.startsWith( prefix ) ) {
		return value.slice( prefix.length );
	}
	const cssPrefix = 'var(--wp--preset--' + type + '--';
	if ( value.startsWith( cssPrefix ) && value.endsWith( ')' ) ) {
		return value.slice( cssPrefix.length, -1 );
	}
	return undefined;
}

function literalValue( value, definition, tokens ) {
	const slug = referencedSlug( value, definition.preset );
	const metadata = PRESET_FIELDS[ definition.preset ];
	if ( slug && metadata ) {
		return tokens.find( ( item ) => item.slug === slug )?.[ metadata.key ];
	}
	return value;
}

function ValueSample( { definition, value } ) {
	if (
		typeof value !== 'string' ||
		! window.CSS.supports( definition.css || 'width', value ) ||
		/url\s*\(/i.test( value )
	) {
		return null;
	}
	let style = {};
	let content = 'Aa';
	const property = definition.css;
	if ( property === 'border-radius' ) {
		style = { borderRadius: value };
		content = '';
	} else if ( property === 'background-image' ) {
		style = { backgroundImage: value };
		content = '';
	} else if ( property === 'box-shadow' ) {
		style = { boxShadow: value };
		content = '';
	} else if ( property === 'text-shadow' ) {
		style = { textShadow: value };
	} else if ( property === 'font-family' ) {
		style = { fontFamily: value };
	} else if ( property === 'font-size' ) {
		style = { fontSize: value };
	} else if ( property === 'aspect-ratio' ) {
		style = { aspectRatio: value, width: 'auto', maxWidth: '100%' };
		content = '';
	} else {
		return null;
	}
	return (
		<span
			aria-hidden="true"
			className="pigment-value-sample"
			style={ style }
		>
			{ content }
		</span>
	);
}

function ShadowBuilder( { text, onChange, initial: shadow } ) {
	const update = ( key, value ) => {
		const next = { ...shadow, [ key ]: value };
		const lengths = [ next.x, next.y, next.blur ];
		if ( ! text ) {
			lengths.push( next.spread );
		}
		onChange(
			lengths.map( ( length ) => length + 'px' ).join( ' ' ) +
				' ' +
				next.colour +
				( next.inset ? ' inset' : '' )
		);
	};
	return (
		<div className="pigment-value-custom">
			{ [ 'x', 'y', 'blur', ...( text ? [] : [ 'spread' ] ) ].map(
				( key ) => (
					<RangeControl
						key={ key }
						label={
							{
								x: __( 'Horizontal offset', 'pigment' ),
								y: __( 'Vertical offset', 'pigment' ),
								blur: __( 'Blur', 'pigment' ),
								spread: __( 'Spread', 'pigment' ),
							}[ key ]
						}
						min={
							key === 'blur' ? 0 : Math.min( -40, shadow[ key ] )
						}
						max={ Math.max( 80, shadow[ key ] ) }
						value={ shadow[ key ] }
						onChange={ ( next ) => update( key, next ) }
					/>
				)
			) }
			<ColourField
				label={ __( 'Shadow colour', 'pigment' ) }
				value={ shadow.colour }
				allowTokens={ false }
				inline
				onChange={ ( next ) => update( 'colour', next ) }
			/>
		</div>
	);
}

function splitShadowLayers( value ) {
	if ( ! value || value === 'none' ) {
		return [];
	}
	const layers = [];
	let depth = 0;
	let start = 0;
	for ( let index = 0; index < value.length; index++ ) {
		const char = value[ index ];
		if ( char === '(' ) {
			depth++;
		} else if ( char === ')' ) {
			depth--;
		} else if ( char === ',' && depth === 0 ) {
			layers.push( value.slice( start, index ).trim() );
			start = index + 1;
		}
	}
	layers.push( value.slice( start ).trim() );
	return layers;
}

/* Recognise the simple px subset only; do not guess at CSS expressions. */
function simpleShadowValue( value, text ) {
	const parts = value
		.trim()
		.match(
			/^(inset\s+)?(-?\d*\.?\d+px|0)\s+(-?\d*\.?\d+px|0)(?:\s+(-?\d*\.?\d+px|0))?(?:\s+(-?\d*\.?\d+px|0))?\s+(.+?)(\s+inset)?$/
		);
	if ( ! parts ) {
		return null;
	}
	const [ , leadingInset, x, y, blur, spread, colour, trailingInset ] = parts;
	const inset = !! ( leadingInset || trailingInset );
	if (
		( text && ( inset || spread !== undefined ) ) ||
		! isLiteralColour( colour ) ||
		parseFloat( blur || '0' ) < 0
	) {
		return null;
	}
	return {
		x: parseFloat( x ),
		y: parseFloat( y ),
		blur: parseFloat( blur || '0' ),
		spread: parseFloat( spread || '0' ),
		colour,
		inset,
	};
}

function ShadowLayers( { value, text, onChange } ) {
	const [ layers, setLayers ] = useState( () => splitShadowLayers( value ) );
	const [ editing, setEditing ] = useState( -1 );
	const update = ( next ) => {
		setLayers( next );
		onChange( next.join( ', ' ) || 'none' );
	};
	return (
		<div className="pigment-shadow-layers">
			{ layers.map( ( layer, index ) => (
				<div key={ index } className="pigment-shadow-layer">
					<TextControl
						label={
							__( 'Shadow layer', 'pigment' ) +
							' ' +
							( index + 1 )
						}
						value={ layer }
						onChange={ ( next ) =>
							update(
								layers.map( ( previous, position ) =>
									position === index ? next : previous
								)
							)
						}
					/>
					<div className="pigment-shadow-layer-actions">
						<Button
							variant="tertiary"
							aria-expanded={ editing === index }
							disabled={ ! simpleShadowValue( layer, text ) }
							onClick={ () =>
								setEditing( editing === index ? -1 : index )
							}
						>
							{ __( 'Visual editor', 'pigment' ) }
						</Button>
						<Button
							variant="tertiary"
							disabled={ index === 0 }
							label={ __( 'Move shadow up', 'pigment' ) }
							onClick={ () => {
								const next = [ ...layers ];
								[ next[ index - 1 ], next[ index ] ] = [
									next[ index ],
									next[ index - 1 ],
								];
								setEditing( -1 );
								update( next );
							} }
						>
							↑
						</Button>
						<Button
							variant="tertiary"
							isDestructive
							onClick={ () => {
								setEditing( -1 );
								update(
									layers.filter(
										( _, position ) => position !== index
									)
								);
							} }
						>
							{ __( 'Remove', 'pigment' ) }
						</Button>
					</div>
					{ editing === index && simpleShadowValue( layer, text ) && (
						<ShadowBuilder
							text={ text }
							initial={ simpleShadowValue( layer, text ) }
							onChange={ ( next ) =>
								update(
									layers.map( ( previous, position ) =>
										position === index ? next : previous
									)
								)
							}
						/>
					) }
				</div>
			) ) }
			<Button
				variant="secondary"
				onClick={ () =>
					update( [
						...layers,
						text ? '0 2px 4px #0003' : '0 4px 12px #0003',
					] )
				}
			>
				{ __( 'Add shadow layer', 'pigment' ) }
			</Button>
		</div>
	);
}

function CustomValue( {
	label,
	value,
	definition,
	onChange,
	units,
	allowTokens,
} ) {
	const [ draft, setDraft ] = useState( String( value ?? '' ) );
	const [ simpleShadow, setSimpleShadow ] = useState( false );
	const match = /^(-?\d*\.?\d+)([a-z%]*)$/i.exec( draft );
	const isDimension = [ 'dimension', 'radius', 'box' ].includes(
		definition.kind
	);
	const numeric = isDimension || definition.kind === 'number';
	const [ advanced, setAdvanced ] = useState( !! draft && ! match );
	const useNumeric = numeric && ! advanced;
	const allowedUnits = [
		...new Set( [
			...( definition.unitless || match?.[ 2 ] === '' ? [ '' ] : [] ),
			...( Array.isArray( units ) ? units : [ 'px', 'rem', 'em', '%' ] ),
			...( match?.[ 2 ] ? [ match[ 2 ] ] : [] ),
		] ),
	];
	const valid =
		!! draft.trim() &&
		window.CSS.supports( definition.css || 'width', draft.trim() ) &&
		( definition.css !== 'background-image' ||
			! /url\s*\(/i.test( draft ) ) &&
		( allowTokens || ! /\bvar\s*\(/i.test( draft ) );
	const canSlide =
		isDimension &&
		! advanced &&
		( ! draft || ( match && match[ 2 ] === 'px' ) );
	return (
		<div className="pigment-value-custom">
			<ValueSample definition={ definition } value={ draft } />
			{ canSlide && definition.css === 'border-radius' && (
				<RangeControl
					label={ __( 'Corner radius (px)', 'pigment' ) }
					withInputField={ false }
					value={ match ? Number( match[ 1 ] ) : 0 }
					min={ 0 }
					max={ Math.max( 64, Number( match?.[ 1 ] || 0 ) ) }
					onChange={ ( next ) => {
						setDraft( next + 'px' );
					} }
				/>
			) }
			{ definition.css === 'background-image' && (
				<GradientPicker
					value={
						/^(linear|radial)-gradient\(/i.test( draft )
							? draft
							: null
					}
					gradients={ [] }
					clearable={ false }
					onChange={ ( next ) => setDraft( next || '' ) }
				/>
			) }
			{ [ 'box-shadow', 'text-shadow' ].includes( definition.css ) && (
				<>
					<Button
						variant="tertiary"
						aria-expanded={ simpleShadow }
						onClick={ () => setSimpleShadow( ! simpleShadow ) }
					>
						{ __( 'Edit shadow layers…', 'pigment' ) }
					</Button>
					{ simpleShadow && (
						<ShadowLayers
							value={ draft }
							text={ definition.css === 'text-shadow' }
							onChange={ setDraft }
						/>
					) }
				</>
			) }
			{ ! simpleShadow && (
				<div className="pigment-value-input">
					{ useNumeric ? (
						<NativeNumber
							label={ label }
							value={ draft }
							units={ allowedUnits }
							dimension={ isDimension }
							onChange={ setDraft }
						/>
					) : (
						<TextControl
							label={ label }
							value={ draft }
							onChange={ setDraft }
						/>
					) }
				</div>
			) }
			{ numeric && (
				<Button
					variant="tertiary"
					onClick={ () => {
						if ( ! match && advanced ) {
							// Clear only the uncommitted draft; never write on mode switch.
							setDraft( '' );
						}
						setAdvanced( ! advanced );
					} }
				>
					{ advanced
						? __( 'Use number and unit', 'pigment' )
						: __( 'Enter CSS expression…', 'pigment' ) }
				</Button>
			) }
			<Button
				variant="primary"
				disabled={ ! valid }
				onClick={ () => onChange( draft.trim() ) }
			>
				{ __( 'Apply value', 'pigment' ) }
			</Button>
			{ !! draft && ! valid && (
				<small>{ __( 'Enter a valid CSS value.', 'pigment' ) }</small>
			) }
		</div>
	);
}

function VisualChoices( { definition, value, onChange, label } ) {
	if ( definition.css === 'background-position' ) {
		return (
			<PositionField
				label={ label }
				value={ value }
				onChange={ onChange }
			/>
		);
	}
	if ( definition.css !== 'text-align' ) {
		return null;
	}
	const labels = {
		left: __( 'Left', 'pigment' ),
		center: __( 'Centre', 'pigment' ),
		right: __( 'Right', 'pigment' ),
		justify: __( 'Justify', 'pigment' ),
	};
	return (
		<div
			className="pigment-visual-choices is-alignment"
			role="group"
			aria-label={ label }
		>
			{ Object.entries( labels ).map( ( [ option, name ] ) => (
				<Button
					key={ option }
					label={ name }
					aria-pressed={ value === option }
					onClick={ () => onChange( option ) }
				>
					<span
						className="pigment-alignment-mark"
						aria-hidden="true"
						style={ {
							alignItems: {
								left: 'flex-start',
								center: 'center',
								right: 'flex-end',
								justify: 'stretch',
							}[ option ],
						} }
					>
						<span />
						<span />
						<span />
					</span>
				</Button>
			) ) }
		</div>
	);
}

/* One preset-first field for CSS scalar properties. The custom editor is
 * explicit; opening it, browsing a token or changing units never writes. */
export function ValueField( {
	label,
	value,
	definition,
	tokens = [],
	units = [ 'px', 'rem', 'em', '%', 'vh', 'vw' ],
	onChange,
	allowTokens = true,
} ) {
	const metadata = PRESET_FIELDS[ definition.preset ];
	const slug = referencedSlug( value, definition.preset );
	const [ custom, setCustom ] = useState( false );
	const [ showDefaults, setShowDefaults ] = useState( false );
	const inherited = tokens.filter( ( token ) =>
		defaultTokenGroup( token.pigmentGroup )
	);
	const visibleTokens = tokens.filter(
		( token ) =>
			showDefaults ||
			! defaultTokenGroup( token.pigmentGroup ) ||
			token.slug === slug
	);
	const presetOptions =
		allowTokens && metadata
			? visibleTokens.map( ( item ) => ( {
					label:
						( item.name || item.slug ) +
						' · ' +
						String( item[ metadata.key ] ) +
						( defaultTokenGroup( item.pigmentGroup )
							? ' · ' + tokenGroupLabel( item.pigmentGroup )
							: '' ),
					value: 'var:preset|' + definition.preset + '|' + item.slug,
				} ) )
			: [];
	const options = [
		...presetOptions,
		...choices( definition.options || [] ),
	];
	const hasChoices = options.length > 0;
	const fontPresets =
		allowTokens &&
		definition.preset === 'font-size' &&
		visibleTokens.length > 0;
	const familyPresets =
		allowTokens &&
		definition.preset === 'font-family' &&
		visibleTokens.length > 0;
	const showCustom = ! hasChoices || custom;
	let selected = String( value ?? '' );
	if ( slug && presetOptions.length ) {
		selected = 'var:preset|' + definition.preset + '|' + slug;
	}
	const hasSelected = options.some( ( item ) => item.value === selected );
	if ( hasChoices && selected && ! hasSelected ) {
		options.push( { value: selected, label: selected } );
	}
	const closedChoice =
		definition.kind === 'choice' &&
		! [
			'background-size',
			'background-position',
			'font-weight',
			'text-decoration',
		].includes( definition.css );
	return (
		<div className="pigment-value-field">
			<ValueSample
				definition={ definition }
				value={ literalValue( value, definition, tokens ) }
			/>
			<VisualChoices
				definition={ definition }
				value={ value }
				label={ label }
				onChange={ ( next ) => {
					onChange( next );
					setCustom( false );
				} }
			/>
			{ allowTokens && inherited.length > 0 && (
				<Button
					variant="tertiary"
					aria-expanded={ showDefaults }
					onClick={ () => setShowDefaults( ! showDefaults ) }
				>
					{ showDefaults
						? __( 'Hide inherited presets', 'pigment' )
						: __( 'Show inherited presets', 'pigment' ) }
				</Button>
			) }
			{ fontPresets && (
				<FontPresetField
					slug={ slug }
					tokens={ visibleTokens }
					onChange={ ( next ) => {
						onChange( next );
						setCustom( false );
					} }
				/>
			) }
			{ familyPresets && (
				<CustomSelectControl
					label={ label }
					options={ options.map( ( option ) => ( {
						key: option.value,
						name: option.label,
						style: {
							fontFamily: literalValue(
								option.value,
								definition,
								tokens
							),
						},
					} ) ) }
					value={ {
						key: selected,
						name:
							options.find(
								( option ) => option.value === selected
							)?.label || __( 'Choose…', 'pigment' ),
					} }
					onChange={ ( { selectedItem } ) => {
						if ( selectedItem?.key ) {
							onChange( selectedItem.key );
							setCustom( false );
						}
					} }
					__next40pxDefaultSize
				/>
			) }
			{ hasChoices && ! fontPresets && ! familyPresets && (
				<SelectControl
					label={ label }
					hideLabelFromVision
					value={ selected }
					options={ [
						{
							value: '',
							label: __( 'Choose…', 'pigment' ),
							disabled: true,
						},
						...options,
					] }
					onChange={ ( next ) => {
						if ( next && next !== selected ) {
							onChange( next );
							setCustom( false );
						}
					} }
				/>
			) }
			{ ! closedChoice && (
				<>
					{ hasChoices && (
						<Button
							variant="tertiary"
							aria-expanded={ custom }
							onClick={ () => setCustom( ! custom ) }
						>
							{ custom
								? __( 'Hide custom value', 'pigment' )
								: __( 'Custom value…', 'pigment' ) }
						</Button>
					) }
					{ showCustom && (
						<CustomValue
							key={ selected }
							label={ label }
							value={ literalValue( value, definition, tokens ) }
							definition={ definition }
							units={ units }
							allowTokens={ allowTokens }
							onChange={ ( next ) => {
								onChange( next );
								setCustom( false );
							} }
						/>
					) }
				</>
			) }
		</div>
	);
}

const sideKeys = [ 'top', 'right', 'bottom', 'left' ];
const cornerKeys = [ 'topLeft', 'topRight', 'bottomRight', 'bottomLeft' ];
const sideLabel = ( key ) =>
	( {
		top: __( 'Top', 'pigment' ),
		right: __( 'Right', 'pigment' ),
		bottom: __( 'Bottom', 'pigment' ),
		left: __( 'Left', 'pigment' ),
		topLeft: __( 'Top left', 'pigment' ),
		topRight: __( 'Top right', 'pigment' ),
		bottomRight: __( 'Bottom right', 'pigment' ),
		bottomLeft: __( 'Bottom left', 'pigment' ),
		horizontal: __( 'Horizontal', 'pigment' ),
		vertical: __( 'Vertical', 'pigment' ),
	} )[ key ];

export function BoxField( props ) {
	const [ advanced, setAdvanced ] = useState( false );
	const native = supportsNativeBox(
		props.value,
		props.definition,
		props.tokens,
		props.units
	);
	if ( ! native ) {
		return <AdvancedBoxField { ...props } />;
	}
	return (
		<div className="pigment-value-field">
			{ advanced ? (
				<AdvancedBoxField { ...props } />
			) : (
				<>
					{ props.definition.kind === 'radius' &&
						typeof props.value === 'string' && (
							<ValueSample
								definition={ props.definition }
								value={ props.value }
							/>
						) }
					<NativeBoxField
						key={ JSON.stringify( props.value ) }
						{ ...props }
					/>
				</>
			) }
			<Button
				variant="tertiary"
				onClick={ () => setAdvanced( ! advanced ) }
			>
				{ advanced
					? __( 'Use visual control', 'pigment' )
					: __( 'Advanced box values', 'pigment' ) }
			</Button>
		</div>
	);
}

function AdvancedBoxField( {
	label,
	value,
	own,
	definition,
	tokens,
	units,
	onChange,
} ) {
	const object =
		!! value && typeof value === 'object' && ! Array.isArray( value );
	const [ split, setSplit ] = useState( object );
	const radius = definition.kind === 'radius';
	let keys = sideKeys;
	if ( radius ) {
		keys = cornerKeys;
	} else if ( definition.axes ) {
		keys = [ 'top', 'left' ];
	}
	let uniform = value;
	if ( object ) {
		const values = keys.map( ( key ) => value[ key ] );
		uniform = values.every( ( item ) => item === values[ 0 ] )
			? values[ 0 ]
			: undefined;
	}
	const update = ( key, next ) => {
		let current = {};
		if ( own && typeof own === 'object' && ! Array.isArray( own ) ) {
			current = { ...own };
		} else if ( typeof own === 'string' ) {
			current = Object.fromEntries(
				keys.map( ( side ) => [ side, own ] )
			);
		} else if ( typeof value === 'string' ) {
			// Explicitly splitting a scalar requires retaining its other sides.
			current = Object.fromEntries(
				keys.map( ( side ) => [ side, value ] )
			);
		}
		onChange( { ...current, [ key ]: next } );
	};
	const nameFor = ( key ) => {
		if ( definition.axes ) {
			return key === 'top'
				? __( 'Row gap', 'pigment' )
				: __( 'Column gap', 'pigment' );
		}
		return sideLabel( key );
	};
	const field = ( key ) => (
		<ValueField
			key={ key }
			label={ nameFor( key ) }
			value={ object ? value[ key ] : uniform }
			definition={ definition }
			tokens={ tokens }
			units={ units }
			onChange={ ( next ) => update( key, next ) }
		/>
	);
	return (
		<div className="pigment-box-field">
			<div
				className="pigment-box-modes"
				role="group"
				aria-label={ label }
			>
				<Button
					aria-pressed={ ! split }
					onClick={ () => setSplit( false ) }
				>
					{ __( 'Together', 'pigment' ) }
				</Button>
				<Button
					aria-pressed={ split }
					onClick={ () => setSplit( true ) }
				>
					{ radius
						? __( 'Corners', 'pigment' )
						: __( 'Individual', 'pigment' ) }
				</Button>
			</div>
			{ split ? (
				<div className="pigment-box-grid">
					{ keys.map( ( key ) => (
						<div key={ key }>
							<small>{ nameFor( key ) }</small>
							{ field( key ) }
						</div>
					) ) }
				</div>
			) : (
				<ValueField
					label={ label }
					value={ uniform }
					definition={ definition }
					tokens={ tokens }
					units={ units }
					onChange={ ( next ) => {
						if ( definition.css === 'padding' || object ) {
							const previous =
								own && typeof own === 'object' ? own : {};
							onChange( {
								...previous,
								...Object.fromEntries(
									keys.map( ( key ) => [ key, next ] )
								),
							} );
						} else {
							onChange( next );
						}
					} }
				/>
			) }
		</div>
	);
}

export function UnitsField( { value, onChange } ) {
	const selected = Array.isArray( value ) ? value : [];
	const units = [
		...new Set( [
			'px',
			'rem',
			'em',
			'%',
			'vw',
			'vh',
			'ch',
			'vmin',
			'vmax',
			...selected,
		] ),
	];
	return (
		<div className="pigment-unit-options">
			{ units.map( ( unit ) => (
				<Button
					key={ unit }
					aria-pressed={ selected.includes( unit ) }
					onClick={ () =>
						onChange(
							selected.includes( unit )
								? selected.filter( ( item ) => item !== unit )
								: [ ...selected, unit ]
						)
					}
				>
					{ unit }
				</Button>
			) ) }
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
		<div className="pigment-value-field">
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
		</div>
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
		<div className="pigment-value-field">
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
		</div>
	);
}

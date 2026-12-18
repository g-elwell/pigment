import { AppShell, AppLoading } from './ui/app-shell';
import { InspectorScope } from './ui/panel-content';
import { EditorDialog } from './ui/editor-dialog';
import { createRoot, useEffect, useRef, useState } from '@wordpress/element';
import {
	Button,
	Notice,
	Spinner,
	SelectControl,
	TextControl,
	TextareaControl,
	Modal,
	Popover,
} from '@wordpress/components';
import { useSelect, useDispatch, select, dispatch } from '@wordpress/data';
import { store as blocksStore, getBlockType } from '@wordpress/blocks';
import { registerCoreBlocks } from '@wordpress/block-library';
import domReady from '@wordpress/dom-ready';
import { __ } from '@wordpress/i18n';
import { store } from './store';
import { registerEditorAbilities } from './editor-abilities';
import {
	defaultDraftName,
	dirty,
	parseDocument,
	stableJSON,
	designChanges,
	hasChangesAtPath,
} from './document';
import Inspector, { DesignOverview } from './inspector';
import { reviewDestination } from './change-review';
import Canvas, { FrameNavigator, FrameInspector } from './canvas';
import { canvasStore } from './canvas-store';
import { selectionStore } from './selection-store';
import { previewStateForTarget } from './frames';
import {
	inspectorContext,
	selectionKey,
	styleTargetParts,
	buildStyleTarget,
	validStyleTarget,
	compatiblePreviewTarget,
} from './selection';
import {
	targetName,
	styleElementNames,
	blockVariationNames,
} from './style-targets';
import StyleTargetNavigation from './style-target-navigation';
import {
	DesignHeader,
	ChangeReview,
	PublicationDialog,
	DesignSystemNavigation,
	InspectorHeading,
	InspectorTabs,
	SidebarToggles,
	MobileTabs,
	useMobileWorkspaceTabs,
	WorkspaceLayout,
} from './ui';
import '@fontsource-variable/inter';
import './ui/foundations.css';
import './ui/wordpress.css';

function download( text, filename ) {
	const url = URL.createObjectURL(
		new Blob( [ text ], { type: 'application/json' } )
	);
	const a = document.createElement( 'a' );
	a.href = url;
	a.download = filename;
	a.click();
	setTimeout( () => URL.revokeObjectURL( url ), 1000 );
}
function JSONModal( { document, version, onApply, onClose } ) {
	const [ text, setText ] = useState( JSON.stringify( document, null, 2 ) );
	const [ error, setError ] = useState( '' );
	return (
		<EditorDialog
			title={ __( 'Design document', 'pigment' ) }
			onRequestClose={ onClose }
		>
			<p>
				{ __(
					'Native Global Styles overrides. Theme file metadata is not editable here.',
					'pigment'
				) }
			</p>
			<TextareaControl
				label="JSON"
				value={ text }
				onChange={ setText }
				rows={ 22 }
			/>
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			<Button
				variant="primary"
				onClick={ () => {
					try {
						onApply( parseDocument( text, version ) );
						onClose();
					} catch ( e ) {
						setError( e.message );
					}
				} }
			>
				{ __( 'Apply document', 'pigment' ) }
			</Button>
		</EditorDialog>
	);
}
function ScopeOptions( {
	mode,
	target,
	setTarget,
	blockTypes,
	ancestors = [],
	document,
	base,
	schema,
} ) {
	const {
		block,
		element,
		variation,
		viewport: breakpoint,
		state,
	} = styleTargetParts( target );
	const mediaQueries = schema?.viewportMediaQueries || {};
	const breakpoints = Object.keys( mediaQueries );
	const [ customVariation, setCustomVariation ] = useState( '' );
	const selectTarget = ( scope ) =>
		setTarget( buildStyleTarget( { block, ...scope } ) );
	const knownElements = styleElementNames( schema, base, document );
	const scopeBlocks = [
		...ancestors
			.map( ( name ) =>
				blockTypes.find( ( item ) => item.name === name )
			)
			.filter( Boolean ),
		...blockTypes.filter( ( item ) => ! ancestors.includes( item.name ) ),
	];
	const states =
		( element
			? schema?.elementStates?.[ element ]
			: schema?.blockStates?.[ block ] ) || [];
	const registered = blockTypes.find( ( item ) => item.name === block ) || {
		name: block,
	};
	const variations = [
		...new Set( [
			...blockVariationNames( registered, base, document ),
			...( variation ? [ variation ] : [] ),
		] ),
	];

	return (
		<div className="pigment-scope-options">
			{ mode === 'styles' && (
				<>
					{ element && (
						<SelectControl
							label={ __( 'Scope', 'pigment' ) }
							value={ block }
							options={ [
								{ label: __( 'Global', 'pigment' ), value: '' },
								...scopeBlocks.map( ( item ) => ( {
									label: item.title || item.name,
									value: item.name,
								} ) ),
							] }
							onChange={ ( next ) =>
								selectTarget( {
									block: next,
									element,
									viewport: breakpoint,
									state: next || ! breakpoint ? state : '',
								} )
							}
						/>
					) }
					{ block && (
						<>
							<SelectControl
								label={ __(
									'Block style variation',
									'pigment'
								) }
								value={ variation }
								options={ [
									{
										label: __( 'Default', 'pigment' ),
										value: '',
									},
									...variations.map( ( item ) => ( {
										label: item,
										value: item,
									} ) ),
								] }
								onChange={ ( next ) =>
									selectTarget( { variation: next } )
								}
							/>
							<TextControl
								label={ __(
									'Other variation slug',
									'pigment'
								) }
								value={ customVariation }
								onChange={ setCustomVariation }
							/>
							<Button
								variant="tertiary"
								disabled={
									! /^[a-z0-9-]+$/.test( customVariation )
								}
								onClick={ () =>
									selectTarget( {
										variation: customVariation,
									} )
								}
							>
								{ __( 'Select variation', 'pigment' ) }
							</Button>
						</>
					) }
					<SelectControl
						label={ __( 'Element', 'pigment' ) }
						value={ element }
						options={ [
							{ label: __( 'Default', 'pigment' ), value: '' },
							...knownElements.map( ( item ) => ( {
								label: item,
								value: item,
							} ) ),
						] }
						onChange={ ( next ) =>
							selectTarget( { element: next, variation } )
						}
					/>
					{ ( block || element ) &&
						( breakpoints.length > 0 || breakpoint ) && (
							<SelectControl
								label={ __( 'Responsive style', 'pigment' ) }
								value={ breakpoint }
								options={ [
									{
										label: __(
											'Base (all viewports)',
											'pigment'
										),
										value: '',
									},
									...breakpoints.map( ( item ) => ( {
										label: `${ item } — ${ mediaQueries[ item ].replace( /^@media\s+/, '' ) }`,
										value: item,
									} ) ),
									...( breakpoint &&
									! breakpoints.includes( breakpoint )
										? [
												{
													label: `${ breakpoint } — ${ __( 'Not active', 'pigment' ) }`,
													value: breakpoint,
												},
											]
										: [] ),
								] }
								onChange={ ( next ) =>
									selectTarget( {
										element,
										variation,
										viewport: next,
									} )
								}
							/>
						) }
					{ states.length > 0 && ( block || ! breakpoint ) && (
						<SelectControl
							label={ __( 'Interaction state', 'pigment' ) }
							value={ state }
							options={ [
								{
									label: __( 'Default', 'pigment' ),
									value: '',
								},
								...states.map( ( item ) => ( {
									label: item,
									value: item,
								} ) ),
							] }
							onChange={ ( next ) =>
								selectTarget( {
									element,
									variation,
									viewport: breakpoint,
									state: next,
								} )
							}
						/>
					) }
				</>
			) }
		</div>
	);
}

function ContextInspector( {
	selection,
	editor,
	bootstrap,
	resolved,
	blocks,
	actions,
	busy,
	requestFrame,
	clearSelection,
	selectFrame,
	chooseSelection,
	panelExpansion,
	setPanelExpansion,
	styleTarget,
	setStyleTarget,
	onNavigate,
	pinPreviewState,
	reviewRequest,
} ) {
	const [ blockTab, setBlockTab ] = useState(
		reviewRequest?.mode === 'settings' ? 'settings' : 'styles'
	);
	const context = inspectorContext( selection, blockTab );
	const changes = designChanges( editor );
	const mode = context.mode;
	const target = mode === 'styles' ? styleTarget : context.target;
	const inspectorRef = useRef( null );
	useEffect( () => {
		if ( ! reviewRequest || reviewRequest.mode !== mode ) {
			return;
		}
		const frame = window.requestAnimationFrame( () => {
			const nodes = Array.from(
				inspectorRef.current?.querySelectorAll(
					'[data-pigment-change-path]'
				) || []
			);
			const matches = nodes.filter( ( node ) => {
				const path = JSON.parse( node.dataset.pigmentChangePath );
				return (
					path.length <= reviewRequest.path.length &&
					path.every(
						( part, index ) => part === reviewRequest.path[ index ]
					)
				);
			} );
			const token =
				reviewRequest.tokenSlug === undefined
					? null
					: matches.find(
							( node ) =>
								node.dataset.pigmentTokenSlug ===
								reviewRequest.tokenSlug
						);
			const field =
				token ||
				matches.find( ( node ) => ! node.dataset.pigmentTokenSlug ) ||
				inspectorRef.current?.querySelector(
					'[data-pigment-change-fallback]'
				);
			if ( field ) {
				field.scrollIntoView( { block: 'nearest' } );
				const control = field.matches( 'button' )
					? field
					: field.querySelector(
							'.pigment-change-detail, textarea, button, input, select'
						);
				control?.focus( { preventScroll: true } );
			}
		} );
		return () => window.cancelAnimationFrame( frame );
	}, [ reviewRequest, mode ] );
	if ( mode === 'canvas' ) {
		return (
			<DesignOverview
				base={ bootstrap.base }
				document={ editor.document }
				schema={ bootstrap.schema }
				onChange={ actions.edit }
				onRestore={ actions.restore }
				changes={ changes }
				busy={ busy }
				onSelect={ ( next, path ) => {
					if ( path ) {
						setPanelExpansion( ( current ) => ( {
							...current,
							[ 'tokens:' + path.join( '/' ) ]: true,
						} ) );
					}
					chooseSelection( next );
				} }
			/>
		);
	}
	if ( mode === 'frame' ) {
		return (
			<>
				<InspectorHeading
					title={ __( 'Frame', 'pigment' ) }
					description={ __( 'Preview only', 'pigment' ) }
				/>
				<FrameInspector
					editor={ editor }
					frameId={ selection.frameId }
					blockTypes={ blocks }
					schema={ bootstrap.schema }
					onRequest={ requestFrame }
					onClear={ clearSelection }
					onSelect={ selectFrame }
				/>
			</>
		);
	}
	const blockTitle = targetName( context.target, blocks );
	const titles = {
		block: blockTitle,
		'style-target': targetName( target, blocks ),
		tokens: __( 'Tokens', 'pigment' ),
		'global-styles': __( 'Global', 'pigment' ),
		'global-settings': __( 'Global', 'pigment' ),
	};
	let description;
	if ( [ 'block', 'style-target' ].includes( selection.type ) ) {
		const parts = styleTargetParts( target );
		if ( parts.element && parts.block ) {
			description = __( 'Element · Within block', 'pigment' );
		} else {
			description = parts.element
				? __( 'Element · Site-wide styles', 'pigment' )
				: __( 'Block · Site-wide styles', 'pigment' );
		}
	}
	return (
		<>
			<InspectorHeading
				title={ titles[ selection.type ] }
				description={ description }
			/>
			{ context.tabs.length > 0 && (
				<InspectorTabs
					mode={ mode }
					changed={ ( tab ) =>
						hasChangesAtPath( changes, [ tab, ...context.target ] )
					}
					onChange={ ( next ) => {
						if ( next === mode ) {
							return;
						}
						if (
							[ 'block', 'style-target' ].includes(
								selection.type
							)
						) {
							setBlockTab( next );
						} else {
							chooseSelection( { type: 'global-' + next } );
						}
					} }
				/>
			) }
			<fieldset ref={ inspectorRef } disabled={ busy }>
				{ mode === 'styles' && (
					<InspectorScope
						title={ __( 'Style scope', 'pigment' ) }
						open={ !! panelExpansion[ 'styles:scope' ] }
						onToggle={ ( opened ) => {
							setPanelExpansion( ( current ) => ( {
								...current,
								'styles:scope': opened,
							} ) );
						} }
					>
						<ScopeOptions
							mode={ mode }
							target={ target }
							setTarget={ setStyleTarget }
							blockTypes={ blocks }
							ancestors={ selection.ancestors }
							document={ editor.document }
							base={ bootstrap.base }
							schema={ {
								...bootstrap.schema,
								viewportMediaQueries:
									resolved?.viewportMediaQueries ??
									bootstrap.schema.viewportMediaQueries,
							} }
						/>
						{ previewStateForTarget( target ).state &&
							pinPreviewState && (
								<Button
									variant="secondary"
									onClick={ () =>
										pinPreviewState(
											previewStateForTarget( target )
										)
									}
								>
									{ __(
										'Pin state to active frame',
										'pigment'
									) }
								</Button>
							) }
					</InspectorScope>
				) }
				<Inspector
					key={ mode + ':' + target.join( '/' ) }
					mode={ mode }
					target={ target }
					document={ editor.document }
					base={ bootstrap.base }
					effective={ resolved?.config || bootstrap.base }
					onChange={ actions.edit }
					savedDocument={ editor.savedDocument }
					onRestore={ actions.restore }
					onNavigate={ onNavigate }
					blocks={ blocks }
					changes={ changes }
					reviewRequest={
						reviewRequest?.mode === mode ? reviewRequest : undefined
					}
					schema={ bootstrap.schema }
					panelExpansion={ panelExpansion }
					setPanelExpansion={ setPanelExpansion }
				/>
			</fieldset>
		</>
	);
}
const panelLimits = { left: [ 180, 420 ], right: [ 270, 480 ] };
function clampPanelWidth( side, value ) {
	const [ min, max ] = panelLimits[ side ];
	return Math.min( max, Math.max( min, Math.round( value ) ) );
}
function readPanelWidths() {
	const defaults = { left: 240, right: 320 };
	try {
		const saved = JSON.parse(
			window.localStorage.getItem( 'pigment-panel-widths-v1' ) || '{}'
		);
		return Object.fromEntries(
			Object.entries( defaults ).map( ( [ side, fallback ] ) => [
				side,
				Number.isFinite( saved?.[ side ] )
					? clampPanelWidth( side, saved[ side ] )
					: fallback,
			] )
		);
	} catch {
		return defaults;
	}
}
function PanelResizer( { side, width, onResize } ) {
	const drag = useRef( null );
	const [ min, max ] = panelLimits[ side ];
	const label =
		side === 'left'
			? __( 'Resize navigation sidebar', 'pigment' )
			: __( 'Resize inspector sidebar', 'pigment' );
	const resize = ( value ) => onResize( clampPanelWidth( side, value ) );
	// A focusable ARIA separator is a keyboard-operable window splitter, not a static divider.
	return (
		// eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
		<div
			role="separator"
			aria-orientation="vertical"
			aria-label={ label }
			aria-valuemin={ min }
			aria-valuemax={ max }
			aria-valuenow={ width }
			tabIndex={ 0 }
			className={ 'pigment-panel-resizer is-' + side }
			onPointerDown={ ( event ) => {
				if ( event.button !== 0 ) {
					return;
				}
				event.preventDefault();
				event.currentTarget.focus();
				event.currentTarget.setPointerCapture( event.pointerId );
				drag.current = { x: event.clientX, width };
			} }
			onPointerMove={ ( event ) => {
				if ( drag.current ) {
					resize(
						drag.current.width +
							( event.clientX - drag.current.x ) *
								( side === 'left' ? 1 : -1 )
					);
				}
			} }
			onPointerUp={ () => {
				drag.current = null;
			} }
			onPointerCancel={ () => {
				drag.current = null;
			} }
			onLostPointerCapture={ () => {
				drag.current = null;
			} }
			onDoubleClick={ () => resize( side === 'left' ? 240 : 320 ) }
			onKeyDown={ ( event ) => {
				if ( event.key === 'ArrowLeft' || event.key === 'ArrowRight' ) {
					event.preventDefault();
					resize(
						width +
							( event.key === 'ArrowRight' ? 16 : -16 ) *
								( side === 'left' ? 1 : -1 )
					);
				} else if ( event.key === 'Home' || event.key === 'End' ) {
					event.preventDefault();
					resize( event.key === 'Home' ? min : max );
				}
			} }
		/>
	);
}
function App() {
	const data = useSelect( ( selectData ) => {
		const s = selectData( store );
		return {
			bootstrap: s.getBootstrap(),
			designs: s.getDesigns(),
			editor: s.getEditor(),
			error: s.getError(),
			busy: s.isBusy(),
			resolved: s.getResolved(),
			registered: selectData( blocksStore ).getBlockTypes(),
		};
	}, [] );
	const actions = useDispatch( store );
	const { copy: copyCanvas, change: changeCanvas } =
		useDispatch( canvasStore );
	const draftId = data.editor?.id ?? 0;
	const selection = useSelect(
		( selectData ) => selectData( selectionStore ).getSelection( draftId ),
		[ draftId ]
	);
	const { selectItem } = useDispatch( selectionStore );
	const [ scopedTarget, setScopedTarget ] = useState( null );
	const selectedKey = selectionKey( selection );
	const [ reviewJump, setReviewJump ] = useState( null );
	const jumpSequence = useRef( 0 );
	const activeReview =
		reviewJump?.key === selectedKey && reviewJump?.draftId === draftId
			? reviewJump
			: null;
	const normalTarget =
		scopedTarget?.key === selectedKey && scopedTarget.draftId === draftId
			? scopedTarget.target
			: inspectorContext( selection ).target;
	const styleTarget =
		activeReview?.mode === 'styles' ? activeReview.target : normalTarget;
	const setStyleTarget = ( target ) => {
		setReviewJump( null );
		if ( selection.type === 'style-target' && target.length ) {
			selectItem( draftId, { type: 'style-target', target } );
		} else {
			setScopedTarget( { key: selectedKey, target, draftId } );
		}
	};
	const currentCanvas = useSelect(
		( selectData ) =>
			data.editor
				? selectData( canvasStore ).getCanvas( draftId )
				: undefined,
		[ draftId, !! data.editor ]
	);
	useEffect( () => {
		if (
			selection.frameId &&
			currentCanvas &&
			! currentCanvas.frames.some(
				( frame ) => frame.id === selection.frameId
			)
		) {
			selectItem( draftId, { type: 'canvas' } );
		}
	}, [ selection, currentCanvas, draftId, selectItem ] );
	const [ mobilePanel, setMobilePanel ] = useState( 'canvas' );
	const mobileTabs = useMobileWorkspaceTabs( {
		panel: mobilePanel,
		setPanel: setMobilePanel,
		selection,
		onSelect: ( item ) => {
			setReviewJump( null );
			selectItem( draftId, item );
		},
		designId: draftId,
	} );
	const [ frameRequest, setFrameRequest ] = useState( null );
	const [ leftCollapsed, setLeftCollapsed ] = useState( false );
	const [ rightCollapsed, setRightCollapsed ] = useState( false );
	const [ panelExpansion, setPanelExpansion ] = useState( {} );
	const [ panelWidths, setPanelWidths ] = useState( readPanelWidths );
	useEffect( () => {
		try {
			window.localStorage.setItem(
				'pigment-panel-widths-v1',
				JSON.stringify( panelWidths )
			);
		} catch {
			/* Preferences are optional in restricted browsers. */
		}
	}, [ panelWidths ] );
	const chooseSelection = ( item, revealInspector = true ) => {
		setReviewJump( null );
		setScopedTarget( null );
		selectItem( draftId, item );
		if ( revealInspector ) {
			setRightCollapsed( false );
			setMobilePanel( 'inspector' );
		}
	};
	const inspect = (
		frameId,
		blockName,
		element,
		blockPath = null,
		revealInspector = true
	) =>
		chooseSelection(
			{
				type: 'block',
				frameId,
				blockName,
				element,
				blockPath,
			},
			revealInspector
		);
	const selectFrame = ( frameId, revealInspector = true ) =>
		chooseSelection( { type: 'frame', frameId }, revealInspector );
	const requestFrame = ( next ) => {
		setFrameRequest( next );
		setMobilePanel( 'canvas' );
	};
	const clearSelection = () => chooseSelection( { type: 'canvas' }, false );
	const [ code, setCode ] = useState( false );
	const [ startingPoints, setStartingPoints ] = useState( false );
	const [ importError, setImportError ] = useState( '' );
	const [ importing, setImporting ] = useState( false );
	const [ review, setReview ] = useState( false );
	const navigateChange = ( change ) => {
		const destination = reviewDestination( change );
		if ( ! destination ) {
			return;
		}
		if (
			destination.selection.type === 'style-target' &&
			! validStyleTarget( destination.target )
		) {
			destination.selection = { type: 'global-' + destination.mode };
			destination.target = [];
		}
		chooseSelection( destination.selection );
		setReviewJump( {
			...destination,
			key: selectionKey( destination.selection ),
			draftId,
			sequence: ++jumpSequence.current,
		} );
		setReview( false );
	};
	const [ confirm, setConfirm ] = useState( '' );
	const [ draftConfirmation, setDraftConfirmation ] = useState( null );
	const [ message, setMessage ] = useState( '' );
	const [ exportWarnings, setExportWarnings ] = useState( [] );
	const isDirty = dirty( data.editor );
	useEffect( () => {
		if ( isDirty ) {
			setMessage( '' );
		}
	}, [ isDirty ] );
	const changes = designChanges( data.editor );
	const canvasPending = useSelect(
		( selectData ) => selectData( canvasStore ).hasPending(),
		[]
	);
	useEffect( () => {
		const before = ( event ) => {
			if ( isDirty || canvasPending ) {
				event.preventDefault();
				event.returnValue = '';
			}
		};
		window.addEventListener( 'beforeunload', before );
		return () => window.removeEventListener( 'beforeunload', before );
	}, [ isDirty, canvasPending ] );
	if ( ! data.bootstrap || ! data.editor ) {
		return (
			<AppLoading>
				{ data.error ? (
					<>
						<Notice status="error" isDismissible={ false }>
							{ data.error }
						</Notice>
						<Button
							variant="secondary"
							onClick={ () =>
								actions
									.refresh()
									.catch( ( error ) =>
										actions.setError( error.message )
									)
							}
						>
							Retry
						</Button>
					</>
				) : (
					<Spinner />
				) }
			</AppLoading>
		);
	}
	const { editor, bootstrap } = data;
	const blocks = [
		...new Map(
			[
				...bootstrap.blocks.map( ( name ) => ( {
					name,
					title: name,
				} ) ),
				...data.registered,
			].map( ( item ) => [ item.name, item ] )
		).values(),
	].sort( ( a, b ) =>
		( a.title || a.name ).localeCompare( b.title || b.name )
	);
	const newDraftName = () =>
		defaultDraftName(
			[ bootstrap.live, ...data.designs ],
			__( 'Design', 'pigment' )
		);
	const switchDesign = ( value ) => {
		if ( String( editor.id ) === value && value !== '0' ) {
			return;
		}
		const record = [ bootstrap.live, ...data.designs ].find(
			( item ) => String( item.id ) === value
		);
		actions.openDesign(
			record || bootstrap.live,
			record ? undefined : newDraftName()
		);
		setMessage( '' );
		setFrameRequest( null );
		selectItem( record?.id || 0, { type: 'canvas' } );
	};
	const requestSwitch = ( value ) => {
		if ( String( editor.id ) === value && value !== '0' ) {
			return;
		}
		if ( isDirty ) {
			setDraftConfirmation( { action: 'switch', value } );
		} else {
			switchDesign( value );
		}
	};
	const startDesign = ( record, name ) => {
		actions.openDesign( record, name );
		setStartingPoints( false );
		setMessage( '' );
		setFrameRequest( null );
		selectItem( 0, { type: 'canvas' } );
	};
	const requestNew = () => {
		setImportError( '' );
		if ( isDirty ) {
			setDraftConfirmation( { action: 'new' } );
		} else {
			setStartingPoints( true );
		}
	};
	const duplicateDesign = () => {
		actions.openDesign(
			{
				document: JSON.stringify( editor.document ),
				revision: bootstrap.live.revision,
			},
			editor.name + ' copy'
		);
		selectItem( 0, { type: 'canvas' } );
		setFrameRequest( null );
	};
	const confirmationCopy = {
		delete: {
			title: 'Delete draft?',
			description:
				'This moves the selected draft to the trash. The live website is not changed.',
			action: 'Delete draft',
		},
	};
	const onSave = async ( publishLive = false ) => {
		const draftName =
			editor.status === 'live' &&
			! publishLive &&
			editor.name === editor.savedName
				? newDraftName()
				: editor.name;
		const result = await actions.save( draftName, publishLive );
		if ( result ) {
			if ( editor.id !== result.id ) {
				copyCanvas( editor.id, result.id );
				selectItem( result.id, selection );
			}
			if (
				stableJSON( JSON.parse( result.document ) ) !==
				stableJSON( editor.document )
			) {
				setMessage(
					__(
						'Saved. WordPress normalised some style properties.',
						'pigment'
					)
				);
			} else {
				setMessage( '' );
			}
		}
		return result;
	};
	return (
		<AppShell aria-busy={ data.busy }>
			<DesignHeader
				themeName={ bootstrap.themeName }
				design={ editor }
				live={ bootstrap.live }
				drafts={ data.designs }
				dirty={ isDirty }
				changeCount={ changes.length }
				onReview={ () => setReview( true ) }
				busy={ data.busy }
				backUrl={ window.pigmentAdminUrl || 'themes.php' }
				sidebars={
					<SidebarToggles
						leftCollapsed={ leftCollapsed }
						rightCollapsed={ rightCollapsed }
						onToggleLeft={ () =>
							setLeftCollapsed( ! leftCollapsed )
						}
						onToggleRight={ () =>
							setRightCollapsed( ! rightCollapsed )
						}
					/>
				}
				onSwitch={ requestSwitch }
				onNew={ requestNew }
				onRename={ actions.setName }
				onDuplicate={ () => {
					if ( isDirty ) {
						setDraftConfirmation( { action: 'duplicate' } );
					} else {
						duplicateDesign();
					}
				} }
				onDelete={ () => setConfirm( 'delete' ) }
				onReset={ () =>
					actions.replaceDocument( {
						version: bootstrap.version,
						settings: {},
						styles: {},
					} )
				}
				onPublish={ () => {
					actions.setError( '' );
					if ( editor.status === 'live' ) {
						setReview( true );
					} else {
						setConfirm( 'publish' );
					}
				} }
				onSave={ () => onSave() }
				onPreview={
					editor.status === 'live' || bootstrap.sitePreviewAvailable
						? () => {
								const url = new URL(
									editor.status === 'live'
										? bootstrap.sitePreviewStop ||
												bootstrap.home
										: bootstrap.sitePreviewStart
								);
								if ( editor.status !== 'live' ) {
									url.searchParams.set(
										'draft',
										String( editor.id )
									);
								}
								window.open(
									url.href,
									'_blank',
									'noopener,noreferrer'
								);
							}
						: undefined
				}
				onUndo={ actions.undo }
				onRedo={ actions.redo }
				onEditJSON={ () => setCode( true ) }
				onExportTheme={ async () => {
					const result = await actions.exportTheme();
					if ( result ) {
						download( result.source, 'theme.json' );
						setExportWarnings( result.warnings || [] );
					}
				} }
				onExportVariation={ async () => {
					const result = await actions.exportTheme( true );
					if ( result ) {
						download( result.source, result.filename );
						setExportWarnings( result.warnings || [] );
					}
				} }
				onExport={ () =>
					download(
						JSON.stringify( editor.document, null, 2 ),
						'theme-overrides.json'
					)
				}
				onExportLive={ () =>
					download(
						JSON.stringify(
							JSON.parse( bootstrap.live.document ),
							null,
							2
						),
						'live-overrides.json'
					)
				}
			/>
			{ data.error && (
				<Notice
					status="error"
					onRemove={ () => actions.setError( '' ) }
				>
					{ data.error }
				</Notice>
			) }
			{ exportWarnings.length > 0 && (
				<Notice
					status="warning"
					onRemove={ () => setExportWarnings( [] ) }
				>
					{ exportWarnings.join( ' ' ) }
				</Notice>
			) }
			{ message && (
				<Notice status="success" onRemove={ () => setMessage( '' ) }>
					{ message }
				</Notice>
			) }
			<MobileTabs { ...mobileTabs } />
			<WorkspaceLayout
				leftCollapsed={ leftCollapsed }
				rightCollapsed={ rightCollapsed }
				mobilePanel={ mobilePanel }
				onMobilePanelChange={ setMobilePanel }
				panelWidths={ panelWidths }
				left={
					<>
						<DesignSystemNavigation
							changes={ changes }
							selection={ selection }
							onSelect={ chooseSelection }
						/>
						<StyleTargetNavigation
							changes={ changes }
							blocks={ blocks }
							schema={ bootstrap.schema }
							base={ bootstrap.base }
							document={ editor.document }
							selection={ selection }
							onSelect={ ( item ) =>
								chooseSelection( item, false )
							}
						/>
						<FrameNavigator
							key={ editor.id }
							editor={ editor }
							bootstrap={ bootstrap }
							blockTypes={ blocks }
							selection={ selection }
							onRequest={ requestFrame }
							onFrameSelect={ ( id ) => {
								selectFrame( id, false );
								setFrameRequest( { type: 'reveal', id } );
							} }
							onInspect={ ( id, name, element, path ) => {
								inspect( id, name, element, path, false );
								setFrameRequest( { type: 'reveal', id } );
							} }
						/>
					</>
				}
				canvas={
					<Canvas
						key={ editor.id }
						editor={ editor }
						bootstrap={ bootstrap }
						resolved={ data.resolved }
						blockTypes={ blocks }
						selection={ selection }
						styleTarget={ styleTarget }
						onStyleTarget={ ( target ) =>
							chooseSelection( { type: 'style-target', target } )
						}
						onInspect={ (
							id,
							name,
							element,
							path,
							ancestors,
							instanceId
						) => {
							const next = {
								type: 'block',
								frameId: id,
								blockName: name,
								element,
								blockPath: path,
								instanceId,
								ancestors: [ ...new Set( ancestors || [] ) ],
							};
							const preserved = compatiblePreviewTarget(
								styleTarget,
								next
							);
							chooseSelection( next, false );
							if ( preserved ) {
								setScopedTarget( {
									key: selectionKey( next ),
									target: preserved,
									draftId,
								} );
							}
						} }
						onFrameSelect={ ( id ) => selectFrame( id, false ) }
						onClear={ clearSelection }
						request={ frameRequest }
						onRequestHandled={ () => setFrameRequest( null ) }
					/>
				}
				inspector={
					<ContextInspector
						key={
							selectedKey + ':' + ( activeReview?.sequence || 0 )
						}
						reviewRequest={ activeReview }
						selection={ selection }
						styleTarget={ styleTarget }
						setStyleTarget={ setStyleTarget }
						onNavigate={ navigateChange }
						pinPreviewState={
							currentCanvas?.active
								? ( previewState ) =>
										changeCanvas( editor.id, {
											type: 'update',
											id:
												selection.frameId ||
												currentCanvas.active,
											patch: { previewState },
										} )
								: undefined
						}
						chooseSelection={ chooseSelection }
						panelExpansion={ panelExpansion }
						setPanelExpansion={ setPanelExpansion }
						editor={ editor }
						bootstrap={ bootstrap }
						resolved={ data.resolved }
						blocks={ blocks }
						actions={ actions }
						busy={ data.busy }
						requestFrame={ requestFrame }
						clearSelection={ clearSelection }
						selectFrame={ ( id ) => {
							selectFrame( id );
							setFrameRequest( { type: 'reveal', id } );
						} }
					/>
				}
				handles={
					<>
						{ ! leftCollapsed && (
							<PanelResizer
								side="left"
								width={ panelWidths.left }
								onResize={ ( left ) =>
									setPanelWidths( ( current ) => ( {
										...current,
										left,
									} ) )
								}
							/>
						) }
						{ ! rightCollapsed && (
							<PanelResizer
								side="right"
								width={ panelWidths.right }
								onResize={ ( right ) =>
									setPanelWidths( ( current ) => ( {
										...current,
										right,
									} ) )
								}
							/>
						) }
					</>
				}
			/>
			<Popover.Slot />
			{ review && (
				<ChangeReview
					changes={ changes }
					live={ editor.status === 'live' }
					busy={ data.busy }
					error={ data.error }
					onRestore={ actions.restore }
					onNavigate={ navigateChange }
					onDiscard={ actions.discardChanges }
					onClose={ () => setReview( false ) }
					onSave={ async () => {
						if ( await onSave() ) {
							setReview( false );
						}
					} }
					onPublish={
						editor.name.trim()
							? async () => {
									if ( await onSave( true ) ) {
										setReview( false );
									}
								}
							: undefined
					}
				/>
			) }
			{ code && (
				<JSONModal
					document={ editor.document }
					version={ bootstrap.version }
					onApply={ actions.replaceDocument }
					onClose={ () => setCode( false ) }
				/>
			) }
			{ startingPoints && (
				<Modal
					title={ __( 'Create draft', 'pigment' ) }
					onRequestClose={ () => {
						if ( ! importing ) {
							setStartingPoints( false );
						}
					} }
				>
					<p>
						{ __(
							'Choose a starting point. The website will not change until you publish.',
							'pigment'
						) }
					</p>
					<p>
						<Button
							variant="secondary"
							disabled={ importing }
							onClick={ () =>
								startDesign(
									{
										document: JSON.stringify( {
											version: bootstrap.version,
											settings: {},
											styles: {},
										} ),
									},
									newDraftName()
								)
							}
						>
							{ __( 'Theme defaults', 'pigment' ) }
						</Button>
					</p>
					<p>
						<Button
							variant="secondary"
							disabled={ importing }
							onClick={ () =>
								startDesign( bootstrap.live, newDraftName() )
							}
						>
							{ __( 'Published styles', 'pigment' ) }
						</Button>
					</p>
					{ importError && (
						<Notice status="error" isDismissible={ false }>
							{ importError }
						</Notice>
					) }
					{ [ false, true ].map( ( theme ) => {
						const inputId = theme
							? 'pigment-theme-file'
							: 'pigment-variation-file';
						return (
							<p key={ inputId }>
								<label htmlFor={ inputId }>
									{ theme
										? __( 'Import theme.json', 'pigment' )
										: __(
												'Import style variation JSON',
												'pigment'
											) }
									<input
										id={ inputId }
										type="file"
										accept=".json,application/json"
										disabled={ importing }
										onChange={ async ( event ) => {
											const file =
												event.target.files?.[ 0 ];
											event.target.value = '';
											if ( ! file ) {
												return;
											}
											setImportError( '' );
											setImporting( true );
											try {
												if ( file.size > 1048576 ) {
													throw new Error(
														__(
															'Theme document must be under 1 MB.',
															'pigment'
														)
													);
												}
												const candidate =
													await actions.importThemeDocument(
														await file.text(),
														theme
													);
												startDesign(
													candidate,
													theme
														? newDraftName()
														: candidate.name
												);
											} catch ( error ) {
												setImportError( error.message );
											} finally {
												setImporting( false );
											}
										} }
									/>
								</label>
							</p>
						);
					} ) }
					{ ( bootstrap.variations || [] ).map(
						( variation, index ) => (
							<p key={ index }>
								<Button
									variant="secondary"
									disabled={ importing }
									onClick={ () =>
										startDesign( variation, variation.name )
									}
								>
									{ variation.name }
								</Button>
							</p>
						)
					) }
				</Modal>
			) }
			{ draftConfirmation && (
				<Modal
					title={
						draftConfirmation.action !== 'duplicate'
							? __( 'Discard unsaved changes?', 'pigment' )
							: __(
									'Duplicate current unsaved changes?',
									'pigment'
								)
					}
					onRequestClose={ () => setDraftConfirmation( null ) }
				>
					<Button
						variant="secondary"
						onClick={ () => setDraftConfirmation( null ) }
					>
						{ __( 'Cancel', 'pigment' ) }
					</Button>{ ' ' }
					<Button
						variant="primary"
						onClick={ () => {
							const pending = draftConfirmation;
							setDraftConfirmation( null );
							if ( pending.action === 'switch' ) {
								switchDesign( pending.value );
							} else if ( pending.action === 'new' ) {
								setStartingPoints( true );
							} else {
								duplicateDesign();
							}
						} }
					>
						{ __( 'Continue', 'pigment' ) }
					</Button>
				</Modal>
			) }
			{ confirm === 'publish' && (
				<PublicationDialog
					design={ editor }
					live={ bootstrap.live }
					busy={ data.busy }
					error={ data.error }
					onClose={ () => setConfirm( '' ) }
					onPublish={ async () => {
						const result = await actions.publish();
						if ( result ) {
							setConfirm( '' );
							setMessage(
								__(
									'Design is now live. The previous live design is a draft.',
									'pigment'
								)
							);
						}
					} }
				/>
			) }
			{ confirm && confirm !== 'publish' && (
				<Modal
					title={ confirmationCopy[ confirm ].title }
					onRequestClose={ () => setConfirm( '' ) }
				>
					<p>{ confirmationCopy[ confirm ].description }</p>
					<Button
						variant="secondary"
						onClick={ () => setConfirm( '' ) }
					>
						Cancel
					</Button>{ ' ' }
					<Button
						variant="primary"
						isDestructive={ confirm === 'delete' }
						onClick={ async () => {
							setConfirm( '' );
							await actions.deleteDesign( editor );
						} }
					>
						{ confirmationCopy[ confirm ].action }
					</Button>
				</Modal>
			) }
		</AppShell>
	);
}

domReady( () => {
	const root = document.getElementById( 'pigment-root' );
	if ( root ) {
		if ( ! getBlockType( 'core/paragraph' ) ) {
			registerCoreBlocks();
		}
		createRoot( root ).render( <App /> );
		// The core Abilities API is an ES module, not a bundled second registry.
		// eslint-disable-next-line import/no-unresolved -- WordPress supplies this module through its runtime import map.
		import( /* webpackIgnore: true */ '@wordpress/abilities' )
			.then( ( api ) =>
				registerEditorAbilities( api, { select, dispatch }, __ )
			)
			.catch( () => {
				// The editor remains usable on runtimes without the core module.
			} );
	}
} );

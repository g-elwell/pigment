import { FrameInspectorSection, PanelMessage } from './ui/panel-content';
import { DialogActions } from './ui/dialog-actions';
import { EditorDialog } from './ui/editor-dialog';
import {
	CanvasSurface,
	CanvasStage,
	CanvasBoard,
	EmptyCanvas,
	IsolateEmpty,
} from './ui/canvas-surface';
import {
	PreviewCard,
	FrameViewport,
	FrameRender,
	FramePlaceholder,
	MeasuredPreview,
	PreviewUpdating,
	PreviewError,
	PreviewSelection,
} from './ui/preview-surface';
import {
	FrameHeader,
	CanvasToolbar,
	LayerRow,
	FrameSection,
	NavigationList,
} from './ui';
import {
	FrameSettings,
	sourceRecords,
	sourceOptions,
} from './ui/frame-settings';
import { useState, useEffect, useMemo, useRef } from '@wordpress/element';
import {
	Button,
	Modal,
	Spinner,
	Notice,
	SlotFillProvider,
	SelectControl,
} from '@wordpress/components';
import { useSelect, useDispatch } from '@wordpress/data';
import { store as coreStore } from '@wordpress/core-data';
import { getBlockType, parse, serialize } from '@wordpress/blocks';
// The declared WordPress package is externalised by dependency extraction.
// The legacy import resolver does not understand its package exports.
import {
	BlockPreview,
	BlockEditorProvider,
	BlockCanvas,
	BlockContextProvider,
	BlockTools,
	Inserter,
} from '@wordpress/block-editor'; // eslint-disable-line import/no-unresolved
import { __ } from '@wordpress/i18n';
import { store } from './store';
import { canvasStore } from './canvas-store';
import {
	makeFrame,
	nextPosition,
	MAX_FRAMES,
	frameHeight,
	previewStateForTarget,
	normalizePreviewState,
	previewStates,
	responsivePreviewWidth,
} from './frames';
import { stableJSON } from './document';
import { fitViewport } from './canvas-view';
import {
	sameBlockPath,
	isPathAncestor,
	uniqueBlockPath,
	previewStyleIdentity,
	previewBlockAncestors,
	previewElementName,
	previewNodeIdentity,
	restorePreviewNode,
	viewportScope,
} from './selection';
import { getDefaultPreview, getBlockPreview } from './block-previews';
import Isolate from './isolate';
import { connectPreviewState } from './preview-state';
import { targetName } from './style-targets';

const createFrameId = () =>
	globalThis.crypto?.randomUUID?.() ||
	`frame-${ Date.now() }-${ Math.random().toString( 36 ).slice( 2 ) }`;
const query = { context: 'edit', per_page: 100 };
const publishedQuery = { ...query, status: 'publish' };
const emptyFrame = makeFrame( 'empty' );
const emptyArray = [];
const noop = () => {};
function useContent() {
	return useSelect( ( select ) => {
		const core = select( coreStore );
		return {
			posts: core.getEntityRecords( 'postType', 'post', publishedQuery ),
			pages: core.getEntityRecords( 'postType', 'page', publishedQuery ),
			templates: core.getEntityRecords(
				'postType',
				'wp_template',
				query
			),
			parts: core.getEntityRecords(
				'postType',
				'wp_template_part',
				query
			),
			savedPatterns: core.getEntityRecords(
				'postType',
				'wp_block',
				publishedQuery
			),
			patterns:
				core.getBlockPatterns?.() ||
				window.pigmentSettings?.__experimentalBlockPatterns ||
				emptyArray,
		};
	}, [] );
}
function getContent( data ) {
	return {
		posts: [
			...( data.posts || [] ).map( ( item ) => ( {
				...item,
				postId: item.id,
				kind: 'post',
				id: `post:${ item.id }`,
			} ) ),
			...( data.pages || [] ).map( ( item ) => ( {
				...item,
				postId: item.id,
				kind: 'page',
				id: `page:${ item.id }`,
			} ) ),
		],
		templates: data.templates || [],
		parts: data.parts || [],
		patterns: [
			...( data.patterns || [] ).map( ( item ) => ( {
				...item,
				id: 'registered:' + item.name,
			} ) ),
			...( data.savedPatterns || [] ).map( ( item ) => ( {
				...item,
				id: 'saved:' + item.id,
			} ) ),
		],
	};
}
function rawContent( record ) {
	return typeof record?.content === 'string'
		? record.content
		: record?.content?.raw;
}
function useFrameSource( frame, data, home ) {
	const post = data.posts.find(
		( item ) =>
			item.id === ( frame.source === 'post' ? frame.record : frame.post )
	);
	const collection =
		frame.source === 'post'
			? []
			: sourceRecords( frame.source, data ) || [];
	const record = collection.find(
		( item ) => String( item.id ) === frame.record
	);
	const markup =
		frame.source === 'composition'
			? frame.markup
			: rawContent( frame.source === 'post' ? post : record );
	const blocks = useMemo( () => {
		if ( frame.source === 'block' ) {
			return getBlockPreview( frame.block );
		}
		if ( frame.source === 'style-book' ) {
			return getDefaultPreview();
		}
		return markup === undefined ? [] : parse( markup );
	}, [ frame.source, frame.block, markup ] );
	const missing =
		[ 'pattern', 'template', 'part', 'post' ].includes( frame.source ) &&
		markup === undefined;
	const request = useMemo( () => {
		if ( missing || frame.renderer !== 'frontend' ) {
			return null;
		}
		if ( frame.source === 'url' ) {
			return { url: frame.url || home };
		}
		if ( frame.source === 'post' ) {
			return post?.link ? { url: post.link } : null;
		}
		if ( frame.source === 'template' ) {
			return { url: post?.link || home, template: frame.record };
		}
		return {
			url: post?.link || home,
			fragment: markup ?? serialize( blocks ),
		};
	}, [
		missing,
		frame.renderer,
		frame.source,
		frame.url,
		frame.record,
		post?.link,
		home,
		blocks,
		markup,
	] );
	return {
		blocks,
		request,
		missing,
		context: post ? { postId: post.postId, postType: post.kind } : {},
	};
}
function CompositionEditor( { initial, settings, onApply, onClose } ) {
	const [ blocks, setBlocks ] = useState( initial );
	const editorSettings = useMemo(
		() => ( {
			...settings,
			templateLock: false,
			richEditingEnabled: true,
			isPreviewMode: false,
			__unstableIsPreviewMode: false,
			allowedBlockTypes: true,
		} ),
		[ settings ]
	);
	return (
		<EditorDialog
			composition
			title={ __( 'Edit preview composition', 'pigment' ) }
			onRequestClose={ onClose }
		>
			<p>
				{ __(
					'This is a private copy of blocks for this frame. It does not edit a post, pattern or template.',
					'pigment'
				) }
			</p>
			<SlotFillProvider>
				<BlockEditorProvider
					value={ blocks }
					settings={ editorSettings }
					onInput={ setBlocks }
					onChange={ setBlocks }
				>
					<div className="pigment-composition-toolbar">
						<Inserter />
					</div>
					<BlockTools>
						<BlockCanvas height="55vh" styles={ settings.styles } />
					</BlockTools>
				</BlockEditorProvider>
			</SlotFillProvider>
			<DialogActions sticky>
				<Button variant="secondary" onClick={ onClose }>
					{ __( 'Cancel', 'pigment' ) }
				</Button>
				<Button
					variant="primary"
					onClick={ () => onApply( serialize( blocks ) ) }
				>
					{ __( 'Save composition', 'pigment' ) }
				</Button>
			</DialogActions>
		</EditorDialog>
	);
}
function Frontend( { request, document, onStatus, reload } ) {
	const { preview } = useDispatch( store );
	const [ result, setResult ] = useState( null );
	const [ error, setError ] = useState( '' );
	const [ refresh, setRefresh ] = useState( 0 );
	const key = stableJSON( [ request, document, refresh, reload ] );
	useEffect( () => {
		if ( ! request ) {
			setError( 'This frame has no available front-end URL.' );
			onStatus( 'error' );
			return;
		}
		const controller = new AbortController();
		setError( '' );
		onStatus( 'updating' );
		const timer = setTimeout( async () => {
			try {
				const response = await preview(
					document,
					request,
					controller.signal
				);
				if ( ! controller.signal.aborted && response?.url ) {
					setResult( { url: response.url, key } );
				}
			} catch ( e ) {
				if ( ! controller.signal.aborted ) {
					setError( e.message );
					onStatus( 'error' );
				}
			}
		}, 550 );
		return () => {
			clearTimeout( timer );
			controller.abort();
		};
	}, [ key ] );
	return (
		<>
			{ result && (
				<iframe
					title={ __( 'Front-end preview', 'pigment' ) }
					src={ result.url }
					sandbox="allow-scripts allow-same-origin"
					referrerPolicy="no-referrer"
					onLoad={ () => {
						if ( result.key === key ) {
							onStatus( 'ready' );
						}
					} }
				/>
			) }
			{ error ? (
				<PreviewError>
					<Notice status="error" isDismissible={ false }>
						{ error }
					</Notice>
					<Button onClick={ () => setRefresh( refresh + 1 ) }>
						Retry
					</Button>
				</PreviewError>
			) : (
				! result && <Spinner />
			) }
		</>
	);
}
function usePreviewSelection( ref, callback, enabled ) {
	const latest = useRef( callback );
	latest.current = callback;
	useEffect( () => {
		if ( ! enabled || ! ref.current ) {
			return;
		}
		const root = ref.current;
		const cleanups = new Map();
		const listen = ( event ) => {
			let node = event.target;
			// Native BlockPreview disables interaction inside its iframe. Hit-test the
			// underlying block wrappers from the outer preview surface instead.
			if (
				node.ownerDocument === root.ownerDocument &&
				! node.closest?.( '[data-type], [data-pigment-block]' )
			) {
				for ( const iframe of root.querySelectorAll( 'iframe' ) ) {
					const rect = iframe.getBoundingClientRect();
					if (
						event.clientX < rect.left ||
						event.clientX > rect.right ||
						event.clientY < rect.top ||
						event.clientY > rect.bottom ||
						! rect.width ||
						! rect.height
					) {
						continue;
					}
					try {
						const x =
							( ( event.clientX - rect.left ) *
								iframe.clientWidth ) /
							rect.width;
						const y =
							( ( event.clientY - rect.top ) *
								iframe.clientHeight ) /
							rect.height;
						const nodes = [
							...iframe.contentDocument.querySelectorAll(
								'[data-type], [data-pigment-block], h1,h2,h3,h4,h5,h6,a,button,figcaption,cite'
							),
						];
						node =
							nodes.reverse().find( ( item ) => {
								const bounds = item.getBoundingClientRect();
								return (
									x >= bounds.left &&
									x <= bounds.right &&
									y >= bounds.top &&
									y <= bounds.bottom
								);
							} ) || node;
					} catch {
						/* Keep the navigator available for inaccessible frames. */
					}
				}
			}
			const block = node.closest?.( '[data-type], [data-pigment-block]' );
			const name =
				block?.getAttribute( 'data-type' ) ||
				block?.getAttribute( 'data-pigment-block' );
			const elementNode = node.closest?.(
				'h1,h2,h3,h4,h5,h6,a,button,figcaption,cite'
			);
			const element = previewElementName( elementNode, name );
			if ( ! name && ! element ) {
				latest.current();
				return;
			}
			event.preventDefault();
			event.stopPropagation();

			latest.current(
				name,
				element,
				block?.getAttribute( 'data-block' ),
				block,
				elementNode
			);
		};
		const attach = () => {
			for ( const [ iframe, cleanup ] of cleanups ) {
				if ( ! root.contains( iframe ) ) {
					cleanup();
					cleanups.delete( iframe );
				}
			}
			for ( const iframe of root.querySelectorAll( 'iframe' ) ) {
				const bind = () => {
					try {
						const doc = iframe.contentDocument;
						if ( doc ) {
							doc.addEventListener( 'click', listen, true );
							return () =>
								doc.removeEventListener(
									'click',
									listen,
									true
								);
						}
					} catch {
						/* Cross-origin pages cannot be inspected. */
					}
				};
				if ( ! cleanups.has( iframe ) ) {
					let remove = bind();
					const reload = () => {
						remove?.();
						remove = bind();
					};
					iframe.addEventListener( 'load', reload );
					cleanups.set( iframe, () => {
						remove?.();
						iframe.removeEventListener( 'load', reload );
					} );
				}
			}
		};
		const observer = new window.MutationObserver( attach );
		observer.observe( root, { subtree: true, childList: true } );
		attach();
		root.addEventListener( 'click', listen, true );
		return () => {
			root.removeEventListener( 'click', listen, true );
			observer.disconnect();
			cleanups.forEach( ( cleanup ) => cleanup() );
		};
	}, [ ref, enabled ] );
}
function usePreviewState( ref, preview, selectors, enabled = true ) {
	const key = JSON.stringify( preview || {} );
	useEffect( () => {
		if ( enabled ) {
			return connectPreviewState(
				ref.current,
				JSON.parse( key ),
				selectors
			);
		}
	}, [ ref, key, selectors, enabled ] );
}

// BlockPreview already calculates intrinsic content height; measure its normal-flow
// wrapper in unscaled CSS pixels, rather than trying to infer block layout.
function MeasuredBlockPreview( { blocks, context, width, onMeasure } ) {
	const ref = useRef();
	const latest = useRef( onMeasure );
	latest.current = onMeasure;
	useEffect( () => {
		const node = ref.current;
		if ( ! node || ! window.ResizeObserver ) {
			return;
		}
		const measure = () => {
			if ( node.offsetHeight > 0 ) {
				latest.current( node.offsetHeight );
			}
		};
		const observer = new window.ResizeObserver( measure );
		observer.observe( node );
		measure();
		return () => observer.disconnect();
	}, [ width ] );
	return (
		<MeasuredPreview measureRef={ ref }>
			<BlockContextProvider value={ context }>
				<BlockPreview blocks={ blocks } viewportWidth={ width } />
			</BlockContextProvider>
		</MeasuredPreview>
	);
}
function PreviewFrame( {
	frame,
	scale,
	focus,
	selected,
	selection,
	data,
	home,
	document,
	reload,
	previewState,
	selectors,
	onSelect,
	onInspect,
	onConfigure,
	onChooseContent,
	onRendererChange,
	onMove,
	onFocus,
	onMeasure,
} ) {
	const { blocks, request, missing, context } = useFrameSource(
		frame,
		data,
		home
	);
	const root = useRef();
	const body = useRef();
	const drag = useRef();
	const [ hit, setInstance ] = useState( null );
	const instance = [ hit, ...( hit?.parents || [] ) ].find(
		( item ) =>
			item?.id === selection?.instanceId &&
			item?.block === selection?.blockName &&
			item?.element === selection?.element
	);
	const [ bounds, setBounds ] = useState( null );
	const matchesInstance =
		selection?.type === 'block' &&
		selection.frameId === frame.id &&
		selection.blockName === instance?.block &&
		selection.element === instance?.element &&
		selection.instanceId === instance?.id &&
		( ( ! selection.blockPath && ! instance?.path ) ||
			sameBlockPath( selection.blockPath, instance?.path ) );
	useEffect( () => {
		if ( ! matchesInstance ) {
			setInstance( null );
			setBounds( null );
			return;
		}
		let animation;
		const measure = () => {
			let node = instance.node;
			const card = root.current;
			const viewport = body.current?.parentElement;
			if ( ! card || ! viewport ) {
				setBounds( null );
				return;
			}
			const previewRoot = body.current;
			let currentRoot = previewRoot;
			if ( instance.inFrame ) {
				try {
					currentRoot =
						previewRoot.querySelector( 'iframe' )?.contentDocument
							?.body;
				} catch {
					currentRoot = null;
				}
			}
			if ( ! currentRoot?.contains( node ) ) {
				node = restorePreviewNode( currentRoot, instance.locator );
			}
			if ( ! node ) {
				setBounds( null );
				animation = window.requestAnimationFrame( measure );
				return;
			}
			const rect = node.getBoundingClientRect();
			const iframe = node.ownerDocument.defaultView?.frameElement;
			const origin = card.getBoundingClientRect();
			const clip = viewport.getBoundingClientRect();
			let x = rect.left;
			let y = rect.top;
			let width = rect.width;
			let height = rect.height;
			if ( iframe ) {
				const outer = iframe.getBoundingClientRect();
				const sx = outer.width / ( iframe.clientWidth || 1 );
				const sy = outer.height / ( iframe.clientHeight || 1 );
				x = outer.left + x * sx;
				y = outer.top + y * sy;
				width *= sx;
				height *= sy;
			}
			const left = Math.max( x, clip.left );
			const top = Math.max( y, clip.top );
			const right = Math.min( x + width, clip.right );
			const bottom = Math.min( y + height, clip.bottom );
			const next =
				right > left && bottom > top
					? {
							left: left - origin.left,
							top: top - origin.top,
							width: right - left,
							height: bottom - top,
						}
					: null;
			setBounds( ( previous ) =>
				stableJSON( previous ) === stableJSON( next ) ? previous : next
			);
			animation = window.requestAnimationFrame( measure );
		};
		measure();
		return () => window.cancelAnimationFrame( animation );
	}, [ instance, matchesInstance ] );
	const [ visible, setVisible ] = useState( focus );
	const [ offset, setOffset ] = useState( null );
	const [ status, setStatus ] = useState( 'updating' );
	useEffect( () => {
		if ( focus ) {
			setVisible( true );
			return;
		}
		const observer = new window.IntersectionObserver(
			( [ entry ] ) => setVisible( entry.isIntersecting ),
			{ rootMargin: '160px' }
		);
		observer.observe( root.current );
		return () => observer.disconnect();
	}, [ focus ] );
	usePreviewState( body, previewState, selectors, visible );
	usePreviewSelection(
		body,
		( block, element, clientId, blockNode, elementNode ) => {
			onSelect();
			setInstance( null );
			if ( ! block && ! element ) {
				return;
			}
			const identity = previewStyleIdentity(
				frame.renderer,
				block,
				element
			);
			const node = identity.block ? blockNode : elementNode;
			const inFrame = node.ownerDocument !== body.current.ownerDocument;
			const previewRoot = inFrame
				? node.ownerDocument.body
				: body.current;
			const locate = ( current, name, selectedElement ) => {
				const locator = previewNodeIdentity( current, previewRoot );
				return {
					block: name,
					element: selectedElement,
					id: JSON.stringify( locator ),
					locator,
					inFrame,
					ancestors: previewBlockAncestors( current ),
					path: uniqueBlockPath(
						blocks,
						name,
						current.getAttribute( 'data-block' ) || clientId
					),
					node: current,
				};
			};
			const selectedHit = locate(
				node,
				identity.block,
				identity.element
			);
			const parents = [];
			for (
				let current = node;
				current && current !== previewRoot;
				current = current.parentElement
			) {
				const name =
					current.getAttribute( 'data-type' ) ||
					current.getAttribute( 'data-pigment-block' );
				if ( name ) {
					parents.push( locate( current, name, '' ) );
				}
			}
			setInstance( { ...selectedHit, parents } );
			onInspect(
				frame.id,
				identity.block,
				identity.element,
				selectedHit.path,
				selectedHit.ancestors,
				selectedHit.id,
				parents.map( ( parent ) => ( {
					blockName: parent.block,
					blockPath: parent.path,
					instanceId: parent.id,
				} ) ),
				element
			);
		},
		visible
	);
	const width = frame.width * scale;
	const height = frame.height * scale;
	let previewContent;
	if ( ! visible ) {
		previewContent = (
			<FramePlaceholder>
				{ __( 'Preview suspended', 'pigment' ) }
			</FramePlaceholder>
		);
	} else if ( missing ) {
		previewContent = (
			<FramePlaceholder>
				{ __(
					'Choose available content in frame settings.',
					'pigment'
				) }
			</FramePlaceholder>
		);
	} else if ( frame.renderer === 'frontend' ) {
		previewContent = (
			<Frontend
				request={ request }
				document={ document }
				onStatus={ setStatus }
				reload={ reload }
			/>
		);
	} else if ( ! blocks.length ) {
		previewContent = (
			<FramePlaceholder>
				{ __(
					'Empty preview. Use Edit blocks to add content.',
					'pigment'
				) }
			</FramePlaceholder>
		);
	} else {
		previewContent = (
			<MeasuredBlockPreview
				blocks={ blocks }
				context={ context }
				width={ frame.width }
				onMeasure={ onMeasure }
			/>
		);
	}
	return (
		<PreviewCard
			cardRef={ root }
			selected={ selected && selection?.type === 'frame' }
			style={ {
				width,
				...( focus
					? {}
					: {
							position: 'absolute',
							left: ( offset?.x ?? frame.x ) * scale,
							top: ( offset?.y ?? frame.y ) * scale,
						} ),
			} }
		>
			<FrameHeader
				frame={ frame }
				draggable={ ! focus }
				onChooseContent={ onChooseContent }
				onRendererChange={ onRendererChange }
				onConfigure={ onConfigure }
				onDoubleClick={ ( event ) => {
					if ( ! event.target.closest( 'button' ) ) {
						onFocus();
					}
				} }
				onPointerDown={ ( event ) => {
					if ( event.target.closest( 'button' ) ) {
						return;
					}
					onSelect();
					if ( focus || event.pointerType === 'touch' ) {
						return;
					}
					event.currentTarget.setPointerCapture( event.pointerId );
					drag.current = { x: event.clientX, y: event.clientY };
				} }
				onPointerMove={ ( event ) => {
					if ( drag.current ) {
						setOffset( {
							x: Math.max(
								0,
								frame.x +
									( event.clientX - drag.current.x ) / scale
							),
							y: Math.max(
								0,
								frame.y +
									( event.clientY - drag.current.y ) / scale
							),
						} );
					}
				} }
				onPointerUp={ () => {
					if ( drag.current && offset ) {
						onMove( offset );
					}
					drag.current = null;
					setOffset( null );
				} }
				onPointerCancel={ () => {
					drag.current = null;
					setOffset( null );
				} }
			/>
			<FrameViewport
				style={ { height } }
				onPointerDown={ ( event ) => {
					if ( event.pointerType !== 'touch' ) {
						onSelect();
					}
				} }
			>
				<FrameRender
					bodyRef={ body }
					style={ {
						width: frame.width,
						height: frame.height,
						transform: `scale(${ scale })`,
					} }
				>
					{ previewContent }
				</FrameRender>
			</FrameViewport>
			{ matchesInstance && bounds && visible && (
				<PreviewSelection
					bounds={ bounds }
					label={
						instance.block
							? getBlockType( instance.block )?.title ||
								instance.block
							: targetName( [ 'elements', instance.element ] )
					}
				/>
			) }
			{ frame.renderer === 'frontend' &&
				visible &&
				status === 'updating' && (
					<PreviewUpdating>
						{ __( 'Updating…', 'pigment' ) }
					</PreviewUpdating>
				) }
		</PreviewCard>
	);
}
function BlockLayer( {
	block,
	path,
	frameId,
	selection,
	blockTypes,
	onInspect,
	expansion,
	onToggle,
} ) {
	const hasChildren = !! block.innerBlocks?.length && path.length < 12;
	const key = path.join( '/' );
	const expanded = !! expansion[ key ];
	const inFrame = selection.type === 'block' && selection.frameId === frameId;
	const active =
		inFrame &&
		sameBlockPath( selection.blockPath, path ) &&
		selection.blockName === block.name;
	const containsSelection =
		inFrame && ! expanded && isPathAncestor( path, selection.blockPath );
	const name =
		blockTypes.find( ( item ) => item.name === block.name )?.title ||
		block.name;
	const icons = {
		'core/heading': 'text',
		'core/paragraph': 'text',
		'core/image': 'image',
		'core/group': 'group',
		'core/columns': 'group',
		'core/column': 'group',
	};
	return (
		<LayerRow
			name={ name }
			icon={ icons[ block.name ] || 'block' }
			nativeIcon={ getBlockType( block.name )?.icon?.src }
			active={ active }
			containsSelection={ containsSelection }
			expanded={ expanded }
			onToggle={ hasChildren ? () => onToggle( key ) : undefined }
			onSelect={ () => onInspect( frameId, block.name, '', path ) }
		>
			{ hasChildren && expanded && (
				<BlockLayers
					blocks={ block.innerBlocks }
					parentPath={ path }
					expansion={ expansion }
					onToggle={ onToggle }
					frameId={ frameId }
					selection={ selection }
					blockTypes={ blockTypes }
					onInspect={ onInspect }
				/>
			) }
		</LayerRow>
	);
}
function BlockLayers( {
	blocks,
	parentPath = [],
	frameId,
	selection,
	blockTypes,
	onInspect,
	expansion,
	onToggle,
} ) {
	return blocks.map( ( block, index ) => (
		<BlockLayer
			key={ index + ':' + block.name }
			block={ block }
			path={ [ ...parentPath, index ] }
			expansion={ expansion }
			onToggle={ onToggle }
			frameId={ frameId }
			selection={ selection }
			blockTypes={ blockTypes }
			onInspect={ onInspect }
		/>
	) );
}
function FrameLayer( {
	frame,
	selection,
	data,
	home,
	blockTypes,
	onSelect,
	onInspect,
} ) {
	const [ expansion, setExpansion ] = useState( {} );
	const expanded = !! expansion[ '' ];
	const toggle = ( key ) =>
		setExpansion( ( current ) => ( {
			...current,
			[ key ]: ! current[ key ],
		} ) );
	const source = useFrameSource( frame, data, home );
	const active = selection.type === 'frame' && selection.frameId === frame.id;
	const hasChildren = source.blocks.length > 0;
	const containsSelection =
		selection.type === 'block' &&
		selection.frameId === frame.id &&
		( ! expanded || ! hasChildren || ! selection.blockPath?.length );
	return (
		<LayerRow
			name={ frame.name }
			icon="frame"
			kind="frame"
			active={ active }
			containsSelection={ containsSelection }
			expanded={ expanded }
			onToggle={ hasChildren ? () => toggle( '' ) : undefined }
			onSelect={ () => onSelect( frame.id ) }
		>
			{ hasChildren && expanded && (
				<BlockLayers
					blocks={ source.blocks }
					expansion={ expansion }
					onToggle={ toggle }
					frameId={ frame.id }
					selection={ selection }
					blockTypes={ blockTypes }
					onInspect={ onInspect }
				/>
			) }
		</LayerRow>
	);
}
export function FrameNavigator( {
	editor,
	bootstrap,
	blockTypes,
	selection,
	onRequest,
	onFrameSelect,
	onInspect,
} ) {
	const canvas = useSelect(
		( select ) => select( canvasStore ).getCanvas( editor.id ),
		[ editor.id ]
	);
	const { change } = useDispatch( canvasStore );
	const content = useContent();
	const data = useMemo(
		() => getContent( content ),
		[
			content.posts,
			content.pages,
			content.templates,
			content.parts,
			content.patterns,
			content.savedPatterns,
		]
	);
	const activate = ( id ) => {
		if ( id !== canvas?.active ) {
			change( editor.id, { type: 'select', id } );
		}
	};
	return (
		<FrameSection
			canAdd={ !! canvas && canvas.frames.length < MAX_FRAMES }
			onAdd={ () => onRequest( { type: 'add' } ) }
		>
			{ !! canvas?.frames.length && (
				<NavigationList>
					{ canvas?.frames.map( ( frame ) => (
						<FrameLayer
							key={ frame.id }
							frame={ frame }
							selection={ selection }
							data={ data }
							home={ bootstrap.home }
							blockTypes={ blockTypes }
							onSelect={ ( id ) => {
								activate( id );
								onFrameSelect( id );
							} }
							onInspect={ ( id, name, element, path ) => {
								activate( id );
								onInspect( id, name, element, path );
							} }
						/>
					) ) }
				</NavigationList>
			) }
			{ ! canvas?.frames.length && (
				<PanelMessage variant="layer">
					{ canvas
						? __( 'Add a preview frame to begin.', 'pigment' )
						: __( 'Loading frames…', 'pigment' ) }
				</PanelMessage>
			) }
		</FrameSection>
	);
}
export function FrameInspector( {
	editor,
	frameId: selectedId,
	blockTypes,
	schema,
	onRequest,
	onClear,
	onSelect,
} ) {
	const canvas = useSelect(
		( select ) => select( canvasStore ).getCanvas( editor.id ),
		[ editor.id ]
	);
	const { change } = useDispatch( canvasStore );
	const frame = canvas?.frames.find( ( item ) => item.id === selectedId );
	if ( ! frame ) {
		return (
			<PanelMessage variant="layer">
				{ __( 'Select or add a frame.', 'pigment' ) }
			</PanelMessage>
		);
	}
	const target = frame.previewState?.target || [];
	const block = target.includes( 'blocks' )
		? target[ target.indexOf( 'blocks' ) + 1 ]
		: '';
	const element = target.includes( 'elements' )
		? target[ target.indexOf( 'elements' ) + 1 ]
		: '';
	const nativeStates = element
		? schema?.elementStates?.[ element ] || []
		: schema?.blockStates?.[ block ] || [];
	const stateOptions = previewStates.filter(
		( state ) =>
			! state ||
			nativeStates.includes( state ) ||
			state === frame.previewState?.state
	);
	return (
		<FrameInspectorSection>
			<strong>{ frame.name }</strong>
			<PanelMessage>
				{
					sourceOptions.find(
						( item ) => item.value === frame.source
					)?.label
				}{ ' ' }
				· { frame.width } px ·{ ' ' }
				{ frame.renderer === 'editor' && frame.heightMode !== 'fixed'
					? __( 'Fit content', 'pigment' )
					: frame.height + ' px' }
			</PanelMessage>
			{ frame.previewState?.target.length > 0 && (
				<>
					<PanelMessage>
						{ targetName( frame.previewState.target, blockTypes ) }
					</PanelMessage>
					<SelectControl
						label={ __( 'Preview state', 'pigment' ) }
						value={ frame.previewState.state }
						options={ stateOptions.map( ( state ) => ( {
							value: state,
							label: state || __( 'Default', 'pigment' ),
						} ) ) }
						onChange={ ( state ) =>
							change( editor.id, {
								type: 'update',
								id: frame.id,
								patch: {
									previewState: {
										...frame.previewState,
										state,
									},
								},
							} )
						}
					/>
					<Button
						variant="tertiary"
						onClick={ () =>
							change( editor.id, {
								type: 'update',
								id: frame.id,
								patch: {
									previewState: normalizePreviewState(),
								},
							} )
						}
					>
						{ __( 'Clear preview state', 'pigment' ) }
					</Button>
				</>
			) }
			<Button
				variant="secondary"
				onClick={ () =>
					onRequest( { type: 'configure', id: frame.id } )
				}
			>
				{ __( 'Frame settings', 'pigment' ) }
			</Button>
			<Button
				variant="secondary"
				disabled={ frame.source === 'url' }
				onClick={ () => onRequest( { type: 'edit', id: frame.id } ) }
			>
				{ __( 'Edit blocks', 'pigment' ) }
			</Button>
			{ frame.renderer === 'frontend' && (
				<Button
					variant="secondary"
					onClick={ () =>
						onRequest( { type: 'refresh', id: frame.id } )
					}
				>
					{ __( 'Refresh preview', 'pigment' ) }
				</Button>
			) }
			<Button
				variant="secondary"
				disabled={ canvas.frames.length >= MAX_FRAMES }
				onClick={ () => {
					const id = createFrameId();
					change( editor.id, {
						type: 'add',
						frame: makeFrame( id, {
							...frame,
							id,
							...nextPosition( canvas.frames, frame.id ),
							name: frame.name + ' copy',
						} ),
					} );
					onSelect( id );
				} }
			>
				{ __( 'Duplicate frame', 'pigment' ) }
			</Button>
			<Button
				isDestructive
				variant="tertiary"
				onClick={ () => {
					change( editor.id, { type: 'remove', id: frame.id } );
					onClear();
				} }
			>
				{ __( 'Remove frame', 'pigment' ) }
			</Button>
			<PanelMessage>
				{ __(
					'Frame changes affect the preview only, not the published website.',
					'pigment'
				) }
			</PanelMessage>
		</FrameInspectorSection>
	);
}
// Centre the specimen on its stage without styling the button itself.
const buttonStage = [
	{
		css: '.is-root-container { display: grid; justify-items: center; }',
	},
];

function IsolatedBlockPreview( { item, selectors, width } ) {
	const root = useRef();
	usePreviewState(
		root,
		previewStateForTarget( item.target || [] ),
		selectors
	);
	if ( ! item.blocks?.length ) {
		return (
			<IsolateEmpty>
				{ __(
					'Preview unavailable. Styles remain editable.',
					'pigment'
				) }
			</IsolateEmpty>
		);
	}
	return (
		<div ref={ root }>
			<BlockPreview
				blocks={ item.blocks }
				viewportWidth={ width }
				additionalStyles={
					item.blocks.length === 1 &&
					item.blocks[ 0 ].name === 'core/button'
						? buttonStage
						: undefined
				}
			/>
		</div>
	);
}

export default function Canvas( {
	editor,
	bootstrap,
	resolved,
	blockTypes,
	selection,
	styleTarget,
	onStyleTarget,
	onInspect,
	onFrameSelect,
	onClear,
	request,
	onRequestHandled,
} ) {
	const { resolve } = useDispatch( store );
	const { change, retry } = useDispatch( canvasStore );
	const { canvas, status, error } = useSelect(
		( select ) => {
			const s = select( canvasStore );
			return {
				canvas: s.getCanvas( editor.id ),
				status: s.getStatus( editor.id ),
				error: s.getError( editor.id ),
			};
		},
		[ editor.id ]
	);
	const content = useContent();
	const data = useMemo(
		() => getContent( content ),
		[
			content.posts,
			content.pages,
			content.templates,
			content.parts,
			content.patterns,
			content.savedPatterns,
		]
	);
	const active = canvas?.frames.find(
		( frame ) => frame.id === canvas.active
	);
	const activeSource = useFrameSource(
		active || emptyFrame,
		data,
		bootstrap.home
	);
	const [ isolate, setIsolate ] = useState( false );
	const [ reloads, setReloads ] = useState( {} );
	const [ confirmReload, setConfirmReload ] = useState( false );
	const [ configuring, setConfiguring ] = useState( null );
	const [ editing, setEditing ] = useState( null );
	const stage = useRef();
	const pan = useRef();
	const [ reveal, setReveal ] = useState( null );
	const [ measurements, setMeasurements ] = useState( {} );
	const renderedFrames = useMemo(
		() =>
			( canvas?.frames || [] ).map( ( frame ) => ( {
				...frame,
				height: frameHeight( frame, measurements[ frame.id ] ),
			} ) ),
		[ canvas, measurements ]
	);
	const [ stageWidth, setStageWidth ] = useState( 700 );
	const zoom = canvas?.zoom;
	const [ updating, setUpdating ] = useState( false );
	const key = stableJSON( editor.document );
	useEffect( () => {
		const controller = new AbortController();
		const feedback = setTimeout( () => setUpdating( true ), 400 );
		const timer = setTimeout( async () => {
			try {
				await resolve( editor.document, key, controller.signal );
			} finally {
				clearTimeout( feedback );
				if ( ! controller.signal.aborted ) {
					setUpdating( false );
				}
			}
		}, 180 );
		return () => {
			clearTimeout( timer );
			clearTimeout( feedback );
			controller.abort();
		};
	}, [ key ] );
	useEffect( () => {
		if ( ! stage.current ) {
			return;
		}
		const observer = new window.ResizeObserver( ( [ entry ] ) =>
			setStageWidth( entry.contentRect.width )
		);
		observer.observe( stage.current );
		return () => observer.disconnect();
	}, [ !! canvas ] );
	const settings = useMemo(
		() => ( {
			...window.pigmentSettings,
			isPreviewMode: true,
			__unstableIsPreviewMode: true,
			__experimentalFeatures:
				resolved?.config?.settings || bootstrap.base.settings,
			styles: [
				...( window.pigmentSettings?.styles || [] ),
				{ css: resolved?.css || '' },
			],
		} ),
		[ resolved, bootstrap.base.settings ]
	);
	useEffect( () => {
		if ( ! request || ! canvas ) {
			return;
		}
		if ( request.type === 'add' && canvas.frames.length < MAX_FRAMES ) {
			setConfiguring( {
				add: true,
				generateName: ! request.patch?.name,
				frame: makeFrame( createFrameId(), {
					...nextPosition( canvas.frames, canvas.active ),
					width: 1200,
					...request.patch,
				} ),
			} );
		} else if ( request.type === 'reveal' ) {
			setIsolate( false );
			setReveal( { id: request.id } );
		} else if ( request.id === active?.id ) {
			if ( request.type === 'configure' ) {
				setConfiguring( { frame: active, add: false } );
			}
			if (
				request.type === 'edit' &&
				! activeSource.missing &&
				active.source !== 'url'
			) {
				setEditing( { frame: active, blocks: activeSource.blocks } );
			}
			if ( request.type === 'refresh' ) {
				setReloads( ( current ) => ( {
					...current,
					[ active.id ]: ( current[ active.id ] || 0 ) + 1,
				} ) );
			}
		}
		onRequestHandled();
	}, [ request, !! canvas ] );
	useEffect( () => {
		if ( ! reveal || ! canvas || ! stage.current ) {
			return;
		}
		const frame = renderedFrames.find( ( item ) => item.id === reveal.id );
		if ( ! frame ) {
			setReveal( null );
			return;
		}
		const view = stage.current;
		if ( canvas.mode === 'focus' ) {
			view.scrollTo( 0, 0 );
		} else {
			const scale = zoom / 100;
			view.scrollTo( {
				left: Math.max(
					0,
					( frame.x + frame.width / 2 ) * scale - view.clientWidth / 2
				),
				top: Math.max(
					0,
					( frame.y + frame.height / 2 ) * scale -
						view.clientHeight / 2
				),
				behavior: 'instant',
			} );
		}
		setReveal( null );
	}, [ reveal, canvas, renderedFrames, zoom ] );
	if ( ! canvas ) {
		return (
			<CanvasSurface loading>
				{ error ? (
					<>
						<Notice status="error">{ error }</Notice>
						<Button onClick={ () => retry( editor.id ) }>
							Retry
						</Button>
					</>
				) : (
					<Spinner />
				) }
			</CanvasSurface>
		);
	}
	const dispatch = ( action ) => change( editor.id, action );
	const focus = ! isolate && canvas.mode === 'focus';
	const transientState = previewStateForTarget( styleTarget );
	const selectors = bootstrap.schema?.previewSelectors;
	const scope = viewportScope( styleTarget || [] );
	const viewportQuery = ( resolved?.viewportMediaQueries ??
		bootstrap.schema?.viewportMediaQueries )?.[ scope ];
	// Zero lets BlockPreview measure the card and render at native scale.
	const isolateWidth = viewportQuery
		? responsivePreviewWidth(
				viewportQuery,
				scope === '@mobile' ? 390 : 768
			)
		: 0;
	const scale = focus
		? Math.min(
				1,
				Math.max( 0.1, ( stageWidth - 32 ) / ( active?.width || 768 ) )
			)
		: zoom / 100;
	const newFrame = () =>
		setConfiguring( {
			add: true,
			generateName: true,
			frame: makeFrame( createFrameId(), {
				...nextPosition( canvas.frames, canvas.active ),
				width: 1200,
			} ),
		} );
	const update = ( id, patch ) => dispatch( { type: 'update', id, patch } );
	const bounds = {
		width: Math.max(
			stageWidth,
			...canvas.frames.map(
				( frame ) => ( frame.x + frame.width + 100 ) * scale
			)
		),
		height: Math.max(
			600,
			...renderedFrames.map(
				( frame ) => ( frame.y + frame.height + 160 ) * scale
			)
		),
	};
	const selectFrame = ( id ) => {
		if ( id !== canvas.active ) {
			dispatch( { type: 'select', id } );
		}
		onFrameSelect( id );
	};
	const fit = ( selectedOnly = false ) => {
		setIsolate( false );
		if ( ! stage.current ) {
			return;
		}
		const frames =
			selectedOnly && active
				? renderedFrames.filter( ( frame ) => frame.id === active.id )
				: renderedFrames;
		if ( ! frames.length ) {
			return;
		}
		dispatch( { type: 'mode', mode: 'canvas' } );
		dispatch( {
			type: 'zoom',
			zoom: fitViewport( frames, stage.current ),
		} );
		if ( frames.length === 1 ) {
			setReveal( { id: frames[ 0 ].id } );
		} else {
			stage.current.scrollTo( 0, 0 );
		}
	};
	const activeIndex = canvas.frames.findIndex(
		( frame ) => frame.id === canvas.active
	);
	const cycleFrame = ( direction ) => {
		const count = canvas.frames.length;
		if ( count < 2 ) {
			return;
		}
		const frame =
			canvas.frames[ ( activeIndex + direction + count ) % count ];
		selectFrame( frame.id );
		setReveal( { id: frame.id } );
	};
	const shortcuts = ( event ) => {
		if (
			event.target !== event.currentTarget ||
			event.altKey ||
			event.ctrlKey ||
			event.metaKey
		) {
			return;
		}
		if ( event.shiftKey && event.code === 'Digit1' ) {
			event.preventDefault();
			fit();
		} else if ( event.shiftKey && event.code === 'Digit2' && active ) {
			event.preventDefault();
			fit( true );
		} else if ( event.key === 'Escape' ) {
			event.preventDefault();
			onClear();
		} else if (
			! focus &&
			! isolate &&
			[ '+', '=', '-' ].includes( event.key )
		) {
			event.preventDefault();
			dispatch( {
				type: 'zoom',
				zoom: zoom + ( event.key === '-' ? -10 : 10 ),
			} );
		}
	};
	return (
		<CanvasSurface
			as="section"
			aria-label={ __( 'Design canvas', 'pigment' ) }
			updating={ isolate && updating }
		>
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ status === 'load-error'
						? __(
								'The saved canvas must be reloaded. Temporary changes will not be saved; reloading discards them.',
								'pigment'
							)
						: __(
								'Canvas changes could not be saved.',
								'pigment'
							) }{ ' ' }
					{ error }{ ' ' }
					<Button
						variant="secondary"
						onClick={ () => {
							if ( status === 'load-error' ) {
								setConfirmReload( true );
							} else {
								retry( editor.id );
							}
						} }
					>
						{ status === 'load-error'
							? __( 'Reload saved canvas', 'pigment' )
							: __( 'Retry save', 'pigment' ) }
					</Button>
				</Notice>
			) }

			{ /* The named canvas region supports focus, keyboard shortcuts and pointer panning. */ }
			<CanvasStage
				stageRef={ stage }
				tabIndex={ 0 }
				role="region"
				aria-label={ __( 'Preview board', 'pigment' ) }
				onKeyDown={ shortcuts }
				mode={ isolate ? 'isolate' : canvas.mode }
				onPointerDown={ ( event ) => {
					if ( isolate || event.pointerType === 'touch' ) {
						return;
					}
					if (
						event.target.closest(
							'.pigment-preview-card, button, input, select'
						)
					) {
						return;
					}
					event.currentTarget.focus( { preventScroll: true } );
					onClear();
					if ( focus ) {
						return;
					}
					pan.current = {
						x: event.clientX,
						y: event.clientY,
						left: stage.current.scrollLeft,
						top: stage.current.scrollTop,
					};
					event.currentTarget.setPointerCapture( event.pointerId );
				} }
				onPointerMove={ ( event ) => {
					if ( pan.current ) {
						stage.current.scrollLeft =
							pan.current.left + pan.current.x - event.clientX;
						stage.current.scrollTop =
							pan.current.top + pan.current.y - event.clientY;
					}
				} }
				onPointerUp={ () => {
					pan.current = null;
				} }
				onPointerCancel={ () => {
					pan.current = null;
				} }
			>
				{ ! isolate && ! canvas.frames.length && (
					<EmptyCanvas>
						<h2>{ __( 'Start with a frame', 'pigment' ) }</h2>
						<p>
							{ __(
								'Choose blocks, a pattern or an existing page.',
								'pigment'
							) }
						</p>
						<Button variant="primary" onClick={ newFrame }>
							Add frame
						</Button>
					</EmptyCanvas>
				) }
				<SlotFillProvider>
					<BlockEditorProvider
						value={ emptyArray }
						settings={ settings }
						onInput={ noop }
						onChange={ noop }
					>
						{ isolate ? (
							<Isolate
								selection={ selection }
								target={ styleTarget }
								schema={ bootstrap.schema }
								blocks={ blockTypes }
								base={ bootstrap.base }
								document={ editor.document }
								onSelect={ onStyleTarget }
								onAdd={
									canvas.frames.length < MAX_FRAMES
										? ( item ) =>
												setConfiguring( {
													add: true,
													frame: makeFrame(
														createFrameId(),
														{
															...nextPosition(
																canvas.frames,
																canvas.active
															),
															name: item.label,
															...( viewportQuery
																? {
																		width: isolateWidth,
																	}
																: {} ),
															previewState:
																item.previewState,
															source: 'composition',
															markup: serialize(
																item.blocks
															),
														}
													),
												} )
										: undefined
								}
								renderPreview={ ( item ) => (
									<IsolatedBlockPreview
										item={ item }
										selectors={ selectors }
										width={ isolateWidth }
									/>
								) }
							/>
						) : (
							<CanvasBoard
								focus={ focus }
								style={ focus ? {} : bounds }
							>
								{ ( focus
									? renderedFrames.filter(
											( frame ) =>
												frame.id === canvas.active
										)
									: renderedFrames
								).map( ( frame ) => (
									<PreviewFrame
										key={ frame.id }
										frame={ frame }
										selection={ selection }
										selected={
											selection.frameId === frame.id
										}
										focus={ focus }
										scale={ scale }
										data={ data }
										home={ bootstrap.home }
										document={ editor.document }
										reload={ reloads[ frame.id ] || 0 }
										selectors={ selectors }
										previewState={
											transientState.state &&
											frame.id ===
												( selection.frameId ||
													canvas.active )
												? transientState
												: frame.previewState
										}
										onSelect={ () =>
											selectFrame( frame.id )
										}
										onInspect={ onInspect }
										onChooseContent={ () => {
											selectFrame( frame.id );
											setConfiguring( {
												frame: canvas.frames.find(
													( item ) =>
														item.id === frame.id
												),
												add: false,
												contentOnly: true,
											} );
										} }
										onRendererChange={ ( renderer ) => {
											selectFrame( frame.id );
											update( frame.id, { renderer } );
										} }
										onConfigure={ () => {
											selectFrame( frame.id );
											setConfiguring( {
												frame: canvas.frames.find(
													( item ) =>
														item.id === frame.id
												),
												add: false,
											} );
										} }
										onMove={ ( patch ) =>
											update( frame.id, patch )
										}
										onMeasure={ ( height ) => {
											if (
												frame.heightMode === 'fixed'
											) {
												return;
											}
											setMeasurements( ( previous ) => {
												const old =
													previous[ frame.id ];
												if (
													old?.width ===
														frame.width &&
													old.height === height
												) {
													return previous;
												}
												return {
													...previous,
													[ frame.id ]: {
														width: frame.width,
														height,
													},
												};
											} );
										} }
										onFocus={ () => {
											selectFrame( frame.id );
											dispatch( {
												type: 'mode',
												mode: 'focus',
											} );
										} }
									/>
								) ) }
							</CanvasBoard>
						) }
					</BlockEditorProvider>
				</SlotFillProvider>
			</CanvasStage>
			<CanvasToolbar
				focus={ focus }
				isolate={ isolate }
				canIsolate
				frameIndex={ activeIndex }
				frameCount={ canvas.frames.length }
				onCycleFrame={ cycleFrame }
				zoom={ zoom }
				hasSelection={ !! active }
				onModeChange={ ( mode ) => {
					setIsolate( mode === 'isolate' );
					if ( mode !== 'isolate' ) {
						dispatch( { type: 'mode', mode } );
					}
					stage.current?.scrollTo( 0, 0 );
				} }
				onZoomChange={ ( nextZoom ) =>
					dispatch( { type: 'zoom', zoom: nextZoom } )
				}
				onFit={ fit }
			/>
			{ confirmReload && (
				<Modal
					title={ __( 'Reload saved canvas?', 'pigment' ) }
					onRequestClose={ () => setConfirmReload( false ) }
				>
					<p>
						{ __(
							'Temporary frame changes will be discarded.',
							'pigment'
						) }
					</p>
					<Button
						variant="secondary"
						onClick={ () => setConfirmReload( false ) }
					>
						{ __( 'Cancel', 'pigment' ) }
					</Button>{ ' ' }
					<Button
						variant="primary"
						onClick={ () => {
							setConfirmReload( false );
							retry( editor.id );
						} }
					>
						{ __( 'Reload saved canvas', 'pigment' ) }
					</Button>
				</Modal>
			) }
			{ configuring && (
				<FrameSettings
					adding={ configuring.add }
					contentOnly={ configuring.contentOnly }
					generateName={ !! configuring.generateName }
					frame={ configuring.frame }
					data={ data }
					blockTypes={ blockTypes }
					home={ bootstrap.home }
					onClose={ () => setConfiguring( null ) }
					onApply={ ( frame ) => {
						if ( configuring.add ) {
							setIsolate( false );
							dispatch( { type: 'add', frame } );
							setReveal( { id: frame.id } );
							onFrameSelect( frame.id );
						} else if ( configuring.contentOnly ) {
							const {
								name,
								source,
								record,
								block,
								url,
								renderer,
							} = frame;
							update( frame.id, {
								name,
								source,
								record,
								block,
								url,
								renderer,
							} );
						} else {
							update( frame.id, frame );
						}
						setConfiguring( null );
					} }
				/>
			) }
			{ editing && (
				<CompositionEditor
					initial={ editing.blocks }
					settings={ settings }
					onClose={ () => setEditing( null ) }
					onApply={ ( markup ) => {
						update( editing.frame.id, {
							source: 'composition',
							markup,
						} );
						onFrameSelect( editing.frame.id );
						setEditing( null );
					} }
				/>
			) }
		</CanvasSurface>
	);
}

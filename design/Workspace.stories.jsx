import { AppShell } from '../src/ui/app-shell';
import { CanvasSurface, CanvasStage, CanvasBoard, IsolateEmpty } from '../src/ui/canvas-surface';
import { PreviewCard, FrameViewport, PreviewSelection } from '../src/ui/preview-surface';
import { useEffect, useRef, useState } from '@wordpress/element';
import Inspector, { DesignOverview } from '../src/inspector';
import StyleTargetNavigation from '../src/style-target-navigation';
import { SpecimenLayout } from '../src/isolate';
import { blockStyleGroups } from '../src/style-targets';
import { defaultDraftName, editDocument, designChanges } from '../src/document';
import { FrameSettings } from '../src/ui/frame-settings';
import { fitViewport } from '../src/canvas-view';
import { compatiblePreviewTarget, inspectorContext } from '../src/selection';
import { ScopeOptions, StyleSelectionHeading } from '../src/ui/style-selection';
import { ChangeReview, DesignHeader, PublicationDialog, DesignSystemNavigation, InspectorHeading, InspectorTabs, NavigationRow, LayerRow, FrameSection, NavigationList, SidebarToggles, MobileTabs, useMobileWorkspaceTabs, WorkspaceLayout, FrameHeader, CanvasToolbar } from '../src/ui';

export default { title: 'Workspace/Reference layouts', id: 'patterns-workspace' };

const base = { version: 3, settings: { color: { palette: { default: [ { slug: 'core-black', name: 'Core black', color: '#000000' } ], blocks: [ { slug: 'block-blue', name: 'Block blue', color: '#2255cc' } ], theme: [ { slug: 'ink', name: 'Ink', color: '#20252c' }, { slug: 'paper', name: 'Paper', color: '#faf8f1' }, { slug: 'moss', name: 'Moss', color: '#44644a' }, { slug: 'clay', name: 'Clay', color: '#bd7757' }, { slug: 'sky', name: 'Sky', color: '#b3ceda' }, { slug: 'sand', name: 'Sand', color: '#dec9a3' } ] } }, typography: { fontSizes: { theme: [ { slug: 'small', name: 'Small', size: '14px' }, { slug: 'large', name: 'Large', size: '32px' } ] } } }, styles: { typography: { fontSize: '16px', lineHeight: '1.6' }, color: { text: '#20252c', background: '#fff' } } };
const initial = { version: 3, settings: {}, styles: {} };

function TokenInspector( { mode = 'tokens', selectionTitle, target = [], onModeChange, panelExpansion, setPanelExpansion, document: providedDocument, onChange, onNavigate } ) {
	const [ localDocument, setDocument ] = useState( initial );
	const document = providedDocument ?? localDocument;
	return <><InspectorHeading title={ selectionTitle || ( mode === 'tokens' ? 'Tokens' : 'Global' ) } description={ selectionTitle ? 'Site-wide styles' : undefined } />{ onModeChange && mode !== 'tokens' && <InspectorTabs mode={ mode } onChange={ onModeChange } /> }<Inspector key={ mode } onNavigate={ onNavigate } blocks={ [] } panelExpansion={ panelExpansion } setPanelExpansion={ setPanelExpansion } mode={ mode } target={ target } document={ document } base={ base } effective={ base } changes={ designChanges( { document, savedDocument: initial } ) } onChange={ onChange ?? ( ( path, next ) => setDocument( ( previous ) => editDocument( previous, path, next ) ) ) } /></>;
}

const fixtureLayers = [
	{ name: 'Home · desktop', children: [ { name: 'Header', icon: 'group', children: [ { name: 'Site title', icon: 'text' }, { name: 'Navigation', icon: 'block' } ] }, { name: 'Hero', icon: 'group', children: [ { name: 'Heading', icon: 'text' }, { name: 'Paragraph', icon: 'text' }, { name: 'Cover image', icon: 'image' } ] }, { name: 'Footer', icon: 'group' } ] },
	{ name: 'Home · mobile', children: [] },
];

function FixtureLayer( { item, selection, onSelect, parent = '', frame = false, expansion, onToggle } ) {
	const id = parent ? parent + '/' + item.name : item.name;
	const expanded = !! expansion[ id ];
	const hasChildren = !! item.children?.length;
	return <LayerRow kind={ frame ? 'frame' : 'block' } icon={ frame ? 'frame' : item.icon } name={ item.name } active={ selection.type === id } containsSelection={ selection.type.startsWith( id + '/' ) && ( ! expanded || ! hasChildren ) } expanded={ expanded } onToggle={ hasChildren ? () => onToggle( id ) : undefined } onSelect={ () => onSelect( { type: id } ) }>{ hasChildren && expanded && item.children.map( ( child ) => <FixtureLayer key={ child.name } item={ child } parent={ id } expansion={ expansion } onToggle={ onToggle } selection={ selection } onSelect={ onSelect } /> ) }</LayerRow>;
}

function Navigation( { selection, onSelect } ) {
	const [ expansion, setExpansion ] = useState( {} );
	const toggle = ( id ) => setExpansion( ( current ) => ( { ...current, [ id ]: ! current[ id ] } ) );
	return <><DesignSystemNavigation selection={ selection } onSelect={ onSelect } /><FrameSection canAdd={ false }><NavigationList>{ fixtureLayers.map( ( item ) => <FixtureLayer key={ item.name } item={ item } frame expansion={ expansion } onToggle={ toggle } selection={ selection } onSelect={ onSelect } /> ) }</NavigationList></FrameSection></>;
}

export const NavigationPanel = { render: function Render() {
	const [ selection, setSelection ] = useState( { type: 'tokens' } );
	return <div className="pigment-story-demo"><div className="pigment-story-panel pigment-left"><Navigation selection={ selection } onSelect={ setSelection } /></div></div>;
} };
export const DesignTokens = { render: () => <div className="pigment-story-demo"><div className="pigment-story-panel pigment-inspector"><TokenInspector /></div></div> };
export const Properties = { render: function Render() { const [ mode, setMode ] = useState( 'styles' ); return <div className="pigment-story-demo"><div className="pigment-story-panel pigment-inspector"><TokenInspector mode={ mode } onModeChange={ setMode } /></div></div>; } };

const fixtureFrameData = { posts: [ { id: 'page:1', title: 'Field notes' }, { id: 'page:2', title: 'About' } ], templates: [], parts: [], patterns: [] };
const fixtureFrames = [
	{ name: 'Home · desktop', x: 40, y: 40, width: 480, height: 385, renderer: 'editor', source: 'style-book', heightMode: 'auto' },
	{ name: 'Home · mobile', x: 555, y: 40, width: 240, height: 450, renderer: 'frontend', source: 'url', heightMode: 'fixed', url: 'https://example.test/' },
];

function CanvasFixture( { selection, onSelect, initialZoom = 100 } ) {
	const [ frames, setFrames ] = useState( fixtureFrames );
	const [ zoom, setZoom ] = useState( initialZoom );
	const [ mode, setMode ] = useState( 'focus' );
	const [ editing, setEditing ] = useState( null );
	const [ contentOnly, setContentOnly ] = useState( false );
	const stage = useRef();
	const [ stageWidth, setStageWidth ] = useState( 700 );
	useEffect( () => {
		const observer = new ResizeObserver( ( [ entry ] ) => setStageWidth( entry.contentRect.width ) );
		observer.observe( stage.current );
		return () => observer.disconnect();
	}, [] );
	const selected = frames.find( ( frame ) => frame.name === selection.type || selection.type.startsWith( frame.name + '/' ) ) || frames[ 0 ];
	const frameIndex = frames.indexOf( selected );
	const scale = mode === 'focus' ? Math.min( 1, Math.max( 0.1, ( stageWidth - 32 ) / selected.width ) ) : zoom / 100;
	const bounds = {
		width: Math.max( stageWidth, ...frames.map( ( frame ) => ( frame.x + frame.width + 100 ) * scale ) ),
		height: Math.max( 600, ...frames.map( ( frame ) => ( frame.y + frame.height + 160 ) * scale ) ),
	};
	return (
		<CanvasSurface>
			<CanvasStage stageRef={ stage } mode={ mode }>
				<CanvasBoard focus={ mode === 'focus' } style={ mode === 'focus' ? {} : bounds }>
					{ ( mode === 'focus' ? [ selected ] : frames ).map( ( frame ) => (
						<PreviewCard key={ frame.name } selected={ selection.type === frame.name } style={ { ...( mode === 'focus' ? {} : { position: 'absolute', top: frame.y * scale, left: frame.x * scale } ), width: frame.width * scale } }>
							<FrameHeader frame={ frame } draggable={ mode === 'canvas' } onPointerDown={ ( event ) => { if ( ! event.target.closest( 'button' ) ) { onSelect( { type: frame.name } ); } } } onChooseContent={ () => { onSelect( { type: frame.name } ); setContentOnly( true ); setEditing( frame.name ); } } onRendererChange={ ( renderer ) => { onSelect( { type: frame.name } ); setFrames( ( current ) => current.map( ( item ) => item.name === frame.name ? { ...item, renderer } : item ) ); } } onConfigure={ () => { setContentOnly( false ); setEditing( frame.name ); } } />
							<FrameViewport style={ { height: frame.height * scale } } onClick={ () => onSelect( { type: frame.name } ) }>
								<div className="pigment-story-page" style={ { width: frame.width, height: frame.height, transform: 'scale(' + scale + ')', transformOrigin: 'top left', background: '#faf8f1', color: '#20252c' } }>
									<span>Field notes / Issue 01</span><h2 onClick={ ( event ) => { if ( frame.name === fixtureFrames[ 0 ].name ) { event.stopPropagation(); onSelect( { type: frame.name + '/Hero/Heading' } ); } } }>Make room for what matters.</h2><p>Thoughtful spaces, good materials and everyday rituals.</p><div style={ { height: 150, background: '#44644a', marginTop: 24 } } />
								</div>
							</FrameViewport>
							{ selection.type === frame.name + '/Hero/Heading' && <PreviewSelection bounds={ { left: 24 * scale, top: 94 * scale + 38, width: ( frame.width - 48 ) * scale, height: 52 * scale } } label="Heading" /> }
						</PreviewCard>
					) ) }
				</CanvasBoard>
			</CanvasStage>
			<CanvasToolbar focus={ mode === 'focus' } frameIndex={ frameIndex } frameCount={ frames.length } onCycleFrame={ ( direction ) => { onSelect( { type: frames[ ( frameIndex + direction + frames.length ) % frames.length ].name } ); stage.current.scrollTo( 0, 0 ); } } zoom={ zoom } hasSelection={ !! frames.find( ( frame ) => frame.name === selection.type ) } onModeChange={ setMode } onZoomChange={ setZoom } onFit={ ( onlySelection ) => { setMode( 'canvas' ); setZoom( fitViewport( onlySelection ? [ selected ] : frames, stage.current ) ); } } />
			{ editing && <FrameSettings contentOnly={ contentOnly } frame={ frames.find( ( frame ) => frame.name === editing ) } data={ fixtureFrameData } blockTypes={ [] } home="https://example.test/" onClose={ () => setEditing( null ) } onApply={ ( next ) => { setFrames( ( current ) => current.map( ( frame ) => frame.name === editing ? next : frame ) ); if ( next.name !== editing ) { onSelect( { type: next.name } ); } setEditing( null ); } } /> }
		</CanvasSurface>
	);
}

export const CanvasTools = { render: function Render() {
	const [ selection, setSelection ] = useState( { type: 'Home · desktop' } );
	return <AppShell className="pigment-story-layout"><CanvasFixture selection={ selection } onSelect={ setSelection } /></AppShell>;
} };

function WorkspaceDemo( { initialSelection = 'tokens', initialZoom = 80, initialPanels = {} } ) {
	const [ selection, setSelection ] = useState( { type: initialSelection } );
	const [ blockTab, setBlockTab ] = useState( 'styles' );
	const [ panelExpansion, setPanelExpansion ] = useState( initialPanels );
	const [ document, setDocument ] = useState( initial );
	const change = ( path, next ) => setDocument( ( previous ) => editDocument( previous, path, next ) );
	const overviewSelect = ( next, path ) => {
		if ( path ) { setPanelExpansion( ( previous ) => ( { ...previous, [ 'tokens:' + path.join( '/' ) ]: true } ) ); }
		choose( next );
	};
	const [ leftCollapsed, setLeft ] = useState( false );
	const [ rightCollapsed, setRight ] = useState( false );
	const [ mobile, setMobile ] = useState( 'canvas' );
	const [ live, setLive ] = useState( { id: 1, name: 'Editorial design', status: 'live' } );
	const [ draft, setDraft ] = useState( { id: 2, name: 'Editorial refresh', status: 'draft' } );
	const [ designId, setDesignId ] = useState( 2 );
	const [ newDesign, setNewDesign ] = useState( null );
	const [ publication, setPublication ] = useState( false );
	const design = designId === 0 ? newDesign : designId === live.id ? live : draft;
	const newFrom = ( name, themeStyleKey = null ) => { setNewDesign( { id: 0, name, status: 'draft', themeStyleKey } ); setDesignId( 0 ); };
	const choose = ( next, revealInspector = true ) => { if ( next.type !== selection.type ) { setBlockTab( 'styles' ); } setSelection( next ); if ( revealInspector ) { setRight( false ); setMobile( 'inspector' ); } };
	const mobileTabs = useMobileWorkspaceTabs( { panel: mobile, setPanel: setMobile, selection, onSelect: ( next ) => choose( next, false ), designId } );
	return <AppShell className="pigment-story-layout"><DesignHeader themeName="Twenty Twenty-Five" design={ design } live={ live } drafts={ [ draft ] } themeStyles={ [ { key: 'default', name: 'Theme defaults' }, { key: 'evening', name: 'Evening' }, { key: 'morning', name: 'Morning' } ] } onThemeStyle={ ( record ) => newFrom( record.name, record.key ) } sidebars={ <SidebarToggles leftCollapsed={ leftCollapsed } rightCollapsed={ rightCollapsed } onToggleLeft={ () => setLeft( ! leftCollapsed ) } onToggleRight={ () => setRight( ! rightCollapsed ) } /> } onSwitch={ ( id ) => setDesignId( Number( id ) ) } onRename={ ( name ) => designId === 0 ? setNewDesign( { ...newDesign, name } ) : designId === live.id ? setLive( { ...live, name } ) : setDraft( { ...draft, name } ) } onNew={ () => newFrom( defaultDraftName( [ live, draft ], 'Design' ) ) } onDuplicate={ () => newFrom( design.name + ' copy' ) } onPublish={ () => setPublication( true ) } />{ publication && <PublicationDialog design={ design } live={ live } onClose={ () => setPublication( false ) } onPublish={ () => { setLive( { ...draft, status: 'live' } ); setDraft( { ...live, status: 'draft' } ); setPublication( false ); } } /> }<MobileTabs { ...mobileTabs } /><WorkspaceLayout leftCollapsed={ leftCollapsed } rightCollapsed={ rightCollapsed } mobilePanel={ mobile } onMobilePanelChange={ setMobile } left={ <Navigation selection={ selection } onSelect={ ( next ) => choose( next, ! fixtureFrames.some( ( frame ) => next.type === frame.name || next.type.startsWith( frame.name + '/' ) ) ) } /> } canvas={ <CanvasFixture selection={ selection } onSelect={ ( next ) => choose( next, false ) } initialZoom={ initialZoom } /> } inspector={ selection.type === 'canvas' ? <DesignOverview base={ base } document={ document } onChange={ change } onSelect={ overviewSelect } changes={ designChanges( { document, savedDocument: initial } ) } /> : selection.type === 'tokens' || selection.type === 'global-styles' || selection.type === 'global-settings' || selection.type.includes( '/' ) ? <TokenInspector key={ selection.type.startsWith( 'global-' ) ? 'global' : selection.type } document={ document } onChange={ change } panelExpansion={ panelExpansion } setPanelExpansion={ setPanelExpansion } onModeChange={ selection.type.includes( '/' ) ? setBlockTab : ( next ) => choose( { type: 'global-' + next } ) } mode={ selection.type === 'tokens' ? 'tokens' : selection.type === 'global-settings' ? 'settings' : selection.type.includes( '/' ) ? blockTab : 'styles' } selectionTitle={ selection.type.includes( '/' ) ? selection.type.split( '/' ).at( -1 ) : undefined } target={ selection.type.includes( '/' ) ? [ 'blocks', selection.type.endsWith( '/Heading' ) ? 'core/heading' : 'core/group' ] : [] } /> : <InspectorHeading title={ selection.type } description="Preview fixture" /> } /></AppShell>;
}
export const Desktop = { render: () => <WorkspaceDemo /> };
export const Mobile = { render: () => <WorkspaceDemo /> };


export const StudioProperties = { render: () => <WorkspaceDemo initialSelection="global-styles" /> };

export const ExpandedInspector = { render: () => <WorkspaceDemo initialSelection="global-styles" initialPanels={ { 'styles:color': true, 'styles:typography': true } } /> };

export const GlobalSettings = { render: () => <WorkspaceDemo initialSelection="global-settings" /> };

export const IsolateTools = { render: function Render() {
	const [ mode, setMode ] = useState( 'isolate' );
	const [ selection, setSelection ] = useState( { type: 'style-target', target: [ 'elements', 'button' ] } );
	const [ added, setAdded ] = useState( 0 );
	const target = selection.target;
	const element = target[ target.indexOf( 'elements' ) + 1 ];
	const fixtureBlocks = [ { name: 'core/button', title: 'Button', styles: [ { name: 'fill', label: 'Fill', isDefault: true }, { name: 'outline', label: 'Outline' } ] } ];
	const scopes = target[ 0 ] === 'blocks' ? blockStyleGroups( target[ 1 ], fixtureBlocks, {}, base, initial ) : [ { title: element === 'link' ? 'Link' : 'Button', target: target.filter( ( part ) => ! part.startsWith( ':' ) ) } ];
	const groups = scopes.map( ( scope ) => ( { title: scope.title, items: [ '', ':hover', ':focus' ].map( ( state ) => ( { label: state ? state.slice( 1 ) : 'Default', target: [ ...scope.target, ...( state ? [ state ] : [] ) ], state, blocks: [ {} ] } ) ) } ) );
	return <AppShell className="pigment-story-layout"><WorkspaceLayout left={ <StyleTargetNavigation blocks={ [ { name: 'core/button', title: 'Button', icon: { src: <svg viewBox="0 0 24 24"><rect x="4" y="8" width="16" height="8" rx="2" /></svg> }, styles: [ { name: 'outline' } ] }, { name: 'core/paragraph', title: 'Paragraph' } ] } schema={ { elements: [ 'button', 'link', 'heading', 'h2' ] } } base={ base } document={ initial } selection={ selection } onSelect={ setSelection } /> } canvas={ <CanvasSurface><CanvasStage mode={ mode }>{ mode === 'isolate' ? <SpecimenLayout groups={ groups } target={ target } onSelect={ ( next ) => setSelection( { type: 'style-target', target: next } ) } renderPreview={ ( item ) => <div style={ { padding: 24, background: '#faf8f1', color: '#20252c' } }><span style={ { display: 'inline-block', padding: 8, border: item.state === ':focus' ? '3px solid #44644a' : '1px solid #20252c', background: item.state === ':hover' ? '#44644a' : '#faf8f1', color: item.state === ':hover' ? '#fff' : '#20252c' } }>Sample { element || 'block' }</span></div> } onAdd={ () => setAdded( ( count ) => count + 1 ) } /> : <IsolateEmpty>Saved frames: { 2 + added }</IsolateEmpty> }</CanvasStage><CanvasToolbar focus={ mode === 'focus' } isolate={ mode === 'isolate' } canIsolate zoom={ 80 } onModeChange={ setMode } onZoomChange={ () => {} } onFit={ () => setMode( 'canvas' ) } /></CanvasSurface> } inspector={ <InspectorHeading title={ target.join( ' / ' ) } description="Style target fixture" /> } /></AppShell>;
} };

export const UnsavedChanges = { render: function Render() {
	const saved = { ...initial, styles: { typography: { fontSize: '18px' } } };
	const [ document, setDocument ] = useState( { ...saved, styles: { typography: { fontSize: '24px' } } } );
	const [ review, setReview ] = useState( false );
	const changes = designChanges( { document, savedDocument: saved, name: 'Draft', savedName: 'Draft' } );
	const restore = ( path ) => setDocument( ( previous ) => editDocument( previous, path, '18px' ) );
	return <div className="pigment-story-demo"><div className="pigment-story-panel pigment-inspector"><button type="button" onClick={ () => setReview( true ) }>Review changes ({ changes.length })</button><Inspector mode="styles" target={ [] } document={ document } savedDocument={ saved } base={ base } effective={ base } changes={ changes } onRestore={ restore } onChange={ ( path, next ) => setDocument( ( previous ) => editDocument( previous, path, next ) ) } />{ review && <ChangeReview changes={ changes } onRestore={ restore } onClose={ () => setReview( false ) } /> }</div></div>;
} };

export const PublicationChanges = { render: function Render() {
	const [ open, setOpen ] = useState( true );
	const published = { version: 3, settings: { color: { palette: [ { slug: 'primary', name: 'Primary', color: '#222222' } ] } }, styles: { color: { text: '#222222' }, typography: { fontSize: '16px' } } };
	const candidate = { ...published, settings: { color: { palette: [ { slug: 'primary', name: 'Primary', color: '#3030e8' } ] } }, styles: { typography: { fontSize: '18px' }, blocks: { 'core/button': { color: { background: 'var:preset|color|primary' } } } } };
	return <div className="pigment-story-demo"><button type="button" onClick={ () => setOpen( true ) }>Review publication</button>{ open && <PublicationDialog live={ { name: 'Published', document: JSON.stringify( published ) } } design={ { name: 'New design', savedDocument: candidate } } onClose={ () => setOpen( false ) } onPublish={ () => setOpen( false ) } /> }</div>;
} };

export const DesignOverviewPanel = { render: () => <WorkspaceDemo initialSelection="canvas" /> };

export const PublishedEdits = { render: function Render() {
	const [ review, setReview ] = useState( false );
	const live = { id: 1, name: 'Custom Styles', status: 'live' };
	const changes = [ { path: [ 'styles', 'typography', 'fontSize' ], before: '16px', after: '20px', kind: 'modified' } ];
	return <AppShell className="pigment-story-layout"><DesignHeader themeName="Twenty Twenty-Five" design={ live } live={ live } dirty changeCount={ changes.length } onReview={ () => setReview( true ) } onPublish={ () => setReview( true ) } />{ review && <ChangeReview changes={ changes } live onClose={ () => setReview( false ) } /> }</AppShell>;
} };

export const PropertySources = { render: () => <div className="pigment-story-demo"><div className="pigment-story-panel pigment-inspector"><TokenInspector mode="styles" onNavigate={ () => {} } /></div></div> };

export const SelectionProvenance = { render: function Render() {
	const quote = { type: 'block', frameId: 'home', element: 'link', ancestors: [ 'core/quote', 'core/group', 'core/group' ], ancestorInstances: [ { blockName: 'core/quote', instanceId: 'quote' }, { blockName: 'core/group', instanceId: 'nested' }, { blockName: 'core/group', instanceId: 'outer' } ], instanceId: 'quote-link' };
	const navigation = { type: 'block', frameId: 'home', element: 'link', ancestors: [ 'core/navigation' ], ancestorInstances: [ { blockName: 'core/navigation', instanceId: 'nav' } ], instanceId: 'navigation-link' };
	const [ selection, setSelection ] = useState( quote );
	const [ target, setTarget ] = useState( inspectorContext( quote ).target );
	const [ mobile, setMobile ] = useState( 'inspector' );
	const [ previewState, setPreviewState ] = useState( null );
	const blocks = [ { name: 'core/group', title: 'Group' }, { name: 'core/navigation', title: 'Navigation' }, { name: 'core/quote', title: 'Quote', styles: [ { name: 'plain' } ] } ];
	const schema = { elements: [ 'link' ], elementStates: { link: [ ':hover', ':focus' ] } };
	const choose = ( next ) => {
		setSelection( next );
		setTarget( next.type === 'block' ? compatiblePreviewTarget( target, next ) || inspectorContext( next ).target : inspectorContext( next ).target );
	};
	return (
		<AppShell className="pigment-story-layout">
			<MobileTabs active={ mobile } onChange={ setMobile } />
			<WorkspaceLayout leftCollapsed mobilePanel={ mobile } onMobilePanelChange={ setMobile }
				canvas={ <CanvasSurface><CanvasStage mode="focus"><CanvasBoard focus><PreviewCard style={ { width: 260 } }>
					<FrameHeader frame={ { name: 'Home', width: 260, height: 200 } } onConfigure={ () => {} } />
					<FrameViewport style={ { height: 200, padding: 16 } }>
						<p><a href="#quote" onClick={ ( event ) => { event.preventDefault(); choose( quote ); } }>Quote link</a></p>
						<p><a href="#navigation" onClick={ ( event ) => { event.preventDefault(); choose( navigation ); } }>Navigation link</a></p>
						<button type="button" onClick={ () => choose( { type: 'style-target', target: [ 'elements', 'link' ] } ) }>Browse global link</button>
					</FrameViewport>
				</PreviewCard></CanvasBoard></CanvasStage></CanvasSurface> }
				inspector={ <><StyleSelectionHeading selection={ selection } target={ target } blocks={ blocks } onSelect={ choose } /><ScopeOptions target={ target } setTarget={ setTarget } blockTypes={ blocks } selection={ selection } document={ initial } base={ base } schema={ schema } previewFrame={ { name: 'Home', previewState } } canvasStatus="saved" onPinPreview={ setPreviewState } /></> }
			/>
		</AppShell>
	);
} };

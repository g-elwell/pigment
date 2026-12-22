import {
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from '@wordpress/element';
import { InspectorSheetContext, MobileSheetControls } from './mobile-sheet';
import styles from './workspace-layout.module.css';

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
	const [ height, setHeight ] = useState( 100 );
	const [ dragHeight, setDragHeight ] = useState( null );
	const layout = useRef();
	const canvasCovered =
		mobilePanel !== 'canvas' && ( dragHeight ?? height ) === 100;
	useLayoutEffect( () => {
		const surface = layout.current.querySelector(
			':scope > .pigment-canvas'
		);
		if ( ! surface ) {
			return;
		}
		const narrow = window.matchMedia( '(max-width: 900px)' );
		const syncCanvas = () => {
			surface.inert = narrow.matches && canvasCovered;
		};
		syncCanvas();
		narrow.addEventListener( 'change', syncCanvas );
		return () => narrow.removeEventListener( 'change', syncCanvas );
	}, [ canvas, canvasCovered ] );
	useEffect( () => {
		setHeight( 100 );
		setDragHeight( null );
	}, [ mobilePanel ] );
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
				styles.layout +
				' pigment-layout' +
				( leftCollapsed
					? ' ' + styles.leftCollapsed + ' is-left-collapsed'
					: '' ) +
				( rightCollapsed
					? ' ' + styles.rightCollapsed + ' is-right-collapsed'
					: '' )
			}
			data-panel={ mobilePanel }
			data-sheet-dragging={ dragHeight !== null ? 'true' : undefined }
			style={ {
				'--left-preferred': panelWidths.left + 'px',
				'--right-preferred': panelWidths.right + 'px',
				'--pigment-sheet-height': ( dragHeight ?? height ) + '%',
			} }
		>
			<aside
				className={ styles.panel + ' ' + styles.left + ' pigment-left' }
			>
				{ sheet && <MobileSheetControls { ...sheet } /> }
				{ left }
			</aside>
			{ canvas }
			<aside
				className={
					styles.panel + ' ' + styles.right + ' pigment-inspector'
				}
			>
				<InspectorSheetContext.Provider value={ sheet }>
					{ inspector }
				</InspectorSheetContext.Provider>
			</aside>
			{ handles }
		</div>
	);
}

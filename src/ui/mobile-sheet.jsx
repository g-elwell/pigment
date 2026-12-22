import { Button } from '@wordpress/components';
import { createContext, useContext, useRef } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { ChromeIcon } from './chrome-icon';
import styles from './mobile-sheet.module.css';

export const InspectorSheetContext = createContext( null );

export function InspectorHeading( {
	title,
	description,
	provenance = [],
	children,
	mobileOnly = false,
} ) {
	const sheet = useContext( InspectorSheetContext );
	return (
		<div
			className={
				styles.heading +
				' pigment-inspector-heading' +
				( sheet
					? ' ' + styles.withSheet + ' has-sheet-controls'
					: '' ) +
				( mobileOnly ? ' ' + styles.mobileOnly : '' )
			}
		>
			{ sheet ? (
				<MobileSheetControls { ...sheet } title={ title } inHeading />
			) : (
				<h2>{ title }</h2>
			) }
			{ description && <small>{ description }</small> }
			{ provenance.length > 0 && (
				<p
					className={
						styles.provenance + ' pigment-selection-provenance'
					}
				>
					<span className="screen-reader-text">
						{ __( 'Selected instance:', 'pigment' ) }{ ' ' }
					</span>
					{ provenance.join( ' › ' ) }
				</p>
			) }
			{ children }
		</div>
	);
}

const sheetStops = [ 32, 55, 100 ];
const resizeLabels = {
	32: __( 'Half height', 'pigment' ),
	55: __( 'Full height', 'pigment' ),
	100: __( 'Show canvas', 'pigment' ),
};

export function MobileSheetControls( {
	title,
	height,
	onHeight,
	onDrag,
	onClose,
	inHeading = false,
} ) {
	const drag = useRef( null );
	const moved = useRef( false );
	const nextHeight = () =>
		onHeight(
			sheetStops[
				( sheetStops.indexOf( height ) + 1 ) % sheetStops.length
			]
		);
	return (
		<div
			className={
				styles.controls +
				' pigment-mobile-sheet-controls' +
				( inHeading ? ' ' + styles.inHeading : '' )
			}
		>
			<Button
				className={ styles.grabber + ' pigment-sheet-grabber' }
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
									100,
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
				<span>{ resizeLabels[ height ] }</span>
			</Button>
			{ title ? (
				<h2 className={ styles.label + ' pigment-sheet-label' }>
					{ title }
				</h2>
			) : (
				<span className={ styles.label + ' pigment-sheet-label' }>
					{ __( 'Layers', 'pigment' ) }
				</span>
			) }
			<Button
				className={ styles.close + ' pigment-sheet-close' }
				label={ __( 'Close panel', 'pigment' ) }
				onClick={ onClose }
			>
				<ChromeIcon name="close" />
			</Button>
		</div>
	);
}

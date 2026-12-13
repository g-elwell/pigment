/** Frame data is deliberately independent from the published design document. */
export const MAX_FRAMES = 16;
export const MIN_CANVAS_ZOOM = 1;
export const sources = [
	'style-book',
	'block',
	'composition',
	'pattern',
	'template',
	'part',
	'post',
	'url',
];
const number = ( value, fallback, min, max ) =>
	value !== '' &&
	value !== null &&
	value !== undefined &&
	Number.isFinite( Number( value ) )
		? Math.round( Math.min( max, Math.max( min, Number( value ) ) ) )
		: fallback;

// Choose a specimen width, not a CSS evaluator. The native stylesheet and
// browser viewport still determine which declarations apply.
export function responsivePreviewWidth( query, preferred ) {
	const limits = Array.from(
		query.matchAll( /([0-9.]+)(px|em|rem)\b/g ),
		( match ) => Number( match[ 1 ] ) * ( match[ 2 ] === 'px' ? 1 : 16 )
	);
	const maximum = Math.floor( limits.at( -1 ) ?? 1920 );
	const minimum = limits.length === 2 ? Math.floor( limits[ 0 ] ) + 1 : 240;
	return number(
		Math.min( maximum, Math.max( minimum, preferred ) ),
		preferred,
		240,
		1920
	);
}

export const previewStates = [
	'',
	':hover',
	':focus',
	':focus-visible',
	':focus-within',
	':active',
	':visited',
	':link',
	':any-link',
];

export function validPreviewTarget( target ) {
	if (
		! Array.isArray( target ) ||
		! target.every(
			( part ) => typeof part === 'string' && part.length <= 100
		)
	) {
		return false;
	}
	let index = 0;
	if ( target[ index ] === 'blocks' ) {
		if (
			! /^[a-z0-9_-]+\/[a-z0-9_-]+$/.test( target[ index + 1 ] || '' )
		) {
			return false;
		}
		index += 2;
		if ( target[ index ] === 'variations' ) {
			if ( ! /^[a-zA-Z0-9_-]+$/.test( target[ index + 1 ] || '' ) ) {
				return false;
			}
			index += 2;
		}
	}
	if ( target[ index ] === 'elements' ) {
		if ( ! /^[a-zA-Z0-9-]+$/.test( target[ index + 1 ] || '' ) ) {
			return false;
		}
		index += 2;
	}
	return index === target.length && index > 0;
}

export function normalizePreviewState( value ) {
	const target = validPreviewTarget( value?.target )
		? [ ...value.target ]
		: [];
	return {
		state:
			target.length && previewStates.includes( value?.state )
				? value.state
				: '',
		target,
	};
}

// Breakpoints remain authored style scopes, not preview DOM state.
export function previewStateForTarget( path = [] ) {
	const target = [];
	for ( const key of [ 'blocks', 'variations', 'elements' ] ) {
		const index = path.indexOf( key );
		if ( index !== -1 ) {
			target.push( key, path[ index + 1 ] );
		}
	}
	return normalizePreviewState( {
		target,
		state: path.find( ( part ) => part.startsWith( ':' ) ) || '',
	} );
}

export function makeFrame( id, patch = {} ) {
	return normalizeFrame( {
		id,
		name: 'Style book',
		source: 'style-book',
		renderer: 'editor',
		width: 768,
		height: 600,
		x: 32,
		y: 32,
		...patch,
	} );
}
export function normalizeFrame( frame ) {
	return {
		id: String( frame.id ),
		name: String( frame.name || 'Preview' ).slice( 0, 100 ),
		source: sources.includes( frame.source ) ? frame.source : 'style-book',
		renderer:
			frame.renderer === 'frontend' || frame.source === 'url'
				? 'frontend'
				: 'editor',
		heightMode: frame.heightMode === 'fixed' ? 'fixed' : 'auto',
		width: number( frame.width, 768, 240, 1920 ),
		height: number( frame.height, 600, 120, 2400 ),
		x: number( frame.x, 32, 0, 30000 ),
		y: number( frame.y, 32, 0, 30000 ),
		block: String( frame.block || 'core/heading' ),
		record: String( frame.record || '' ),
		post: String( frame.post || '' ),
		url: String( frame.url || '' ),
		markup: String( frame.markup || '' ),
		previewState: normalizePreviewState( frame.previewState ),
	};
}
export function initialCanvas() {
	return {
		version: 1,
		mode: 'focus',
		zoom: 35,
		active: 'homepage',
		frames: [
			makeFrame( 'homepage', {
				name: 'Homepage – Desktop',
				source: 'url',
				renderer: 'frontend',
				width: 1280,
				height: 900,
				x: 32,
				y: 32,
				heightMode: 'fixed',
			} ),
			makeFrame( 'homepage-tablet', {
				name: 'Homepage – Tablet',
				source: 'url',
				renderer: 'frontend',
				width: 768,
				height: 1024,
				x: 1376,
				y: 32,
				heightMode: 'fixed',
			} ),
			makeFrame( 'homepage-mobile', {
				name: 'Homepage – Mobile',
				source: 'url',
				renderer: 'frontend',
				width: 390,
				height: 844,
				x: 2208,
				y: 32,
				heightMode: 'fixed',
			} ),
			makeFrame( 'style-guide-editor', {
				name: 'Style guide – Editor',
				source: 'style-book',
				renderer: 'editor',
				width: 960,
				height: 1500,
				x: 32,
				y: 1152,
				heightMode: 'fixed',
			} ),
			makeFrame( 'style-guide-frontend', {
				name: 'Style guide – Front end',
				source: 'style-book',
				renderer: 'frontend',
				width: 960,
				height: 1500,
				x: 1056,
				y: 1152,
				heightMode: 'fixed',
			} ),
			makeFrame( 'typography', {
				name: 'Typography',
				source: 'block',
				block: 'core/heading',
				width: 640,
				height: 600,
				x: 32,
				y: 2720,
			} ),
			makeFrame( 'button-default', {
				name: 'Button – Default',
				source: 'block',
				block: 'core/button',
				width: 420,
				height: 200,
				x: 736,
				y: 2720,
				previewState: {
					state: '',
					target: [ 'elements', 'button' ],
				},
			} ),
			makeFrame( 'button-hover', {
				name: 'Button – Hover',
				source: 'block',
				block: 'core/button',
				width: 420,
				height: 200,
				x: 1220,
				y: 2720,
				previewState: {
					state: ':hover',
					target: [ 'elements', 'button' ],
				},
			} ),
			makeFrame( 'image', {
				name: 'Image',
				source: 'block',
				block: 'core/image',
				width: 560,
				height: 420,
				x: 1704,
				y: 2720,
			} ),
			makeFrame( 'quote', {
				name: 'Quote',
				source: 'block',
				block: 'core/quote',
				width: 480,
				height: 420,
				x: 2328,
				y: 2720,
			} ),
		],
	};
}
export function normalizeCanvas( value ) {
	if ( ! value || value.version !== 1 || ! Array.isArray( value.frames ) ) {
		return initialCanvas();
	}
	const seen = new Set();
	const frames = value.frames
		.filter(
			( frame ) =>
				frame &&
				typeof frame.id === 'string' &&
				/^[a-zA-Z0-9_-]{1,64}$/.test( frame.id ) &&
				! seen.has( frame.id ) &&
				seen.add( frame.id )
		)
		.slice( 0, MAX_FRAMES )
		.map( normalizeFrame );
	return {
		version: 1,
		mode: value.mode === 'canvas' ? 'canvas' : 'focus',
		zoom: number( value.zoom, 50, MIN_CANVAS_ZOOM, 100 ),
		active: frames.some( ( frame ) => frame.id === value.active )
			? value.active
			: frames[ 0 ]?.id || '',
		frames,
	};
}
export function changeCanvas( canvas, action ) {
	const frames = canvas.frames;
	switch ( action.type ) {
		case 'add':
			return frames.length >= MAX_FRAMES
				? canvas
				: normalizeCanvas( {
						...canvas,
						active: action.frame.id,
						frames: [ ...frames, action.frame ],
					} );
		case 'update':
			return normalizeCanvas( {
				...canvas,
				frames: frames.map( ( frame ) =>
					frame.id === action.id
						? { ...frame, ...action.patch, id: frame.id }
						: frame
				),
			} );
		case 'remove':
			return normalizeCanvas( {
				...canvas,
				frames: frames.filter( ( frame ) => frame.id !== action.id ),
			} );
		case 'select':
			return normalizeCanvas( { ...canvas, active: action.id } );
		case 'mode':
			return normalizeCanvas( { ...canvas, mode: action.mode } );
		case 'zoom':
			return normalizeCanvas( { ...canvas, zoom: action.zoom } );
		default:
			return canvas;
	}
}
export function nextPosition( frames, active ) {
	const previous = frames.find( ( frame ) => frame.id === active );
	if ( ! previous ) {
		return { x: 32, y: 32 };
	}
	return previous.x + previous.width + 48 <= 28000
		? { x: previous.x + previous.width + 48, y: previous.y }
		: { x: 32, y: Math.min( 30000, previous.y + previous.height + 80 ) };
}

/**
 * Fit real preview dimensions into the visible board without changing the viewport.
 * @param {Array}  frames Preview frames.
 * @param {number} width  Available width.
 * @param {number} height Available height.
 */
export function fitFrames( frames, width, height ) {
	if ( ! frames.length ) {
		return 100;
	}
	const left = Math.min( ...frames.map( ( frame ) => frame.x ) );
	const top = Math.min( ...frames.map( ( frame ) => frame.y ) );
	const right = Math.max(
		...frames.map( ( frame ) => frame.x + frame.width )
	);
	const bottom = Math.max(
		...frames.map( ( frame ) => frame.y + frame.height )
	);
	// A single frame is centred by the caller. A collection includes the board origin.
	const w = right - ( frames.length === 1 ? left : 0 ) + 48;
	const h = bottom - ( frames.length === 1 ? top : 0 ) + 110;
	return Math.max(
		MIN_CANVAS_ZOOM,
		Math.min( 100, Math.floor( 100 * Math.min( width / w, height / h ) ) )
	);
}

/**
 * Editor content is measured at its real viewport width, before canvas zoom.
 * @param {Object} frame       Preview frame.
 * @param {Object} measurement Measured content dimensions.
 */
export function frameHeight( frame, measurement ) {
	if (
		frame.renderer !== 'editor' ||
		frame.heightMode === 'fixed' ||
		measurement?.width !== frame.width ||
		! Number.isFinite( measurement.height ) ||
		measurement.height <= 0
	) {
		return frame.height;
	}
	return Math.max( 120, Math.min( 2400, Math.ceil( measurement.height ) ) );
}

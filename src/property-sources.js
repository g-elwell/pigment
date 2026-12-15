import { Button } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { readPath } from './document';
import { buildStyleTarget, styleTargetParts } from './selection';
import { targetName } from './style-targets';
import styles from './property-sources.module.css';

// Related native paths are navigation choices, never a CSS precedence order.
function relatedTargets( target ) {
	const { block, variation, element, viewport, state } =
		styleTargetParts( target );
	const scopes = [ { block, variation, element } ];
	if ( element && block ) {
		scopes.push( { block, variation } );
	}
	if ( variation ) {
		scopes.push( { block, element }, { block } );
	}
	if ( element || block === 'core/button' ) {
		scopes.push( { element: element || 'button' } );
	}
	scopes.push( {} );
	const paths = new Map();
	for ( const scope of scopes ) {
		for ( const size of new Set( [ viewport, '' ] ) ) {
			for ( const interaction of new Set( [ state, '' ] ) ) {
				if ( interaction && ! scope.block && ! scope.element ) {
					continue;
				}
				const next = buildStyleTarget( {
					...scope,
					viewport: size,
					state: interaction,
				} );
				paths.set( JSON.stringify( next ), next );
			}
		}
	}
	paths.delete( JSON.stringify( target ) );
	return [ ...paths.values() ];
}

function display( value ) {
	if ( value === undefined ) {
		return __( 'Not set', 'pigment' );
	}
	if ( value && typeof value === 'object' && ! Array.isArray( value ) ) {
		return Object.entries( value ).map( ( [ key, part ] ) => (
			<span className={ styles.part } key={ key }>
				{ key.replace( /([a-z])([A-Z])/g, '$1 $2' ) }{ ' ' }
				{ display( part ) }
			</span>
		) );
	}
	return typeof value === 'string' ? value : JSON.stringify( value );
}

export function PropertySources( {
	path,
	base,
	document,
	blocks,
	resolved,
	onOpen,
} ) {
	const target = path.slice( 1, -2 );
	const rows = relatedTargets( target ).flatMap( ( next ) => {
		const address = [ 'styles', ...next, ...path.slice( -2 ) ];
		const own = readPath( document, address );
		const inherited = readPath( base, address );
		if ( own === undefined && inherited === undefined ) {
			return [];
		}
		const { viewport } = styleTargetParts( next );
		const title = targetName( next, blocks ) || __( 'Global', 'pigment' );
		return [
			<div key={ JSON.stringify( address ) }>
				<Button variant="link" onClick={ () => onOpen( address ) }>
					{ title } { viewport }
				</Button>
				{ own !== undefined && (
					<div>
						{ __( 'Design', 'pigment' ) }{ ' ' }
						<code>{ display( own ) }</code>
					</div>
				) }
				{ inherited !== undefined && (
					<div>
						{ __( 'WordPress base', 'pigment' ) }{ ' ' }
						<code>{ display( inherited ) }</code>
					</div>
				) }
			</div>,
		];
	} );
	return (
		<div className={ styles.sources }>
			<strong>{ __( 'Style sources', 'pigment' ) }</strong>
			<div>
				{ __( 'Design', 'pigment' ) }{ ' ' }
				<code>{ display( readPath( document, path ) ) }</code>
			</div>
			<div>
				{ __( 'WordPress base', 'pigment' ) }{ ' ' }
				<code>{ display( readPath( base, path ) ) }</code>
			</div>
			<div>
				{ __( 'Resolved here', 'pigment' ) }{ ' ' }
				<code>{ display( resolved ) }</code>
			</div>
			{ rows.length > 0 && (
				<strong>{ __( 'Related declarations', 'pigment' ) }</strong>
			) }
			{ rows }
			<small>
				{ __(
					'WordPress values only. Browser styles may differ.',
					'pigment'
				) }
			</small>
		</div>
	);
}

import { Button, ColorIndicator } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { groupDesignChanges, reviewDestination } from '../change-review';
import styles from './change-list.module.css';

export function ChangeDetails( { children, popover = false, title } ) {
	return (
		<div
			className={
				styles.details +
				' pigment-change-popover' +
				( popover ? ' ' + styles.popover : '' )
			}
		>
			{ title && <div className={ styles.popoverTitle }>{ title }</div> }
			{ children }
		</div>
	);
}

function humanise( part ) {
	return part
		.replace( /^core\//, '' )
		.replace( /([a-z])([A-Z])/g, '$1 $2' )
		.replace( /-/g, ' ' )
		.replace( /^./, ( letter ) => letter.toUpperCase() );
}

function groupLabel( group ) {
	const sections = {
		design: __( 'Design', 'pigment' ),
		tokens: __( 'Tokens', 'pigment' ),
		global: __( 'Global', 'pigment' ),
		elements: __( 'Elements', 'pigment' ),
		blocks: __( 'Blocks', 'pigment' ),
		other: __( 'Other properties', 'pigment' ),
	};
	const target = group.target
		.filter(
			( part ) =>
				! [ 'blocks', 'elements', 'variations' ].includes( part )
		)
		.map( humanise );
	return [
		sections[ group.section ] || sections.other,
		...target,
		...( group.mode === 'settings' ? [ __( 'Settings', 'pigment' ) ] : [] ),
	].join( ' / ' );
}

function ChangeValue( { value } ) {
	if ( value === undefined ) {
		return (
			<span className={ styles.absent }>
				{ __( 'No override', 'pigment' ) }
			</span>
		);
	}
	if ( typeof value === 'string' ) {
		const preset = /^var:preset\|([^|]+)\|([^|]+)$/.exec( value );
		if ( preset ) {
			return (
				<span title={ value }>
					{ humanise( preset[ 2 ] ) } · { humanise( preset[ 1 ] ) }{ ' ' }
					{ __( 'token', 'pigment' ) }
				</span>
			);
		}
		const hex = /^#(?:[\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i.test(
			value
		);
		return (
			<span className={ styles.value }>
				{ hex && <ColorIndicator colorValue={ value } /> }
				<span>{ value }</span>
			</span>
		);
	}
	if (
		Array.isArray( value ) &&
		value.every( ( item ) => typeof item === 'string' )
	) {
		return <span>{ value.join( ', ' ) || '[]' }</span>;
	}
	if (
		value &&
		typeof value === 'object' &&
		! Array.isArray( value ) &&
		typeof value.slug === 'string'
	) {
		return (
			<span className={ styles.token }>
				{ Object.entries( value ).map( ( [ key, item ] ) => (
					<span key={ key } className={ styles.tokenProperty }>
						<span className={ styles.muted }>
							{ humanise( key ) }
						</span>
						<ChangeValue value={ item } />
					</span>
				) ) }
			</span>
		);
	}
	return <span>{ JSON.stringify( value ) }</span>;
}

export function ChangeValues( {
	before,
	after,
	beforeLabel = __( 'Last saved', 'pigment' ),
	afterLabel = __( 'Current', 'pigment' ),
} ) {
	return (
		<dl className={ styles.values }>
			<dt>{ beforeLabel }</dt>
			<dd>
				<ChangeValue value={ before } />
			</dd>
			<dt>{ afterLabel }</dt>
			<dd>
				<ChangeValue value={ after } />
			</dd>
		</dl>
	);
}

function fieldLabel( change, location ) {
	if ( change.tokenSlug !== undefined ) {
		return change.after?.name || change.before?.name || change.tokenSlug;
	}
	if ( change.kind === 'reordered' ) {
		return __( 'Token order', 'pigment' );
	}
	return (
		location.field.map( humanise ).join( ' / ' ) ||
		__( 'Entire section', 'pigment' )
	);
}

export function ChangeList( {
	changes,
	onRestore,
	onNavigate,
	busy,
	beforeLabel,
	afterLabel,
} ) {
	const groups = groupDesignChanges( changes );
	return (
		<div className={ styles.list }>
			{ groups.map( ( group ) => (
				<section key={ group.key } className={ styles.group }>
					<h3 className={ styles.heading }>
						{ groupLabel( group ) }
					</h3>
					<ul className={ styles.entries }>
						{ group.changes.map( ( { change, location } ) => (
							<li
								key={ JSON.stringify( [
									change.path,
									change.tokenSlug,
									change.kind,
								] ) }
								className={ styles.entry }
							>
								<strong>
									{ fieldLabel( change, location ) }
								</strong>
								<ChangeValues
									before={ change.before }
									after={ change.after }
									beforeLabel={ beforeLabel }
									afterLabel={ afterLabel }
								/>
								{ onNavigate && reviewDestination( change ) && (
									<Button
										variant="tertiary"
										disabled={ busy }
										onClick={ () => onNavigate( change ) }
									>
										{ __( 'Show in inspector', 'pigment' ) }
									</Button>
								) }
								{ onRestore && (
									<Button
										variant="tertiary"
										disabled={ busy }
										onClick={ () =>
											onRestore(
												change.path,
												change.tokenSlug,
												change.kind
											)
										}
									>
										{ __(
											'Restore saved value',
											'pigment'
										) }
									</Button>
								) }
							</li>
						) ) }
					</ul>
				</section>
			) ) }
		</div>
	);
}

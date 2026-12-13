import { useState } from '@wordpress/element';
import { Button, SearchControl, ToggleControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { ChromeIcon, LayerRow, ChangeIndicator } from './ui';
import { readPath, hasChangesAtPath } from './document';
import { baseStyleTarget } from './selection';
import { styleTargetCatalogue, targetContains } from './style-targets';

export default function StyleTargetNavigation( {
	blocks,
	schema,
	base,
	document,
	selection,
	onSelect,
	changes = [],
} ) {
	const [ expanded, setExpanded ] = useState( {} );
	const [ search, setSearch ] = useState( '' );
	const [ overrides, setOverrides ] = useState( false );
	const [ changesOnly, setChangesOnly ] = useState( false );
	const modified = ( target ) =>
		[ 'styles', 'settings' ].some( ( mode ) =>
			hasChangesAtPath( changes, [ mode, ...target ] )
		);
	const query = search.trim().toLowerCase();
	const catalogue = styleTargetCatalogue( blocks, schema, base, document );
	const selected =
		selection.type === 'style-target'
			? baseStyleTarget( selection.target )
			: [];
	const toggle = ( key ) =>
		setExpanded( ( current ) => ( {
			...current,
			[ key ]: ! current[ key ],
		} ) );
	const filter = ( item, ancestor = '' ) => {
		const label =
			ancestor + ' ' + item.name + ' ' + item.target.join( ' ' );
		const own =
			( ! query || label.toLowerCase().includes( query ) ) &&
			( ! changesOnly || modified( item.target ) ) &&
			( ! overrides ||
				Object.keys(
					readPath( document, [ 'styles', ...item.target ] ) || {}
				).length > 0 );
		const children = ( item.children || [] )
			.map( ( child ) => filter( child, label ) )
			.filter( Boolean );
		return own || children.length ? { ...item, children } : null;
	};
	const renderItem = ( item ) => {
		const key = item.target.join( '/' );
		const open = !! expanded[ key ] || !! query || overrides || changesOnly;
		const active = targetContains( item.target, selected );
		const exact = active && selected.length === item.target.length;
		return (
			<LayerRow
				key={ key }
				name={ item.name }
				active={ exact }
				modified={ modified( item.target ) }
				containsSelection={ active && ! exact && ! open }
				nativeIcon={ item.icon }
				expanded={ open }
				onToggle={
					item.children.length ? () => toggle( key ) : undefined
				}
				onSelect={ () =>
					onSelect( { type: 'style-target', target: item.target } )
				}
			>
				{ open && item.children.map( renderItem ) }
			</LayerRow>
		);
	};
	return (
		<nav
			className="pigment-design-system pigment-style-targets"
			aria-label={ __( 'Style targets', 'pigment' ) }
		>
			<div className="pigment-nav-group-label">
				{ __( 'Components', 'pigment' ) }
			</div>
			{ [
				[ 'elements', __( 'Elements', 'pigment' ) ],
				[ 'blocks', __( 'Blocks', 'pigment' ) ],
			].map( ( [ key, label ] ) => {
				const open =
					!! expanded[ key ] || !! query || overrides || changesOnly;
				const items = catalogue[ key ]
					.map( ( item ) => filter( item ) )
					.filter( Boolean );
				return (
					<div key={ key }>
						<Button
							className="pigment-nav-item"
							aria-expanded={ open }
							aria-controls={ 'pigment-targets-' + key }
							onClick={ () => toggle( key ) }
						>
							<ChromeIcon
								name={ open ? 'chevronDown' : 'chevronRight' }
							/>
							{ label }
							{ modified( [ key ] ) && <ChangeIndicator /> }
						</Button>
						<ul
							id={ 'pigment-targets-' + key }
							className="pigment-frame-list"
							hidden={ ! open }
						>
							{ open && items.map( renderItem ) }
						</ul>
					</div>
				);
			} ) }
			{ ( expanded.elements ||
				expanded.blocks ||
				query ||
				overrides ||
				changesOnly ) && (
				<div className="pigment-target-search">
					<SearchControl
						label={ __( 'Search style targets', 'pigment' ) }
						value={ search }
						onChange={ setSearch }
					/>
					<ToggleControl
						label={ __( 'Overrides only', 'pigment' ) }
						checked={ overrides }
						onChange={ ( next ) => {
							setOverrides( next );
							if ( next ) {
								setChangesOnly( false );
							}
						} }
					/>
					<ToggleControl
						label={ __( 'Show changes only', 'pigment' ) }
						checked={ changesOnly }
						onChange={ ( next ) => {
							setChangesOnly( next );
							if ( next ) {
								setOverrides( false );
							}
						} }
					/>
				</div>
			) }
		</nav>
	);
}

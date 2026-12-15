import { PanelSearch } from './ui/panel-content';
import { useState } from '@wordpress/element';
import { SearchControl, ToggleControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import {
	ChromeIcon,
	LayerRow,
	ChangeIndicator,
	NavigationGroup,
	NavigationRow,
	NavigationList,
} from './ui';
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
	const [ activeFilter, setFilter ] = useState( '' );
	const overrides = activeFilter === 'overrides';
	const changesOnly = activeFilter === 'changes';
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
		<NavigationGroup
			className="pigment-style-targets"
			label={ __( 'Style targets', 'pigment' ) }
			heading={ __( 'Components', 'pigment' ) }
		>
			{ ( expanded.elements ||
				expanded.blocks ||
				query ||
				overrides ||
				changesOnly ) && (
				<PanelSearch navigation>
					<SearchControl
						label={ __( 'Search style targets', 'pigment' ) }
						value={ search }
						onChange={ setSearch }
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __( 'Overrides only', 'pigment' ) }
						checked={ overrides }
						onChange={ ( next ) =>
							setFilter( next ? 'overrides' : '' )
						}
					/>
					{ ( changesOnly ||
						modified( [ 'elements' ] ) ||
						modified( [ 'blocks' ] ) ) && (
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __( 'Show changes only', 'pigment' ) }
							checked={ changesOnly }
							onChange={ ( next ) =>
								setFilter( next ? 'changes' : '' )
							}
						/>
					) }
				</PanelSearch>
			) }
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
						<NavigationRow
							expanded={ open }
							controls={ 'pigment-targets-' + key }
							onClick={ () => toggle( key ) }
						>
							<ChromeIcon
								name={ open ? 'chevronDown' : 'chevronRight' }
							/>
							{ label }
							{ modified( [ key ] ) && <ChangeIndicator /> }
						</NavigationRow>
						<NavigationList
							id={ 'pigment-targets-' + key }
							hidden={ ! open }
						>
							{ open && items.map( renderItem ) }
						</NavigationList>
					</div>
				);
			} ) }
		</NavigationGroup>
	);
}

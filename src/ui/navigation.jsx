import { Button } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { ChromeIcon } from './chrome-icon';
import { ChangeIndicator } from './change-indicator';
import { PRESET_FIELDS } from './field-definitions';
import styles from './navigation.module.css';

export function NavigationGroup( {
	label,
	heading,
	className = '',
	children,
} ) {
	return (
		<nav
			className={ styles.group + ' pigment-design-system ' + className }
			aria-label={ label }
		>
			<div className={ styles.groupLabel + ' pigment-nav-group-label' }>
				{ heading }
			</div>
			{ children }
		</nav>
	);
}

export function NavigationList( { children, id, hidden } ) {
	return (
		<ul
			id={ id }
			hidden={ hidden }
			className={ styles.list + ' pigment-frame-list' }
		>
			{ children }
		</ul>
	);
}

export function NavigationRow( {
	active,
	expanded,
	controls,
	onClick,
	children,
} ) {
	return (
		<Button
			className={
				styles.row +
				' pigment-nav-item' +
				( active ? ' ' + styles.active + ' is-active' : '' )
			}
			aria-pressed={ expanded === undefined ? !! active : undefined }
			aria-expanded={ expanded }
			aria-controls={ controls }
			onClick={ onClick }
		>
			{ children }
		</Button>
	);
}

export function DesignSystemNavigation( {
	selection,
	onSelect,
	changes = [],
} ) {
	const items = [
		[ 'canvas', __( 'Overview', 'pigment' ), 'layout' ],
		[ 'tokens', __( 'Tokens', 'pigment' ), 'tokens' ],
		[ 'global-styles', __( 'Global', 'pigment' ), 'global' ],
	];
	return (
		<NavigationGroup
			label={ __( 'Design system', 'pigment' ) }
			heading={ __( 'Foundations', 'pigment' ) }
		>
			{ items.map( ( [ type, label, icon ] ) => (
				<NavigationRow
					key={ type }
					active={
						selection.type === type ||
						( type === 'global-styles' &&
							selection.type === 'global-settings' )
					}
					onClick={ () =>
						onSelect( {
							type:
								type === 'global-styles' &&
								selection.type === 'global-settings'
									? selection.type
									: type,
						} )
					}
				>
					<ChromeIcon name={ icon } />
					{ label }
					{ type !== 'canvas' &&
						changes.some( ( change ) => {
							const [ root, group, name ] = change.path;
							const token =
								root === 'settings' &&
								( group === 'custom' ||
									Object.values( PRESET_FIELDS ).some(
										( field ) =>
											field.path[ 0 ] === group &&
											field.path[ 1 ] === name
									) );
							return type === 'tokens'
								? token
								: [ 'styles', 'settings' ].includes( root ) &&
										! [ 'blocks', 'elements' ].includes(
											group
										) &&
										! token;
						} ) && <ChangeIndicator /> }
				</NavigationRow>
			) ) }
		</NavigationGroup>
	);
}

export function FrameSection( { canAdd, onAdd, children } ) {
	return (
		<section
			className={ styles.frameSection + ' pigment-frame-navigator' }
			aria-label={ __( 'Frames', 'pigment' ) }
		>
			<div className={ styles.sectionRow + ' pigment-section-row' }>
				<h2
					className={ styles.heading + ' pigment-navigation-heading' }
				>
					{ __( 'Frames', 'pigment' ) }
				</h2>
				<Button
					className={ styles.addFrame + ' pigment-add-frame' }
					label={ __( 'Add frame', 'pigment' ) }
					disabled={ ! canAdd }
					onClick={ onAdd }
				>
					<ChromeIcon name="plus" />
				</Button>
			</div>
			{ children }
		</section>
	);
}

import { Button } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { ChromeIcon } from './chrome-icon';
import styles from './sidebar-toggles.module.css';

export function SidebarToggles( {
	leftCollapsed,
	rightCollapsed,
	onToggleLeft,
	onToggleRight,
} ) {
	return (
		<div
			className={ styles.group + ' pigment-sidebar-toggles' }
			role="group"
			aria-label={ __( 'Sidebars', 'pigment' ) }
		>
			<p className={ styles.heading + ' pigment-design-menu-heading' }>
				{ __( 'View', 'pigment' ) }
			</p>
			<Button
				label={ __( 'Layers', 'pigment' ) }
				aria-pressed={ ! leftCollapsed }
				onClick={ onToggleLeft }
			>
				<ChromeIcon name="layers" />
				<span>{ __( 'Layers', 'pigment' ) }</span>
				{ ! leftCollapsed && <ChromeIcon name="check" /> }
			</Button>
			<Button
				label={ __( 'Inspector', 'pigment' ) }
				aria-pressed={ ! rightCollapsed }
				onClick={ onToggleRight }
			>
				<ChromeIcon name="inspector" />
				<span>{ __( 'Inspector', 'pigment' ) }</span>
				{ ! rightCollapsed && <ChromeIcon name="check" /> }
			</Button>
		</div>
	);
}

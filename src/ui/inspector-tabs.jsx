import { Button } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { ChangeIndicator } from './change-indicator';
import { ChromeIcon } from './chrome-icon';
import styles from './inspector-tabs.module.css';

export function InspectorTabs( { mode, onChange, changed } ) {
	return (
		<div
			className={ styles.tabs + ' pigment-sidebar-tabs' }
			data-mode={ mode }
		>
			<span className={ styles.indicator } aria-hidden="true" />
			{ [
				[ 'styles', __( 'Styles', 'pigment' ) ],
				[ 'settings', __( 'Settings', 'pigment' ) ],
			].map( ( [ value, label ] ) => (
				<Button
					key={ value }
					aria-pressed={ mode === value }
					className={
						styles.tab +
						( mode === value
							? ' ' + styles.active + ' is-active'
							: '' )
					}
					onClick={ () => onChange( value ) }
				>
					<ChromeIcon name={ value } />
					{ label }
					{ changed?.( value ) && <ChangeIndicator /> }
				</Button>
			) ) }
		</div>
	);
}

import { Button } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { ChangeIndicator } from './change-indicator';
import { ChromeIcon } from './chrome-icon';
import { Segments } from './segments';
import styles from './inspector-tabs.module.css';

export function InspectorTabs( { mode, onChange, changed } ) {
	return (
		<Segments
			className={ styles.tabs + ' pigment-sidebar-tabs' }
			label={ __( 'Inspector view', 'pigment' ) }
		>
			{ [
				[ 'styles', __( 'Styles', 'pigment' ) ],
				[ 'settings', __( 'Settings', 'pigment' ) ],
			].map( ( [ value, label ] ) => (
				<Button
					key={ value }
					aria-pressed={ mode === value }
					onClick={ () => onChange( value ) }
				>
					<ChromeIcon name={ value } />
					{ label }
					{ changed?.( value ) && <ChangeIndicator /> }
				</Button>
			) ) }
		</Segments>
	);
}

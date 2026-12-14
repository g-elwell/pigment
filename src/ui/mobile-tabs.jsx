import { Button } from '@wordpress/components';
import { useEffect, useRef } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { ChromeIcon } from './chrome-icon';
import styles from './mobile-tabs.module.css';

// Tokens and Inspect share the existing inspector sheet and selection.
export function useMobileWorkspaceTabs( {
	panel,
	setPanel,
	selection,
	onSelect,
	designId,
} ) {
	const previous = useRef( null );
	useEffect( () => {
		if ( selection.type !== 'tokens' ) {
			previous.current = { designId, selection };
		}
	}, [ designId, selection ] );
	const active =
		panel === 'inspector' && selection.type === 'tokens' ? 'tokens' : panel;
	const onChange = ( next ) => {
		if ( next === 'tokens' ) {
			if ( selection.type !== 'tokens' ) {
				previous.current = { designId, selection };
				onSelect( { type: 'tokens' } );
			}
			setPanel( 'inspector' );
			return;
		}
		if ( next === 'inspector' && selection.type === 'tokens' ) {
			onSelect(
				previous.current?.designId === designId
					? previous.current.selection
					: { type: 'global-styles' }
			);
		}
		setPanel( next );
	};
	return { active, onChange };
}

export function MobileTabs( { active, onChange } ) {
	const items = [
		[ 'layers', __( 'Layers', 'pigment' ), 'layers' ],
		[ 'canvas', __( 'Canvas', 'pigment' ), 'frame' ],
		[ 'tokens', __( 'Tokens', 'pigment' ), 'tokens' ],
		[ 'inspector', __( 'Inspect', 'pigment' ), 'styles' ],
	];
	return (
		<div
			className={ styles.tabs + ' pigment-mobile-tabs' }
			role="group"
			aria-label={ __( 'Workspace tools', 'pigment' ) }
		>
			{ items.map( ( [ value, label, icon ] ) => (
				<Button
					key={ value }
					data-mobile-tool={ value }
					aria-pressed={ active === value }
					className={
						styles.tab +
						( active === value
							? ' ' + styles.active + ' is-active'
							: '' )
					}
					onClick={ () =>
						onChange( active === value ? 'canvas' : value )
					}
				>
					<ChromeIcon name={ icon } />
					{ label }
				</Button>
			) ) }
		</div>
	);
}

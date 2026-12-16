import { Button, TextControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { ChromeIcon } from '../chrome-icon';
import { DesignState } from '../design-status';
import { designDisplayName } from '../design-name';
import styles from './menu.module.css';

export function DesignChoices( {
	design,
	live,
	drafts,
	busy,
	onSwitch,
	onClose,
} ) {
	return (
		<div className={ styles.list + ' pigment-design-list' }>
			{ [ live, ...drafts ].filter( Boolean ).map( ( record ) => (
				<Button
					key={ record.id }
					className={ styles.choice + ' pigment-design-choice' }
					aria-label={
						designDisplayName( record ) +
						' ' +
						( record.status === 'live'
							? __( 'Live', 'pigment' )
							: __( 'Draft', 'pigment' ) )
					}
					aria-pressed={ design.id === record.id }
					disabled={ busy || ! onSwitch }
					onClick={ () => {
						onClose();
						onSwitch( String( record.id ) );
					} }
				>
					<span
						className={
							styles.choiceName + ' pigment-design-choice-name'
						}
					>
						{ designDisplayName( record ) }
					</span>
					<DesignState live={ record.status === 'live' }>
						{ record.status === 'live'
							? __( 'Live', 'pigment' )
							: __( 'Draft', 'pigment' ) }
					</DesignState>
					{ design.id === record.id && <ChromeIcon name="check" /> }
				</Button>
			) ) }
		</div>
	);
}

export function DesignNameField( { design, busy, onRename } ) {
	return (
		<div className={ styles.rename + ' pigment-design-rename' }>
			<TextControl
				label={ __( 'Design name', 'pigment' ) }
				value={
					designDisplayName( design ) === design.name
						? design.name
						: ''
				}
				placeholder={ designDisplayName( design ) }
				disabled={ busy || ! onRename }
				onChange={ onRename }
			/>
		</div>
	);
}

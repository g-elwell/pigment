import { Button, TextControl } from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';
import { ChromeIcon } from '../chrome-icon';
import { DesignState } from '../design-status';
import { designDisplayName } from '../design-name';
import styles from './menu.module.css';

export function DesignChoices( {
	design,
	live,
	drafts,
	themeStyles = [],
	onThemeStyle,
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
			{ themeStyles.length > 0 && (
				<div
					className={ styles.themeChoices }
					role="group"
					aria-label={ __( 'Theme styles', 'pigment' ) }
				>
					<span className={ styles.groupLabel }>
						{ __( 'Theme styles', 'pigment' ) }
					</span>
					{ themeStyles.map( ( record ) => (
						<Button
							key={ record.key }
							className={
								styles.choice + ' pigment-design-choice'
							}
							aria-label={ sprintf(
								/* translators: %s: theme style name. */
								__( '%s Theme style', 'pigment' ),
								record.name
							) }
							aria-pressed={ design.themeStyleKey === record.key }
							disabled={ busy || ! onThemeStyle }
							onClick={ () => {
								onClose();
								onThemeStyle( record );
							} }
						>
							<span className={ styles.choiceName }>
								{ record.name }
							</span>
							{ design.themeStyleKey === record.key && (
								<ChromeIcon name="check" />
							) }
						</Button>
					) ) }
				</div>
			) }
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

import { Button, Dropdown, TextControl } from '@wordpress/components';
import { Fragment } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { ChromeIcon } from '../chrome-icon';
import { DesignState } from '../design-status';
import { designDisplayName } from '../design-name';
import styles from './styles.module.css';

export function DesignSwitcher( {
	design,
	live,
	drafts,
	busy,
	onSwitch,
	onRename,
	onNew,
} ) {
	return (
		<Dropdown
			className={ styles.switcher + ' pigment-design-switcher' }
			popoverProps={ { placement: 'bottom-start' } }
			renderToggle={ ( { isOpen, onToggle } ) => (
				<Button
					className={ styles.switcherToggle + ' pigment-design-switcher-toggle' }
					aria-expanded={ isOpen }
					onClick={ onToggle }
				>
					<span
						className={ styles.name + ' pigment-design-name' }
						title={ designDisplayName( design ) }
					>
						{ designDisplayName( design ) }
					</span>
					<ChromeIcon name="chevronDown" />
				</Button>
			) }
			renderContent={ ( { onClose } ) => (
				<div
					className={
						styles.menu +
						' pigment-draft-menu-content pigment-design-menu'
					}
				>
					<div className={ styles.rename + ' pigment-design-rename' }>
						<TextControl
							label={ __( 'Design name', 'pigment' ) }
							hideLabelFromVision
							value={
								designDisplayName( design ) ===
								design.name
									? design.name
									: ''
							}
							placeholder={ designDisplayName( design ) }
							disabled={ busy }
							onChange={ onRename }
						/>
					</div>
					<div className={ styles.list + ' pigment-design-list' }>
						{ [ live, ...drafts ]
							.filter( Boolean )
							.map( ( record, index ) => (
								<Fragment key={ record.id }>
									{ ( index === 0 ||
										( index === 1 && live ) ) && (
										<div
											className={
												styles.listHeading +
												' pigment-design-list-heading'
											}
										>
											{ record.status === 'live'
												? __(
														'Published',
														'pigment'
													)
												: __(
														'Drafts',
														'pigment'
													) }
										</div>
									) }
									<Button
										className={ styles.choice + ' pigment-design-choice' }
										aria-label={
											designDisplayName(
												record
											) +
											' ' +
											( record.status === 'live'
												? __(
														'Live',
														'pigment'
													)
												: __(
														'Draft',
														'pigment'
													) )
										}
										aria-pressed={
											design.id === record.id
										}
										disabled={ busy }
										onClick={ () => {
											onSwitch(
												String( record.id )
											);
											onClose();
										} }
									>
										<span className={ styles.choiceName + ' pigment-design-choice-name' }>
											{ designDisplayName(
												record
											) }
										</span>
										<DesignState live={ record.status === 'live' }>
											{ record.status === 'live'
												? __(
														'Live',
														'pigment'
													)
												: __(
														'Draft',
														'pigment'
													) }
										</DesignState>
										{ design.id === record.id && (
											<ChromeIcon name="check" />
										) }
									</Button>
								</Fragment>
							) ) }
					</div>
					<div
						className={
							styles.menuActions +
							' ' +
							styles.create +
							' pigment-draft-menu-actions pigment-design-new'
						}
					>
						<Button
							disabled={ busy || ! onNew }
							title={ __(
								'Start from live styles',
								'pigment'
							) }
							onClick={ () => {
								onNew();
								onClose();
							} }
						>
							<ChromeIcon name="plus" />
							{ __( 'Create draft', 'pigment' ) }
						</Button>
					</div>
				</div>
			) }
		/>
	);
}

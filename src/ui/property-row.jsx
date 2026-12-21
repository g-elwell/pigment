import { Button, Dropdown } from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';
import { ChromeIcon } from './chrome-icon';
import { ChangeIndicator } from './change-indicator';
import { ChangeDetails, ChangeValues } from './change-list';
import styles from './property-row.module.css';
import { Disclosure } from './disclosure';

/* Source and reset affordance are consistent for every inspector property. */
export function PropertyRow( {
	name,
	source,
	sourceDetails,
	onReset,
	modified = false,
	savedValue,
	currentValue,
	onRestore,
	path,
	wide = false,
	settingToggle = false,
	setting = settingToggle,
	inheritedValue,
	mobileCompact = false,
	children,
} ) {
	const sourceLabel = {
		inherited: __( 'Inherited', 'pigment' ),
		unset: __( 'No override', 'pigment' ),
		override: __( 'Override', 'pigment' ),
	}[ source ];
	const tracksChanges = !! ( path || onRestore || modified );
	const layout = wide
		? styles.complex + ' is-complex'
		: styles.compact + ' is-compact';
	return (
		<div
			className={
				styles.row +
				' pigment-field ' +
				( setting ? styles.setting + ' ' : '' ) +
				( tracksChanges ? styles.tracked + ' ' : '' ) +
				( settingToggle ? styles.toggle + ' is-toggle' : layout ) +
				( mobileCompact && ! setting
					? ' ' + styles.mobileCompact + ' is-mobile-compact'
					: '' )
			}
			data-source={ source }
			data-pigment-change-path={
				path ? JSON.stringify( path ) : undefined
			}
		>
			<div className={ styles.heading + ' pigment-field-heading' }>
				{ modified && (
					<Dropdown
						contentClassName="pigment-change-popover"
						popoverProps={ { offset: 8, shift: true } }
						renderToggle={ ( { isOpen, onToggle } ) => (
							<Button
								showTooltip
								className={
									styles.changeDetail +
									' pigment-change-detail'
								}
								aria-expanded={ isOpen }
								onClick={ onToggle }
								label={ sprintf(
									/* translators: %s: property name. */
									__(
										'Inspect unsaved change: %s',
										'pigment'
									),
									name
								) }
							>
								<ChangeIndicator />
							</Button>
						) }
						renderContent={ ( { onClose } ) => (
							<ChangeDetails popover title={ name }>
								<ChangeValues
									before={ savedValue }
									after={ currentValue }
								/>
								<Button
									variant="secondary"
									onClick={ () => {
										onRestore?.();
										onClose();
									} }
									disabled={ ! onRestore }
								>
									{ __( 'Restore saved value', 'pigment' ) }
								</Button>
							</ChangeDetails>
						) }
					/>
				) }
				<div className={ styles.label + ' pigment-property-label' }>
					<strong>{ name }</strong>
					{ sourceDetails || ( setting && source ) ? (
						<Dropdown
							contentClassName="pigment-change-popover"
							popoverProps={ { offset: 8, shift: true } }
							renderToggle={ ( { isOpen, onToggle } ) => (
								<Button
									variant="link"
									className={
										styles.source +
										' ' +
										styles.sourceLink +
										' pigment-property-source-link is-' +
										source
									}
									aria-expanded={ isOpen }
									aria-description={ sourceLabel }
									onClick={ onToggle }
									onKeyDown={ ( event ) => {
										if (
											isOpen &&
											event.key === 'Escape'
										) {
											event.preventDefault();
											event.stopPropagation();
											onToggle();
										}
									} }
									aria-label={ sprintf(
										/* translators: %s: property name. */
										__( 'Style sources: %s', 'pigment' ),
										name
									) }
								>
									{ setting || source === 'override' ? (
										<ChromeIcon name="layers" />
									) : (
										sourceLabel
									) }
								</Button>
							) }
							renderContent={ ( { onClose } ) => (
								<ChangeDetails
									popover
									title={ __( 'Style sources', 'pigment' ) }
								>
									{ setting ? (
										<>
											<strong>{ name }</strong>
											<span>{ sourceLabel }</span>
											{ source === 'override' &&
												typeof inheritedValue ===
													'boolean' && (
													<span>
														{ inheritedValue
															? __(
																	'Inherited value: On',
																	'pigment'
																)
															: __(
																	'Inherited value: Off',
																	'pigment'
																) }
													</span>
												) }
											{ source === 'override' &&
												[ 'string', 'number' ].includes(
													typeof inheritedValue
												) && (
													<span>
														{ sprintf(
															/* translators: %s: inherited setting. */
															__(
																'Inherited value: %s',
																'pigment'
															),
															inheritedValue
														) }
													</span>
												) }
										</>
									) : (
										sourceDetails( onClose )
									) }
								</ChangeDetails>
							) }
						/>
					) : (
						source &&
						source !== 'override' && (
							<span
								className={
									styles.source +
									' pigment-property-source is-' +
									source
								}
							>
								{ sourceLabel }
							</span>
						)
					) }
				</div>
				{ onReset && (
					<Button
						className={ styles.reset + ' pigment-property-reset' }
						variant="tertiary"
						label={ __( 'Reset', 'pigment' ) + ': ' + name }
						title={ __( 'Reset to inherited value', 'pigment' ) }
						onClick={ onReset }
					>
						<ChromeIcon name="reset" />
					</Button>
				) }
			</div>
			<div className={ styles.control + ' pigment-property-control' }>
				{ children }
			</div>
		</div>
	);
}

export function PropertyDetails( { label, children } ) {
	return (
		<Disclosure title={ label } className="pigment-property-complex">
			{ children }
		</Disclosure>
	);
}

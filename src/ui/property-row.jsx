import { Button, Dropdown } from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';
import { ChromeIcon } from './chrome-icon';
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
	const tracksChanges = !! ( path || onRestore || modified || onReset );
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
				<div className={ styles.label + ' pigment-property-label' }>
					<strong>{ name }</strong>
					{ sourceDetails ||
					( setting && source ) ||
					onReset ||
					modified ? (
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
									{ setting ||
									! sourceLabel ||
									source === 'override' ? (
										<ChromeIcon name="layers" />
									) : (
										sourceLabel
									) }
								</Button>
							) }
							renderContent={ ( { onClose } ) => (
								<ChangeDetails popover title={ name }>
									{ setting ? (
										<>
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
										sourceDetails?.( onClose )
									) }
									{ modified && (
										<ChangeValues
											before={ savedValue }
											after={ currentValue }
										/>
									) }
									{ onReset && (
										<Button
											variant="secondary"
											onClick={ () => {
												onReset();
												onClose();
											} }
										>
											{ __(
												'Reset to inherited value',
												'pigment'
											) }
										</Button>
									) }
									{ modified && onRestore && (
										<Button
											variant="secondary"
											onClick={ () => {
												onRestore();
												onClose();
											} }
										>
											{ __(
												'Restore saved value',
												'pigment'
											) }
										</Button>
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

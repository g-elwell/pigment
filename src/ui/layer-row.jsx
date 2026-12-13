import { Button, Icon } from '@wordpress/components';
import { useId } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { ChromeIcon } from './chrome-icon';
import { ChangeIndicator } from './change-indicator';
import styles from './layer-row.module.css';

/* A disclosure list, not an ARIA tree: selection and expansion are separate
 * native buttons. Each disclosure controls its own nested list. */
export function LayerRow( {
	active,
	expanded,
	onToggle,
	onSelect,
	name,
	icon = 'block',
	nativeIcon,
	kind = 'block',
	containsSelection = false,
	modified = false,
	children,
} ) {
	const id = useId();
	const listId = id + '-layers';
	const descriptionId = id + '-selection';
	const isFrame = kind === 'frame';
	let disclosureLabel;
	if ( isFrame && expanded ) {
		disclosureLabel = sprintf(
			/* translators: %s: frame name. */
			__( 'Collapse frame: %s', 'pigment' ),
			name
		);
	} else if ( isFrame ) {
		disclosureLabel = sprintf(
			/* translators: %s: frame name. */
			__( 'Expand frame: %s', 'pigment' ),
			name
		);
	} else if ( expanded ) {
		disclosureLabel = sprintf(
			/* translators: %s: block name. */
			__( 'Collapse block: %s', 'pigment' ),
			name
		);
	} else {
		disclosureLabel = sprintf(
			/* translators: %s: block name. */
			__( 'Expand block: %s', 'pigment' ),
			name
		);
	}
	return (
		<li
			className={
				isFrame ? styles.frame + ' pigment-frame-layer' : undefined
			}
		>
			<div
				className={
					styles.row +
					' pigment-layer-row' +
					( active || containsSelection
						? ' ' + styles.selected
						: '' ) +
					( active ? ' ' + styles.active + ' is-active' : '' ) +
					( containsSelection
						? ' ' + styles.contains + ' contains-selection'
						: '' )
				}
			>
				{ onToggle ? (
					<Button
						className={ styles.toggle + ' pigment-layer-toggle' }
						label={ disclosureLabel }
						aria-expanded={ !! expanded }
						aria-controls={ listId }
						onClick={ onToggle }
					>
						<ChromeIcon
							name={ expanded ? 'chevronDown' : 'chevronRight' }
						/>
					</Button>
				) : (
					<span
						className={ styles.indent + ' pigment-layer-indent' }
						aria-hidden="true"
					/>
				) }
				<Button
					className={ styles.name + ' pigment-layer-name' }
					aria-pressed={ !! active }
					aria-describedby={
						containsSelection ? descriptionId : undefined
					}
					onClick={ onSelect }
					title={ name }
				>
					{ nativeIcon ? (
						<span
							className={
								styles.nativeIcon + ' pigment-native-block-icon'
							}
							aria-hidden="true"
						>
							<Icon icon={ nativeIcon } size={ 16 } />
						</span>
					) : (
						<ChromeIcon name={ icon } />
					) }
					<span className={ styles.label + ' pigment-layer-label' }>
						{ name }
					</span>
					{ modified && <ChangeIndicator /> }
				</Button>
				{ containsSelection && (
					<span id={ descriptionId } hidden>
						{ __( 'Contains the selected element', 'pigment' ) }
					</span>
				) }
			</div>
			{ onToggle && (
				<ul
					id={ listId }
					className={ styles.tree + ' pigment-layer-tree' }
					hidden={ ! expanded }
				>
					{ expanded && children }
				</ul>
			) }
		</li>
	);
}

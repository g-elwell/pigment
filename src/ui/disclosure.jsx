import { PanelBody } from '@wordpress/components';
import { ChromeIcon } from './chrome-icon';
import styles from './disclosure.module.css';

/* Simple disclosures retain native summary keyboard behaviour, controlled
 * open state and toggle events. Inspector sections retain WP PanelBody
 * lifecycle and scroll-to-open behaviour. Both use the same header recipe. */
export function Disclosure( { title, children, className = '', ...props } ) {
	return (
		<details
			{ ...props }
			className={ styles.details + ' pigment-disclosure ' + className }
		>
			<summary
				className={ styles.trigger + ' pigment-disclosure-trigger' }
			>
				<span className={ styles.label }>{ title }</span>
				<span className={ styles.chevron } aria-hidden="true">
					<ChromeIcon name="chevronRight" />
				</span>
			</summary>
			<div className={ styles.content }>{ children }</div>
		</details>
	);
}

export function DisclosureSection( { className = '', title, ...props } ) {
	return (
		<PanelBody
			{ ...props }
			title={
				<span className={ styles.sectionLabel }>
					<span className={ styles.label }>{ title }</span>
					<span className={ styles.chevron } aria-hidden="true">
						<ChromeIcon name="chevronRight" />
					</span>
				</span>
			}
			className={
				styles.section + ' pigment-disclosure-section ' + className
			}
		/>
	);
}

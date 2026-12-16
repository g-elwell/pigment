import { Button } from '@wordpress/components';
import { useId, useState } from '@wordpress/element';
import { ChromeIcon } from './chrome-icon';
import styles from './disclosure.module.css';

// One disclosure primitive. Section is a presentation/layout variant, not
// a second accordion implementation. Controlled expansion belongs to callers.
export function Disclosure( {
	title,
	children,
	className = '',
	section = false,
	open,
	initialOpen = false,
	onToggle,
	...props
} ) {
	const [ localOpen, setLocalOpen ] = useState( initialOpen );
	const expanded = open ?? localOpen;
	const id = useId();
	return (
		<div
			{ ...props }
			className={
				styles.disclosure +
				' pigment-disclosure ' +
				className +
				( section
					? ' ' + styles.section + ' pigment-disclosure-section'
					: '' ) +
				( expanded ? ' is-opened' : '' )
			}
		>
			<Button
				className={ styles.trigger + ' pigment-disclosure-trigger' }
				aria-expanded={ expanded }
				aria-controls={ id }
				onClick={ () => {
					if ( open === undefined ) {
						setLocalOpen( ! expanded );
					}
					onToggle?.( ! expanded );
				} }
			>
				<span className={ styles.label }>{ title }</span>
				<span
					className={ styles.chevron + ' pigment-disclosure-chevron' }
					aria-hidden="true"
				>
					<ChromeIcon name="chevronRight" />
				</span>
			</Button>
			<div id={ id } className={ styles.content } hidden={ ! expanded }>
				{ ( ! section || expanded ) && children }
			</div>
		</div>
	);
}

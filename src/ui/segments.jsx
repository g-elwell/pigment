import { Children } from '@wordpress/element';
import styles from './segments.module.css';

// Native buttons retain their accessible labels and pressed state. The track
// owns the single selected surface, including when no preset matches.
export function Segments( { label, className = '', children } ) {
	const options = Children.toArray( children );
	const selected = options.findIndex(
		( option ) => option.props?.[ 'aria-pressed' ] === true
	);
	return (
		<div
			className={ styles.group + ' pigment-segments ' + className }
			role="group"
			aria-label={ label }
			style={ {
				'--pigment-segment-count': options.length,
				'--pigment-segment-index': Math.max( 0, selected ),
			} }
			data-selected={ selected >= 0 ? 'true' : 'false' }
		>
			<span
				className={ styles.indicator + ' pigment-segment-indicator' }
				aria-hidden="true"
			/>
			{ options }
		</div>
	);
}

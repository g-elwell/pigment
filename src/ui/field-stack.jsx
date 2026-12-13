import styles from './field-stack.module.css';

// Shared field layout; the variant preserves the native control treatment.
export function FieldStack( { variant = 'value', className = '', children } ) {
	const hook = {
		value: 'pigment-value-field',
		custom: 'pigment-value-custom',
		box: 'pigment-box-field',
	}[ variant ];
	return (
		<div
			className={
				[ styles.stack, styles[ variant ], hook, className ]
					.filter( Boolean )
					.join( ' ' )
			}
		>
			{ children }
		</div>
	);
}

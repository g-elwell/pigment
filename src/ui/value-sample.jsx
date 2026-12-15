import styles from './value-sample.module.css';

export function ValueSample( { definition, value, presetName } ) {
	if (
		typeof value !== 'string' ||
		! window.CSS.supports( definition.css || 'width', value ) ||
		/url\s*\(/i.test( value )
	) {
		return null;
	}
	let style = {};
	let content = 'Aa';
	const property = definition.css;
	if ( property === 'border-radius' ) {
		style = { borderRadius: value };
		content = '';
	} else if ( property === 'background-image' ) {
		style = { backgroundImage: value };
		content = '';
	} else if ( property === 'box-shadow' ) {
		style = { boxShadow: value };
		content = '';
	} else if ( property === 'text-shadow' ) {
		style = { textShadow: value };
	} else if ( property === 'font-family' ) {
		style = { fontFamily: value, fontSize: 'var(--pigment-text-title)' };
		content = 'Aa Bb Cc 123';
	} else if ( property === 'font-size' ) {
		return (
			<span className={ styles.size + ' pigment-value-sample' }>
				<span
					aria-hidden="true"
					className={ styles.glyph }
					style={ { fontSize: value } }
				>
					Aa
				</span>
				<span className={ styles.description } title={ value }>
					{ presetName && <strong>{ presetName }</strong> }
					{ value }
				</span>
			</span>
		);
	} else if ( property === 'aspect-ratio' ) {
		style = { aspectRatio: value, width: 'auto', maxWidth: '100%' };
		content = '';
	} else {
		return null;
	}
	return (
		<span
			aria-hidden="true"
			className={ styles.sample + ' pigment-value-sample' }
			style={ style }
		>
			{ content }
		</span>
	);
}

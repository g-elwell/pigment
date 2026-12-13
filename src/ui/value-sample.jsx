import styles from './value-sample.module.css';

export function ValueSample( { definition, value } ) {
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
		style = { fontFamily: value };
	} else if ( property === 'font-size' ) {
		style = { fontSize: value };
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

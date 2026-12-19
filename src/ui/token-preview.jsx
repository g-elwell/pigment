import styles from './token-preview.module.css';

export function TokenPreview( { type, item } ) {
	const value = item[ type.field ];
	const safeGradient =
		typeof value === 'string' &&
		/^(?:repeating-)?(?:linear|radial|conic)-gradient\(/i.test( value ) &&
		! /url\s*\(/i.test( value );
	const size = typeof value === 'string' ? value : undefined;
	let style = {};
	let content = null;
	if ( type.field === 'color' ) {
		style = { backgroundColor: value };
	} else if ( type.field === 'gradient' ) {
		style = { backgroundImage: safeGradient ? value : undefined };
	} else if ( type.field === 'fontFamily' ) {
		content = (
			<span style={ { fontFamily: value, fontSize: '24px' } }>Aa</span>
		);
	} else if ( type.field === 'size' && type.path[ 0 ] === 'typography' ) {
		content = <span style={ { fontSize: size, lineHeight: 1.1 } }>Aa</span>;
	} else if ( type.field === 'size' ) {
		content = (
			<span
				className={ styles.spacingSample + ' pigment-spacing-sample' }
				style={ { width: size } }
			/>
		);
	} else if ( type.field === 'shadow' ) {
		content = (
			<span
				className={ styles.shadowSample + ' pigment-shadow-sample' }
				style={ { boxShadow: value } }
			/>
		);
	} else if ( type.field === 'colors' ) {
		content = (
			<span
				className={ styles.duotoneSample + ' pigment-duotone-sample' }
			>
				{ ( Array.isArray( value ) ? value : [] ).map(
					( color, index ) => (
						<span
							key={ index }
							style={ { backgroundColor: color } }
						/>
					)
				) }
			</span>
		);
	}
	return (
		<span
			aria-hidden="true"
			className={
				styles.preview +
				' pigment-token-preview is-' +
				type.path.join( '-' ) +
				( type.path.join( '-' ) === 'spacing-spacingSizes'
					? ' ' + styles.spacing
					: '' )
			}
			style={ style }
		>
			{ content }
		</span>
	);
}

export function TokenSummary( { rows, type } ) {
	const samples = rows.filter( ( row ) => row.available );
	if (
		! samples.length ||
		! [ 'color', 'gradient', 'colors', 'fontFamily', 'size' ].includes(
			type.field
		)
	) {
		return null;
	}
	return (
		<span aria-hidden="true" className={ styles.summary }>
			{ samples
				.slice( 0, type.path[ 0 ] === 'typography' ? 2 : 4 )
				.map( ( { item } ) => (
					<TokenPreview
						key={ item.slug }
						type={ type }
						item={ item }
					/>
				) ) }
		</span>
	);
}

export function colourReference( value ) {
	return (
		/^var:preset\|color\|([^|]+)$/.exec( value || '' )?.[ 1 ] ||
		/^var\(\s*--wp--preset--color--([\w-]+)\s*\)$/.exec(
			value || ''
		)?.[ 1 ]
	);
}

export function isLiteralColour( value ) {
	return (
		typeof value === 'string' &&
		! /\bvar\s*\(/i.test( value ) &&
		! /^(?:inherit|initial|unset|revert|revert-layer|currentcolor)$/i.test(
			value
		) &&
		window.CSS.supports( 'color', value )
	);
}

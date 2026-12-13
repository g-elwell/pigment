module.exports = {
	// Resolve the installed WordPress Scripts default under pnpm.
	extends: [ require.resolve( '@wordpress/scripts/config/.stylelintrc.json' ) ],
	overrides: [
		{
			files: [ 'src/**/*.module.css' ],
			rules: {
				'max-nesting-depth': 2,
				'selector-max-specificity': '0,3,0',
				'selector-max-combinators': 2,
				'selector-max-id': 0,
				'declaration-no-important': true,
				'no-duplicate-selectors': true,
				'declaration-block-no-duplicate-properties': true,
				'color-no-hex': true,
				'color-named': 'never',
				'declaration-property-value-disallowed-list': {
					'/^(?:color|background(?:-color)?|border(?:-color)?|outline(?:-color)?|box-shadow|text-shadow|fill|stroke)$/': [
						'/\\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\\(/',
					],
					'/^(?:font-size|font-weight|line-height|letter-spacing)$/': [
						'/^-?\\d/',
					],
					'/^(?:padding|margin|gap|row-gap|column-gap|border-radius)(?:-[a-z-]+)?$/': [
						'/(?:^|\\s)-?(?:[1-9]\\d*(?:\\.\\d+)?|0\\.\\d+)(?:px|rem|em)(?:\\s|$)/',
					],
				},
				'selector-pseudo-class-no-unknown': [
					true,
					{ ignorePseudoClasses: [ 'global', 'local' ] },
				],
			},
		},
	],
};

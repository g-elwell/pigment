export const PRESET_FIELDS = {
	color: { path: [ 'color', 'palette' ], key: 'color' },
	gradient: { path: [ 'color', 'gradients' ], key: 'gradient' },
	'font-size': { path: [ 'typography', 'fontSizes' ], key: 'size' },
	'font-family': {
		path: [ 'typography', 'fontFamilies' ],
		key: 'fontFamily',
	},
	spacing: { path: [ 'spacing', 'spacingSizes' ], key: 'size' },
	shadow: { path: [ 'shadow', 'presets' ], key: 'shadow' },
	'text-shadow': {
		path: [ 'typography', 'textShadowPresets' ],
		key: 'textShadow',
	},
	'border-radius': { path: [ 'border', 'radiusSizes' ], key: 'size' },
	dimension: { path: [ 'dimensions', 'dimensionSizes' ], key: 'size' },
	'aspect-ratio': { path: [ 'dimensions', 'aspectRatios' ], key: 'ratio' },
	duotone: { path: [ 'color', 'duotone' ], key: 'colors' },
};

export const choices = ( values ) =>
	values.map( ( value ) => ( { value, label: value } ) );
const enumFields = {
	'typography.fontStyle': [ 'normal', 'italic', 'oblique' ],
	'typography.fontWeight': [
		'100',
		'200',
		'300',
		'400',
		'500',
		'600',
		'700',
		'800',
		'900',
		'normal',
		'bold',
		'lighter',
		'bolder',
	],
	'typography.textAlign': [
		'start',
		'left',
		'center',
		'right',
		'end',
		'justify',
	],
	'typography.textDecoration': [
		'none',
		'underline',
		'overline',
		'line-through',
	],
	'typography.textTransform': [
		'none',
		'uppercase',
		'lowercase',
		'capitalize',
	],
	'typography.writingMode': [ 'horizontal-tb', 'vertical-rl', 'vertical-lr' ],
	'border.style': [
		'none',
		'solid',
		'dashed',
		'dotted',
		'double',
		'groove',
		'ridge',
		'inset',
		'outset',
		'hidden',
	],
	'outline.style': [
		'none',
		'solid',
		'dashed',
		'dotted',
		'double',
		'groove',
		'ridge',
		'inset',
		'outset',
		'auto',
	],
	'background.backgroundPosition': [
		'center center',
		'left top',
		'center top',
		'right top',
		'left center',
		'right center',
		'left bottom',
		'center bottom',
		'right bottom',
	],
	'background.backgroundRepeat': [
		'no-repeat',
		'repeat',
		'repeat-x',
		'repeat-y',
		'round',
		'space',
	],
	'background.backgroundSize': [ 'auto', 'cover', 'contain' ],
	'background.backgroundAttachment': [ 'scroll', 'fixed', 'local' ],
	'background.backgroundClip': [
		'border-box',
		'padding-box',
		'content-box',
		'text',
	],
};
const cssName = ( name ) =>
	name.replace( /[A-Z]/g, ( char ) => '-' + char.toLowerCase() );
export const dimension = ( css, preset, unitless = false ) => ( {
	kind: 'dimension',
	css,
	preset,
	unitless,
} );
const preset = ( css, key ) => ( { kind: 'preset', css, preset: key } );
const styleFields = {
	'color.text': { kind: 'colour' },
	'color.background': { kind: 'colour' },
	'color.gradient': preset( 'background-image', 'gradient' ),
	'background.gradient': preset( 'background-image', 'gradient' ),
	'border.color': { kind: 'colour' },
	'outline.color': { kind: 'colour' },
	'border.radius': {
		kind: 'radius',
		css: 'border-radius',
		preset: 'border-radius',
	},
	'border.width': dimension( 'border-width' ),
	'outline.width': dimension( 'outline-width' ),
	'outline.offset': dimension( 'outline-offset' ),
	'spacing.padding': { kind: 'box', css: 'padding', preset: 'spacing' },
	'spacing.margin': { kind: 'box', css: 'margin', preset: 'spacing' },
	'spacing.blockGap': {
		kind: 'box',
		css: 'gap',
		preset: 'spacing',
		axes: true,
	},
	'typography.fontFamily': preset( 'font-family', 'font-family' ),
	'typography.fontSize': dimension( 'font-size', 'font-size' ),
	'typography.lineHeight': dimension( 'line-height', undefined, true ),
	'typography.letterSpacing': dimension( 'letter-spacing' ),
	'typography.textIndent': dimension( 'text-indent' ),
	'typography.textColumns': { kind: 'number', css: 'column-count' },
	'typography.textShadow': preset( 'text-shadow', 'text-shadow' ),
	'dimensions.aspectRatio': preset( 'aspect-ratio', 'aspect-ratio' ),
	'dimensions.width': dimension( 'width', 'dimension' ),
	'dimensions.height': dimension( 'height', 'dimension' ),
	'dimensions.minWidth': dimension( 'min-width', 'dimension' ),
	'dimensions.minHeight': dimension( 'min-height', 'dimension' ),
	'background.backgroundImage': { kind: 'image' },
	'filter.duotone': { kind: 'duotone', preset: 'duotone' },
	shadow: preset( 'box-shadow', 'shadow' ),
};
const booleanSettings = {
	background: [
		'backgroundClip',
		'backgroundImage',
		'backgroundSize',
		'gradient',
	],
	border: [ 'color', 'radius', 'style', 'width' ],
	color: [
		'background',
		'custom',
		'customDuotone',
		'customGradient',
		'defaultDuotone',
		'defaultGradients',
		'defaultPalette',
		'link',
		'heading',
		'button',
		'caption',
		'text',
	],
	dimensions: [
		'aspectRatio',
		'defaultAspectRatios',
		'height',
		'minHeight',
		'minWidth',
		'width',
	],
	layout: [ 'allowEditing', 'allowCustomContentAndWideSize' ],
	lightbox: [ 'enabled', 'allowEditing' ],
	position: [ 'fixed', 'sticky' ],
	blockVisibility: [ 'allowEditing' ],
	spacing: [
		'customSpacingSize',
		'defaultSpacingSizes',
		'blockGap',
		'margin',
		'padding',
	],
	shadow: [ 'defaultPresets' ],
	typography: [
		'customFontSize',
		'defaultFontSizes',
		'dropCap',
		'fontStyle',
		'fontWeight',
		'letterSpacing',
		'lineHeight',
		'textAlign',
		'textColumns',
		'textDecoration',
		'textTransform',
		'textShadow',
		'defaultTextShadowPresets',
		'writingMode',
	],
};

export function fieldDefinition( mode, group, name ) {
	if ( mode === 'settings' ) {
		if (
			( booleanSettings[ group ] || [] ).includes( name ) ||
			[ 'appearanceTools', 'useRootPaddingAwareAlignments' ].includes(
				name
			)
		) {
			return { kind: 'boolean' };
		}
		if (
			group === 'viewport' ||
			( group === 'layout' &&
				[ 'contentSize', 'wideSize' ].includes( name ) )
		) {
			return dimension( 'width' );
		}
		if ( group === 'typography' && name === 'fluid' ) {
			return { kind: 'fluid' };
		}
		if ( group === 'spacing' && name === 'spacingScale' ) {
			return { kind: 'scale' };
		}
		if ( group === 'typography' && name === 'textIndent' ) {
			return {
				kind: 'setting-choice',
				options: [ 'false', 'true', 'subsequent' ],
			};
		}
		if ( group === 'spacing' && name === 'units' ) {
			return { kind: 'units' };
		}
		return null;
	}
	const key = group ? group + '.' + name : name;
	if ( enumFields[ key ] ) {
		return {
			kind: 'choice',
			css: cssName( name === 'style' ? group + '-style' : name ),
			options: enumFields[ key ],
		};
	}
	return styleFields[ key ] || null;
}

// Literal length grammar shared by the native spacing and border adapters.
export const simpleLength =
	/^(?:-?\d*\.?\d+(?:px|em|rem|%|vw|vh|ch|vmin|vmax)|0)$/;

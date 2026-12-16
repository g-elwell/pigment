import { PropertySources } from './property-sources';
import {
	PanelSearch,
	PanelMessage,
	PanelTitle,
	SectionListLabel,
} from './ui/panel-content';
import { Disclosure, DisclosureSection } from './ui/disclosure';
import { CodeField } from './ui/editor-dialog';
import { ResponsiveValueField } from './ui/responsive-value-field';
import {
	Button,
	TextControl,
	TextareaControl,
	ToggleControl,
	Notice,
	SearchControl,
} from '@wordpress/components';
import { Fragment, useEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { CreateToken } from './ui/create-token';
import { TokenPreview } from './ui/token-preview';
import { TokenGrid, TokenTile, TokenOrigin } from './ui/token-grid';
import {
	TokenEditor,
	TokenDetail,
	TokenTitle,
	TokenClose,
	TokenLayers,
} from './ui/token-editor';
import { reviewPanel } from './change-review';
import { NativeBorderField, supportsNativeBorder } from './ui/native';
import {
	PropertyRow,
	FieldStack,
	PropertyDetails,
	ChangeDetails,
	ChangeIndicator,
	ChromeIcon,
	ColourField,
	ValueField,
	BoxField,
	UnitsField,
	DuotoneField,
	ImageValueField,
	StructuredSettingsField,
	PRESET_FIELDS,
	TokenGroup,
	fieldDefinition,
} from './ui';
import {
	isObject,
	readPath,
	fieldValue,
	updatePreset,
	removePreset,
	designTokenRows,
	groupTokens,
	writeTokenList,
	hasChangesAtPath,
} from './document';

export { DesignOverview } from './ui/design-overview';

const sectionIcons = {
	color: 'palette',
	typography: 'text',
	spacing: 'spacing',
	dimensions: 'frame',
	layout: 'layout',
	border: 'block',
	shadow: 'shadow',
	filter: 'filter',
	outline: 'outline',
	background: 'image',
	position: 'position',
};
const sectionOrder = [
	'color',
	'typography',
	'spacing',
	'dimensions',
	'layout',
	'border',
	'shadow',
	'filter',
	'outline',
	'background',
	'position',
];
const isEssential = ( key ) =>
	[ 'color', 'typography', 'spacing' ].includes( key );
const rank = ( key ) =>
	sectionOrder.includes( key )
		? sectionOrder.indexOf( key )
		: sectionOrder.length;
function sectionLabel( key ) {
	if ( key === 'background' ) {
		return __( 'Background image', 'pigment' );
	}
	return key === 'color' ? __( 'Colour', 'pigment' ) : label( key );
}
const styleGroups = {
	color: [ 'text', 'background', 'gradient' ],
	typography: [
		'fontFamily',
		'fontSize',
		'fontStyle',
		'fontWeight',
		'lineHeight',
		'letterSpacing',
		'textAlign',
		'textDecoration',
		'textTransform',
		'writingMode',
		'textIndent',
		'textColumns',
		'textShadow',
	],
	spacing: [ 'blockGap', 'padding', 'margin' ],
	border: [
		'color',
		'radius',
		'style',
		'width',
		'top',
		'right',
		'bottom',
		'left',
	],
	outline: [ 'color', 'offset', 'style', 'width' ],
	dimensions: [ 'aspectRatio', 'width', 'height', 'minWidth', 'minHeight' ],
	background: [
		'backgroundImage',
		'backgroundPosition',
		'backgroundSize',
		'backgroundRepeat',
		'backgroundAttachment',
		'backgroundClip',
		'gradient',
	],
	filter: [ 'duotone' ],
};
const settingGroups = {
	color: [
		'background',
		'text',
		'link',
		'custom',
		'customGradient',
		'defaultPalette',
		'defaultGradients',
		'defaultDuotone',
	],
	typography: [
		'customFontSize',
		'defaultFontSizes',
		'fontStyle',
		'fontWeight',
		'letterSpacing',
		'lineHeight',
		'textDecoration',
		'textTransform',
		'fluid',
	],
	spacing: [
		'blockGap',
		'margin',
		'padding',
		'customSpacingSize',
		'defaultSpacingSizes',
		'units',
		'spacingScale',
	],
	layout: [
		'contentSize',
		'wideSize',
		'allowEditing',
		'allowCustomContentAndWideSize',
	],
	border: [ 'color', 'radius', 'style', 'width' ],
	dimensions: [ 'aspectRatio', 'minHeight' ],
	position: [ 'sticky' ],
	background: [ 'backgroundImage', 'backgroundSize' ],
};
const label = ( name ) =>
	name
		.replace( /([a-z])([A-Z])/g, '$1 $2' )
		.replace( /^./, ( first ) => first.toUpperCase() );
const objectFields = new Set( [
	'padding',
	'margin',
	'radius',
	'backgroundImage',
	'spacingScale',
	'units',
	'duotone',
	'fluid',
	'custom',
	'palette',
	'gradients',
	'fontSizes',
	'fontFamilies',
	'radiusSizes',
	'dimensionSizes',
	'aspectRatios',
	'textShadowPresets',
	'presets',
	'spacingSizes',
	'viewport',
	'blockVisibility',
] );

function JSONField( { title, value, onChange } ) {
	const [ text, setText ] = useState(
		JSON.stringify( value ?? {}, null, 2 )
	);
	const [ error, setError ] = useState( '' );
	return (
		<CodeField>
			<TextareaControl
				label={ title }
				value={ text }
				onChange={ setText }
				rows={ 6 }
			/>
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			<Button
				variant="secondary"
				onClick={ () => {
					try {
						onChange( JSON.parse( text ) );
						setError( '' );
					} catch ( e ) {
						setError( e.message );
					}
				} }
			>
				{ __( 'Apply JSON', 'pigment' ) }
			</Button>
		</CodeField>
	);
}

function Field( {
	blocks,
	onNavigate,
	name,
	path,
	document,
	effective,
	base,
	onChange,
	presets,
	schemaType,
	savedDocument,
	onRestore,
	changes = [],
} ) {
	const own = readPath( document, path );
	const inherited = readPath( base, path );
	const group =
		path[ path.length - 2 ] === path[ 0 ] ||
		[ 'blocks', 'elements' ].includes( path[ path.length - 3 ] )
			? ''
			: path[ path.length - 2 ];
	const definition = fieldDefinition( path[ 0 ], group, name );
	const resolved = readPath( effective, path ) ?? inherited;
	const structured =
		[ 'box', 'radius', 'fluid', 'scale' ].includes( definition?.kind ) ||
		( path[ 0 ] === 'styles' &&
			group === 'border' &&
			[ 'top', 'right', 'bottom', 'left' ].includes( name ) );
	const value = structured
		? fieldValue( own, resolved, inherited )
		: ( own ?? resolved );
	const isColor = definition?.kind === 'colour';
	const selectedTokens = presets[ definition?.preset ] || [];
	const units =
		readPath( effective, [ 'settings', 'spacing', 'units' ] ) ||
		readPath( base, [ 'settings', 'spacing', 'units' ] );
	const complex =
		isObject( schemaType ) ||
		Array.isArray( schemaType ) ||
		isObject( value ) ||
		Array.isArray( value ) ||
		( value === undefined && objectFields.has( name ) );
	const displayed =
		typeof value === 'number' || typeof value === 'string'
			? String( value )
			: '';
	const setValue = ( next ) => onChange( path, next );
	let source = 'unset';
	if ( own !== undefined ) {
		source = 'override';
	} else if ( value !== undefined ) {
		source = 'inherited';
	}
	const nameLabel = label( name );
	let control;
	if (
		path[ 0 ] === 'styles' &&
		group === 'border' &&
		[ 'top', 'right', 'bottom', 'left' ].includes( name ) &&
		! value?.ref &&
		( value === undefined || isObject( value ) )
	) {
		if ( supportsNativeBorder( value, presets.color ) ) {
			control = (
				<NativeBorderField
					key={ JSON.stringify( value ) }
					label={ nameLabel }
					value={ value }
					own={ own }
					onChange={ setValue }
				/>
			);
		} else {
			control = (
				<FieldStack>
					<ColourField
						label={ __( 'Colour', 'pigment' ) }
						value={ value?.color }
						tokens={ presets.color || [] }
						onChange={ ( next ) =>
							setValue( { ...( own || {} ), color: next } )
						}
					/>
					<ValueField
						label={ __( 'Width', 'pigment' ) }
						definition={ fieldDefinition(
							'styles',
							'border',
							'width'
						) }
						value={ value?.width }
						units={ units }
						onChange={ ( next ) =>
							setValue( { ...( own || {} ), width: next } )
						}
					/>
					<ValueField
						label={ __( 'Style', 'pigment' ) }
						definition={ fieldDefinition(
							'styles',
							'border',
							'style'
						) }
						value={ value?.style }
						onChange={ ( next ) =>
							setValue( { ...( own || {} ), style: next } )
						}
					/>
				</FieldStack>
			);
		}
	} else if (
		[ 'fluid', 'scale', 'setting-choice' ].includes( definition?.kind )
	) {
		control = (
			<StructuredSettingsField
				label={ nameLabel }
				kind={ definition.kind }
				value={ value }
				own={ own }
				onChange={ setValue }
			/>
		);
	} else if (
		definition?.kind === 'boolean' ||
		schemaType === 'boolean' ||
		typeof value === 'boolean'
	) {
		control = (
			<ToggleControl
				label={ nameLabel }
				hideLabelFromVision
				checked={ Boolean( value ) }
				onChange={ setValue }
			/>
		);
	} else if (
		( definition?.kind === 'radius' || definition?.kind === 'box' ) &&
		! value?.ref
	) {
		control = (
			<BoxField
				label={ nameLabel }
				value={ value }
				own={ own }
				definition={ definition }
				tokens={ selectedTokens }
				units={ units }
				onChange={ setValue }
			/>
		);
	} else if ( definition?.kind === 'units' ) {
		control = <UnitsField value={ value } onChange={ setValue } />;
	} else if (
		definition?.kind === 'duotone' &&
		( value === undefined || Array.isArray( value ) )
	) {
		control = (
			<DuotoneField
				colours={ presets.color || [] }
				label={ nameLabel }
				value={ value }
				tokens={ selectedTokens }
				onChange={ setValue }
			/>
		);
	} else if ( definition?.kind === 'image' && ! value?.ref ) {
		control = (
			<ImageValueField
				key={ JSON.stringify( value ) }
				label={ nameLabel }
				value={ value }
				onChange={ setValue }
			/>
		);
	} else if (
		! complex &&
		definition &&
		! isColor &&
		definition.kind !== 'image'
	) {
		control = (
			<ResponsiveValueField
				hideLabelFromVision
				label={ nameLabel }
				value={ value }
				definition={ definition }
				tokens={ selectedTokens }
				units={ units }
				onChange={ setValue }
			/>
		);
	} else if (
		complex ||
		( path[ 0 ] === 'styles' &&
			group === 'border' &&
			[ 'top', 'right', 'bottom', 'left' ].includes( name ) )
	) {
		control = (
			<PropertyDetails label={ __( 'Edit value (JSON)', 'pigment' ) }>
				<JSONField
					key={ JSON.stringify( value ) }
					title={ nameLabel }
					value={ value }
					onChange={ setValue }
				/>
			</PropertyDetails>
		);
	} else if ( isColor ) {
		control = (
			<ColourField
				label={ nameLabel }
				value={ displayed }
				tokens={ presets.color || [] }
				onChange={ setValue }
			/>
		);
	} else {
		control = (
			<TextControl
				label={ nameLabel }
				hideLabelFromVision
				value={ displayed }
				onChange={ ( next ) =>
					setValue( next === '' ? undefined : next )
				}
			/>
		);
	}
	return (
		<PropertyRow
			path={ path }
			name={ nameLabel }
			source={ source }
			sourceDetails={
				onNavigate &&
				path[ 0 ] === 'styles' &&
				( [ 'typography', 'spacing', 'border' ].includes( group ) ||
					( group === 'color' &&
						[ 'background', 'text' ].includes( name ) ) )
					? ( close ) => (
							<PropertySources
								path={ path }
								base={ base }
								document={ document }
								blocks={ blocks }
								resolved={ resolved }
								onOpen={ ( next ) => {
									close();
									onNavigate( { path: next } );
								} }
							/>
						)
					: undefined
			}
			modified={ hasChangesAtPath( changes, path ) }
			savedValue={ readPath( savedDocument || {}, path ) }
			currentValue={ own }
			onRestore={ onRestore ? () => onRestore( path ) : undefined }
			onReset={
				own === undefined ? undefined : () => setValue( undefined )
			}
			mobileCompact={
				! complex &&
				!! definition &&
				[
					'dimension',
					'number',
					'preset',
					'choice',
					'boolean',
					'colour',
				].includes( definition.kind ) &&
				! [ 'text-align', 'background-position' ].includes(
					definition.css
				)
			}
			wide={
				complex ||
				!! definition ||
				( group === 'border' &&
					[ 'top', 'right', 'bottom', 'left' ].includes( name ) )
			}
		>
			{ control }
		</PropertyRow>
	);
}

const tokenTypes = [
	{
		path: [ 'color', 'palette' ],
		name: __( 'Colours', 'pigment' ),
		field: 'color',
	},
	{
		path: [ 'color', 'gradients' ],
		name: __( 'Gradients', 'pigment' ),
		field: 'gradient',
		initial: 'linear-gradient(90deg, #000, #fff)',
	},
	{
		path: [ 'typography', 'fontSizes' ],
		name: __( 'Font sizes', 'pigment' ),
		field: 'size',
		initial: '1rem',
	},
	{
		path: [ 'typography', 'fontFamilies' ],
		name: __( 'Font families', 'pigment' ),
		field: 'fontFamily',
		initial: 'system-ui',
	},
	{
		path: [ 'spacing', 'spacingSizes' ],
		name: __( 'Spacing', 'pigment' ),
		field: 'size',
		initial: '1rem',
	},
	{
		path: [ 'shadow', 'presets' ],
		name: __( 'Shadows', 'pigment' ),
		field: 'shadow',
		initial: '0 4px 12px #0003',
	},
	{
		path: [ 'color', 'duotone' ],
		name: __( 'Duotone', 'pigment' ),
		field: 'colors',
		initial: [ '#222222', '#ffffff' ],
	},
	{
		path: [ 'border', 'radiusSizes' ],
		name: __( 'Border radii', 'pigment' ),
		field: 'size',
		initial: '8px',
		definition: { kind: 'radius', css: 'border-radius' },
	},
	{
		path: [ 'dimensions', 'dimensionSizes' ],
		name: __( 'Dimensions', 'pigment' ),
		field: 'size',
		initial: '100px',
		definition: { kind: 'dimension', css: 'width' },
	},
	{
		path: [ 'dimensions', 'aspectRatios' ],
		name: __( 'Aspect ratios', 'pigment' ),
		field: 'ratio',
		initial: '16/9',
		definition: { kind: 'preset', css: 'aspect-ratio' },
	},
	{
		path: [ 'typography', 'textShadowPresets' ],
		name: __( 'Text shadows', 'pigment' ),
		field: 'textShadow',
		initial: '1px 1px 2px #0003',
		definition: { kind: 'preset', css: 'text-shadow' },
	},
];
const originLabel = ( origin ) =>
	( {
		default: __( 'WordPress default', 'pigment' ),
		blocks: __( 'Block defaults', 'pigment' ),
		theme: __( 'Theme (resolved)', 'pigment' ),
		custom: __( 'Design override', 'pigment' ),
	} )[ origin ];
const displayToken = ( value ) =>
	Array.isArray( value ) ? value.join( ' / ' ) : String( value ?? '' );

function Tokens( {
	type,
	document,
	base,
	onChange,
	panel,
	presetFlags,
	changes = [],
	onRestore,
	changesOnly = false,
	reviewRequest,
} ) {
	const path = [ 'settings', ...type.path ];
	const current = readPath( document, path );
	const custom = Array.isArray( current?.custom ) ? current.custom : [];
	const list = Array.isArray( current ) ? current : custom;
	const allRows = designTokenRows( base, document, type.path, presetFlags );
	const tokenChanges = changes.filter(
		( entry ) =>
			entry.tokenSlug !== undefined && hasChangesAtPath( [ entry ], path )
	);
	const tokenChange = ( slug ) =>
		tokenChanges.find( ( entry ) => entry.tokenSlug === slug );
	const rows = changesOnly
		? allRows.filter( ( entry ) => tokenChange( entry.item.slug ) )
		: allRows;
	const removed = tokenChanges.filter(
		( entry ) =>
			entry.kind === 'removed' &&
			! allRows.some( ( row ) => row.item.slug === entry.tokenSlug )
	);
	const [ creating, setCreating ] = useState( false );
	const [ selected, setSelected ] = useState( '' );
	const [ anchor, setAnchor ] = useState( null );
	const [ narrow, setNarrow ] = useState(
		() => window.matchMedia( '(max-width: 900px)' ).matches
	);
	useEffect( () => {
		const media = window.matchMedia( '(max-width: 900px)' );
		const change = () => setNarrow( media.matches );
		media.addEventListener( 'change', change );
		return () => media.removeEventListener( 'change', change );
	}, [] );
	const close = () => {
		setSelected( '' );
		setAnchor( null );
	};
	const save = ( next ) => onChange( path, writeTokenList( current, next ) );
	const row = rows.find( ( entry ) => entry.item.slug === selected );
	const item = row?.item;
	const inherited = row?.layers
		.filter( ( layer ) => layer.origin !== 'custom' )
		.at( -1 );
	const change = ( updates ) =>
		save( updatePreset( list, item.slug, { ...item, ...updates } ) );
	return (
		<DisclosureSection title={ type.name } { ...panel }>
			<div data-pigment-change-path={ JSON.stringify( path ) }>
				{ groupTokens( rows ).map( ( group ) => (
					<TokenGroup
						key={ group.group }
						group={ group.group }
						initialOpen={ group.items.some(
							( entry ) =>
								entry.item.slug === reviewRequest?.tokenSlug &&
								hasChangesAtPath( [ reviewRequest ], path )
						) }
						reveal={ group.items.some(
							( entry ) => entry.item.slug === selected
						) }
					>
						<TokenGrid>
							{ group.items.map( ( entry ) => (
								<TokenTile
									key={ entry.item.slug }
									data-pigment-change-path={ JSON.stringify(
										path
									) }
									data-pigment-token-slug={ entry.item.slug }
									selected={ selected === entry.item.slug }
									onClick={ ( event ) => {
										if ( selected === entry.item.slug ) {
											close();
										} else {
											setAnchor( event.currentTarget );
											setSelected( entry.item.slug );
										}
									} }
									aria-pressed={
										selected === entry.item.slug
									}
								>
									<TokenPreview
										type={ type }
										item={ entry.item }
									/>
									<span>
										{ entry.item.name || entry.item.slug }
										{ tokenChange( entry.item.slug ) && (
											<ChangeIndicator />
										) }
									</span>
									<small
										title={ displayToken(
											entry.item[ type.field ]
										) }
									>
										{ displayToken(
											entry.item[ type.field ]
										) }
									</small>
									<TokenOrigin>
										{ entry.origin === 'custom' &&
											entry.group !== 'custom' &&
											__( 'Override', 'pigment' ) }
										{ ! entry.available &&
											__(
												'Disabled by design',
												'pigment'
											) }
									</TokenOrigin>
								</TokenTile>
							) ) }
						</TokenGrid>
					</TokenGroup>
				) ) }
				{ removed.length > 0 && (
					<ChangeDetails>
						<strong>{ __( 'Removed tokens', 'pigment' ) }</strong>
						{ removed.map( ( entry ) => (
							<div
								key={ entry.tokenSlug }
								data-pigment-change-path={ JSON.stringify(
									path
								) }
								data-pigment-token-slug={ entry.tokenSlug }
							>
								<span>
									{ entry.before.name || entry.tokenSlug }
								</span>{ ' ' }
								<Button
									variant="tertiary"
									disabled={ ! onRestore }
									onClick={ () =>
										onRestore(
											entry.path,
											entry.tokenSlug,
											entry.kind
										)
									}
								>
									{ __( 'Restore token', 'pigment' ) }
								</Button>
							</div>
						) ) }
					</ChangeDetails>
				) }
				{ item && (
					<TokenEditor
						narrow={ narrow }
						anchor={ anchor }
						onClose={ close }
					>
						<TokenDetail>
							<TokenTitle>
								<strong>{ item.name || item.slug }</strong>
								<code>{ item.slug }</code>
								<TokenClose
									label={ __(
										'Close token editor',
										'pigment'
									) }
									onClick={ close }
								>
									×
								</TokenClose>
							</TokenTitle>
							<TextControl
								label={ __( 'Name', 'pigment' ) }
								value={ item.name || '' }
								onChange={ ( name ) => change( { name } ) }
							/>
							{ type.field === 'colors' &&
								( Array.isArray( item.colors )
									? item.colors
									: []
								).map( ( color, index ) => (
									<ColourField
										key={ index }
										label={
											__( 'Colour', 'pigment' ) +
											' ' +
											( index + 1 )
										}
										value={ color }
										allowTokens={ false }
										inline
										onChange={ ( value ) =>
											change( {
												colors: item.colors.map(
													( existing, position ) =>
														position === index
															? value
															: existing
												),
											} )
										}
									/>
								) ) }
							{ type.field === 'color' && (
								<ColourField
									label={ __( 'Value', 'pigment' ) }
									value={ item.color }
									allowTokens={ false }
									inline
									onChange={ ( color ) =>
										change( { color } )
									}
								/>
							) }
							{ ! [ 'color', 'colors' ].includes(
								type.field
							) && (
								<ValueField
									label={ __( 'Value', 'pigment' ) }
									value={ item[ type.field ] }
									definition={
										type.definition || {
											kind:
												type.field === 'size'
													? 'dimension'
													: 'preset',
											css: {
												gradient: 'background-image',
												fontFamily: 'font-family',
												shadow: 'box-shadow',
												size:
													type.path[ 0 ] ===
													'typography'
														? 'font-size'
														: 'padding',
											}[ type.field ],
										}
									}
									allowTokens={ false }
									onChange={ ( value ) =>
										change( { [ type.field ]: value } )
									}
								/>
							) }
							{ ! row.available && (
								<Notice status="info" isDismissible={ false }>
									{ __(
										'This WordPress preset is disabled for selection by the current design. Existing references are preserved.',
										'pigment'
									) }
								</Notice>
							) }
							<Disclosure
								title={ __( 'Source layers', 'pigment' ) }
							>
								<TokenLayers>
									{ [ ...row.layers ]
										.reverse()
										.map( ( layer ) => (
											<div key={ layer.origin }>
												<span>
													{ originLabel(
														layer.origin
													) }
													{ layer.origin ===
													row.origin
														? ' · ' +
															__(
																'Current',
																'pigment'
															)
														: '' }
												</span>
												<code>
													{ displayToken(
														layer.item[ type.field ]
													) }
												</code>
											</div>
										) ) }
								</TokenLayers>
							</Disclosure>
							{ tokenChange( item.slug ) && onRestore && (
								<Button
									variant="secondary"
									onClick={ () => {
										const entry = tokenChange( item.slug );
										onRestore(
											entry.path,
											entry.tokenSlug,
											entry.kind
										);
										close();
									} }
								>
									{ __( 'Restore saved token', 'pigment' ) }
								</Button>
							) }
							{ row.origin === 'custom' && (
								<Button
									variant="secondary"
									isDestructive={ ! inherited }
									onClick={ () => {
										save( removePreset( list, item.slug ) );
										if ( ! inherited ) {
											close();
										}
									} }
								>
									{ inherited
										? __(
												'Reset to inherited value',
												'pigment'
											)
										: __( 'Remove token', 'pigment' ) }
								</Button>
							) }
						</TokenDetail>
					</TokenEditor>
				) }
				<Button
					variant="tertiary"
					onClick={ ( event ) => {
						setAnchor( event.currentTarget );
						setCreating( true );
					} }
				>
					<ChromeIcon name="plus" />
					{ __( 'Add token', 'pigment' ) }
				</Button>
				{ creating && (
					<CreateToken
						onClose={ () => setCreating( false ) }
						type={ type }
						onCreate={ ( nextSlug, preset ) => {
							if (
								allRows.some(
									( entry ) => entry.item.slug === nextSlug
								)
							) {
								throw new Error(
									__( 'This slug already exists.', 'pigment' )
								);
							}
							save( updatePreset( list, nextSlug, preset ) );
							setCreating( false );
							if ( type.field !== 'color' ) {
								setSelected( nextSlug );
							}
						} }
					/>
				) }
			</div>
		</DisclosureSection>
	);
}
export default function Inspector( {
	blocks,
	onNavigate,
	target,
	mode,
	document,
	base,
	effective,
	onChange,
	schema,
	panelExpansion,
	setPanelExpansion,
	savedDocument,
	onRestore,
	changes = [],
	reviewRequest,
} ) {
	const [ localExpansion, setLocalExpansion ] = useState( {} );
	const expanded = panelExpansion ?? localExpansion;
	const setExpanded = setPanelExpansion ?? setLocalExpansion;
	const [ search, setSearch ] = useState( '' );
	const [ filterChanges, setChangesOnly ] = useState( false );
	const hasRelevantChanges =
		mode === 'tokens'
			? tokenTypes.some( ( type ) =>
					hasChangesAtPath( changes, [ 'settings', ...type.path ] )
				) || hasChangesAtPath( changes, [ 'settings', 'custom' ] )
			: hasChangesAtPath( changes, [ mode, ...target ] );
	const changesOnly = hasRelevantChanges && filterChanges;
	useEffect( () => {
		if ( ! hasRelevantChanges ) {
			setChangesOnly( false );
		}
	}, [ hasRelevantChanges ] );
	const [ reviewDismissed, setReviewDismissed ] = useState( false );
	let requestedPanel = reviewPanel( reviewRequest );
	const query = search.trim().toLowerCase();
	const panel = ( name, reveal = false ) => {
		const key = mode + ':' + name;
		return {
			opened:
				reveal ||
				( ! reviewDismissed && name === requestedPanel ) ||
				!! expanded[ key ],
			onToggle: ( opened ) => {
				if ( ! reveal ) {
					if ( name === requestedPanel ) {
						setReviewDismissed( true );
					}
					setExpanded( ( current ) => ( {
						...current,
						[ key ]: opened,
					} ) );
				}
			},
		};
	};
	const matches = ( group, name ) =>
		( ! query ||
			(
				sectionLabel( group ) +
				' ' +
				label( group ) +
				' ' +
				label( name )
			)
				.toLowerCase()
				.includes( query ) ) &&
		( ! changesOnly ||
			hasChangesAtPath( changes, [
				mode,
				...target,
				...( group ? [ group ] : [] ),
				name,
			] ) );
	const panelTitle = ( title, path, icon ) => (
		<PanelTitle icon={ icon }>
			{ title }
			{ hasChangesAtPath( changes, path ) && <ChangeIndicator /> }
		</PanelTitle>
	);
	const changeProps = {
		savedDocument,
		onRestore,
		changes,
		blocks,
		onNavigate,
	};
	const presets = Object.fromEntries(
		Object.entries( PRESET_FIELDS ).map( ( [ type, metadata ] ) => {
			return [
				type,
				designTokenRows(
					base,
					document,
					metadata.path,
					schema?.presetFlags,
					target
				)
					.filter( ( row ) => row.available )
					.map( ( row ) => ( {
						...row.item,
						pigmentGroup: row.group,
					} ) ),
			];
		} )
	);
	if ( mode === 'tokens' ) {
		return (
			<>
				{ hasRelevantChanges && (
					<PanelSearch>
						<Button
							variant="tertiary"
							aria-pressed={ changesOnly }
							onClick={ () => setChangesOnly( ! changesOnly ) }
						>
							{ __( 'Show changes only', 'pigment' ) }
						</Button>
					</PanelSearch>
				) }
				{ tokenTypes
					.filter(
						( type ) =>
							! changesOnly ||
							hasChangesAtPath( changes, [
								'settings',
								...type.path,
							] )
					)
					.filter(
						( type ) =>
							! schema?.settings ||
							( readPath(
								schema.settings,
								type.path.slice( 0, 1 )
							) &&
								Object.hasOwn(
									readPath(
										schema.settings,
										type.path.slice( 0, 1 )
									),
									type.path[ 1 ]
								) )
					)
					.map( ( type ) => (
						<Tokens
							{ ...changeProps }
							changesOnly={ changesOnly }
							reviewRequest={ reviewRequest }
							key={ type.name }
							type={ type }
							panel={ {
								...panel( type.path.join( '/' ), changesOnly ),
								title: panelTitle( type.name, [
									'settings',
									...type.path,
								] ),
							} }
							document={ document }
							base={ base }
							presetFlags={ schema?.presetFlags }
							effective={ effective }
							onChange={ onChange }
						/>
					) ) }
				{ ( ! changesOnly ||
					hasChangesAtPath( changes, [ 'settings', 'custom' ] ) ) && (
					<DisclosureSection
						title={ panelTitle(
							__( 'Custom variables', 'pigment' ),
							[ 'settings', 'custom' ]
						) }
						{ ...panel( 'custom', changesOnly ) }
					>
						<Field
							{ ...changeProps }
							name="custom"
							path={ [ 'settings', 'custom' ] }
							document={ document }
							base={ base }
							effective={ effective }
							onChange={ onChange }
							presets={ presets }
						/>
					</DisclosureSection>
				) }
			</>
		);
	}
	const prefix = [ mode, ...target ];
	const fallback = mode === 'settings' ? settingGroups : styleGroups;
	const definitions = schema?.[ mode ] || {
		...( mode === 'styles' ? { shadow: null, css: null } : {} ),
		...Object.fromEntries(
			Object.entries( fallback ).map( ( [ group, fields ] ) => [
				group,
				Object.fromEntries(
					fields.map( ( field ) => [ field, null ] )
				),
			] )
		),
	};
	requestedPanel = reviewPanel( reviewRequest, definitions );
	const groups = Object.entries( definitions )
		.sort( ( [ a ], [ b ] ) => rank( a ) - rank( b ) )
		.filter(
			( [ group, fields ] ) =>
				isObject( fields ) &&
				! [ 'blocks', 'elements', 'variations' ].includes( group ) &&
				Object.entries( fields ).some(
					( [ name, marker ] ) =>
						( ! target.length || marker !== 'top' ) &&
						matches( group, name )
				)
		);
	const leaves = Object.entries( definitions ).filter(
		( [ group, fields ] ) =>
			! isObject( fields ) &&
			! [ 'blocks', 'elements', 'variations' ].includes( group ) &&
			matches( '', group )
	);
	return (
		<>
			<PanelSearch>
				<SearchControl
					label={ __( 'Search properties', 'pigment' ) }
					value={ search }
					onChange={ setSearch }
					__nextHasNoMarginBottom
				/>
				{ hasRelevantChanges && (
					<Button
						variant="tertiary"
						aria-pressed={ changesOnly }
						onClick={ () => setChangesOnly( ! changesOnly ) }
					>
						{ __( 'Show changes only', 'pigment' ) }
					</Button>
				) }
			</PanelSearch>
			{ ( query || changesOnly ) &&
				! groups.length &&
				! leaves.length && (
					<PanelMessage variant="search">
						{ __( 'No matching properties.', 'pigment' ) }
					</PanelMessage>
				) }
			{ groups.map( ( [ group, fields ], index ) => (
				<Fragment key={ group }>
					{ mode === 'styles' &&
						! query &&
						! changesOnly &&
						( index === 0 ||
							isEssential( groups[ index - 1 ][ 0 ] ) !==
								isEssential( group ) ) && (
							<SectionListLabel>
								{ isEssential( group )
									? __( 'Essentials', 'pigment' )
									: __( 'Layout and effects', 'pigment' ) }
							</SectionListLabel>
						) }
					<DisclosureSection
						title={ panelTitle(
							sectionLabel( group ),
							[ ...prefix, group ],
							sectionIcons[ group ]
						) }
						{ ...panel( group, !! query || changesOnly ) }
					>
						{ Object.entries( fields )
							.filter(
								( [ name, marker ] ) =>
									( ! target.length || marker !== 'top' ) &&
									matches( group, name )
							)
							.map( ( [ name, marker ] ) => (
								<Field
									{ ...changeProps }
									key={ name }
									name={ name }
									path={ [ ...prefix, group, name ] }
									document={ document }
									effective={ effective }
									base={ base }
									onChange={ onChange }
									presets={ presets }
									schemaType={ marker }
								/>
							) ) }
					</DisclosureSection>
				</Fragment>
			) ) }
			{ ! query && ! changesOnly && (
				<SectionListLabel>
					{ __( 'Advanced', 'pigment' ) }
				</SectionListLabel>
			) }
			{ leaves.length > 0 && (
				<DisclosureSection
					title={ __( 'Additional properties', 'pigment' ) }
					{ ...panel( 'additional', !! query || changesOnly ) }
				>
					{ leaves
						.filter(
							( [ name, marker ] ) =>
								( ! target.length || marker !== 'top' ) &&
								( ! target.length ||
									! [
										'viewport',
										'blockVisibility',
									].includes( name ) )
						)
						.map( ( [ name, marker ] ) => (
							<Field
								{ ...changeProps }
								key={ name }
								name={ name }
								path={ [ ...prefix, name ] }
								document={ document }
								effective={ effective }
								base={ base }
								onChange={ onChange }
								presets={ presets }
								schemaType={ marker }
							/>
						) ) }
				</DisclosureSection>
			) }
			<DisclosureSection
				title={ __( 'Advanced target JSON', 'pigment' ) }
				{ ...panel( 'advanced' ) }
			>
				<div data-pigment-change-fallback>
					<JSONField
						key={ JSON.stringify( readPath( document, prefix ) ) }
						title={ __( 'Overrides only', 'pigment' ) }
						value={ readPath( document, prefix ) || {} }
						onChange={ ( next ) => {
							if ( ! isObject( next ) ) {
								throw new Error( 'Expected an object.' );
							}
							onChange( prefix, next );
						} }
					/>
				</div>
			</DisclosureSection>
		</>
	);
}

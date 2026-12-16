import { Button, Notice, TextControl } from '@wordpress/components';
import { useEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { readPath, updatePreset, removePreset, writeTokenList } from '../document';
import { ColourField } from './colour-field';
import { ValueField } from './value-field';
import { Disclosure } from './disclosure';
import { TokenEditor, TokenDetail, TokenTitle, TokenClose, TokenLayers } from './token-editor';

const originLabel = ( origin ) =>
	( {
		default: __( 'WordPress default', 'pigment' ),
		blocks: __( 'Block defaults', 'pigment' ),
		theme: __( 'Theme (resolved)', 'pigment' ),
		custom: __( 'Design override', 'pigment' ),
	} )[ origin ];
export const displayToken = ( value ) =>
	Array.isArray( value ) ? value.join( ' / ' ) : String( value ?? '' );

// Both the overview and Tokens edit the same native token definition through
// this component, preserving its origin, slug and existing draft semantics.
export function TokenDefinitionEditor( { type, row, document, onChange, changeEntry, onRestore, anchor, onClose: close } ) {
	const [ narrow, setNarrow ] = useState(
		() => window.matchMedia( '(max-width: 900px)' ).matches
	);
	useEffect( () => {
		const media = window.matchMedia( '(max-width: 900px)' );
		const change = () => setNarrow( media.matches );
		media.addEventListener( 'change', change );
		return () => media.removeEventListener( 'change', change );
	}, [] );
	const path = [ 'settings', ...type.path ];
	const current = readPath( document, path );
	const list = Array.isArray( current ) ? current : ( Array.isArray( current?.custom ) ? current.custom : [] );
	const item = row.item;
	const inherited = row.layers.filter( ( layer ) => layer.origin !== 'custom' ).at( -1 );
	const save = ( next ) => onChange( path, writeTokenList( current, next ) );
	const change = ( updates ) => save( updatePreset( list, item.slug, { ...item, ...updates } ) );
	return (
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
				{ changeEntry && onRestore && (
					<Button
						variant="secondary"
						onClick={ () => {
							const entry = changeEntry;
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
	);
}

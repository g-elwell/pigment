import {
	Button,
	ColorPicker,
	ColorIndicator,
	Modal,
	Popover,
	SearchControl,
	TextControl,
} from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { groupTokens } from '../document';
import { ChromeIcon } from './chrome-icon';
import { TokenGroup } from './token-group';
import styles from './colour-field.module.css';

function colourReference( value ) {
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

function ColourSwatch( { colour } ) {
	return (
		<span
			className={ styles.swatch + ' pigment-colour-swatch' }
			aria-hidden="true"
		>
			{ isLiteralColour( colour ) && (
				<ColorIndicator colorValue={ colour } />
			) }
		</span>
	);
}

function CustomColour( { initialValue, onApply, allowExpressions } ) {
	const [ draft, setDraft ] = useState( initialValue || '' );
	const value = draft.trim();
	const valid =
		isLiteralColour( value ) ||
		( allowExpressions &&
			! colourReference( value ) &&
			window.CSS.supports( 'color', value ) );
	const hex = /^#(?:[\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i.test(
		value
	)
		? value
		: '#000000';
	return (
		<div className={ styles.custom + ' pigment-colour-custom' }>
			<ColorPicker color={ hex } onChange={ setDraft } enableAlpha />
			<TextControl
				label={ __( 'CSS colour', 'pigment' ) }
				value={ draft }
				onChange={ setDraft }
				help={ __(
					'Enter a colour or use the picker above.',
					'pigment'
				) }
			/>
			<Button
				variant="primary"
				disabled={ ! valid }
				onClick={ () => onApply( value ) }
			>
				{ __( 'Apply colour', 'pigment' ) }
			</Button>
		</div>
	);
}

function ColourChooser( { value, tokens, onChange, allowTokens, onClose } ) {
	const slug = colourReference( value );
	const selected = tokens.find( ( token ) => token.slug === slug );
	const hasTokens = allowTokens && tokens.length > 0;
	const [ mode, setMode ] = useState(
		hasTokens && ( slug || ! value ) ? 'tokens' : 'custom'
	);
	const [ query, setQuery ] = useState( '' );
	const choose = ( next ) => {
		onChange( next );
		onClose?.();
	};
	const matches = tokens.filter( ( token ) =>
		( ( token.name || '' ) + ' ' + token.slug + ' ' + token.color )
			.toLowerCase()
			.includes( query.trim().toLowerCase() )
	);
	return (
		<div className={ styles.chooser + ' pigment-colour-chooser' }>
			{ hasTokens && (
				<div
					className={ styles.modes + ' pigment-colour-modes' }
					role="group"
					aria-label={ __( 'Colour source', 'pigment' ) }
				>
					<Button
						aria-pressed={ mode === 'tokens' }
						onClick={ () => setMode( 'tokens' ) }
					>
						{ __( 'Tokens', 'pigment' ) }
					</Button>
					<Button
						aria-pressed={ mode === 'custom' }
						onClick={ () => setMode( 'custom' ) }
					>
						{ __( 'Custom', 'pigment' ) }
					</Button>
				</div>
			) }
			{ hasTokens && mode === 'tokens' && (
				<>
					<SearchControl
						label={ __( 'Search colour tokens', 'pigment' ) }
						hideLabelFromVision
						placeholder={ __( 'Search tokens…', 'pigment' ) }
						value={ query }
						onChange={ setQuery }
					/>
					<div className="pigment-colour-groups">
						{ groupTokens(
							matches,
							( token ) => token.pigmentGroup
						).map( ( group ) => (
							<TokenGroup
								key={ group.group }
								group={ group.group }
								reveal={
									!! query.trim() ||
									group.items.some(
										( token ) => token.slug === slug
									)
								}
							>
								<div
									className={
										styles.options +
										' pigment-colour-options'
									}
								>
									{ group.items.map( ( token ) => (
										<Button
											key={ token.slug }
											className={
												styles.option +
												' pigment-colour-option'
											}
											aria-pressed={ slug === token.slug }
											onClick={ () =>
												choose(
													'var:preset|color|' +
														token.slug
												)
											}
										>
											<ColourSwatch
												colour={ token.color }
											/>
											<span
												className={
													styles.optionLabel +
													' pigment-colour-option-label'
												}
											>
												<strong>
													{ token.name || token.slug }
												</strong>
												<small>{ token.color }</small>
											</span>
										</Button>
									) ) }
								</div>
							</TokenGroup>
						) ) }
						{ ! matches.length && (
							<p className="pigment-muted">
								{ __(
									'No matching colour tokens.',
									'pigment'
								) }
							</p>
						) }
					</div>
				</>
			) }
			{ ( ! hasTokens || mode === 'custom' ) && (
				<CustomColour
					key={ value }
					initialValue={ slug ? selected?.color : value }
					onApply={ choose }
					allowExpressions={ allowTokens }
				/>
			) }
		</div>
	);
}

/* Controlled colour field for Pigment chrome. Literal-only inline mode is
 * used when defining a palette or duotone, not when referencing a token. */
export function ColourField( {
	label,
	value,
	tokens = [],
	onChange,
	allowTokens = true,
	inline = false,
	disabled = false,
} ) {
	const [ anchor, setAnchor ] = useState( null );
	const slug = colourReference( value );
	const token = tokens.find( ( item ) => item.slug === slug );
	let display = value || __( 'Not set', 'pigment' );
	let description = __( 'Custom colour', 'pigment' );
	if ( slug ) {
		display = token?.name || slug;
		description = token
			? __( 'Linked token', 'pigment' )
			: __( 'Missing token', 'pigment' );
	} else if ( ! value ) {
		description = __( 'Choose colour', 'pigment' );
	}
	const close = () => setAnchor( null );
	const chooser = (
		<ColourChooser
			value={ value }
			tokens={ tokens }
			onChange={ onChange }
			allowTokens={ allowTokens }
			onClose={ inline ? undefined : close }
		/>
	);
	if ( inline ) {
		return (
			<fieldset
				className={ styles.inline + ' pigment-colour-inline' }
				disabled={ disabled }
			>
				<legend>{ label }</legend>
				{ chooser }
			</fieldset>
		);
	}
	const narrow = window.matchMedia( '(max-width: 900px)' ).matches;
	return (
		<div className="pigment-colour-field">
			<Button
				className={ styles.trigger + ' pigment-colour-trigger' }
				variant="secondary"
				aria-label={ label }
				aria-expanded={ !! anchor }
				aria-haspopup="dialog"
				disabled={ disabled }
				onClick={ ( event ) =>
					setAnchor( anchor ? null : event.currentTarget )
				}
			>
				<ColourSwatch colour={ slug ? token?.color : value } />
				<span
					className={
						styles.optionLabel + ' pigment-colour-option-label'
					}
				>
					<strong>{ display }</strong>
					<small>{ description }</small>
				</span>
				<ChromeIcon name="chevronDown" />
			</Button>
			{ anchor && narrow && (
				<Modal
					title={ label }
					className={ styles.modal + ' pigment-colour-modal' }
					onRequestClose={ close }
				>
					{ chooser }
				</Modal>
			) }
			{ anchor && ! narrow && (
				<Popover
					anchor={ anchor }
					placement="bottom-start"
					className={ styles.popover + ' pigment-colour-popover' }
					onClose={ close }
					focusOnMount="firstElement"
				>
					<div role="dialog" aria-label={ label }>
						{ chooser }
					</div>
				</Popover>
			) }
		</div>
	);
}

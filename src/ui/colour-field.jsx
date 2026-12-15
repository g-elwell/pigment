import { Segments } from './segments';
import { CustomColour } from './custom-colour';
import { PanelMessage } from './panel-content';
import {
	Button,
	ColorIndicator,
	Modal,
	Popover,
	SearchControl,
} from '@wordpress/components';
import { useEffect, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { groupTokens } from '../document';
import { ChromeIcon } from './chrome-icon';
import { TokenGroup } from './token-group';
import { colourReference, isLiteralColour } from './colour-value';
import styles from './colour-field.module.css';

export { isLiteralColour };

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

function ColourChooser( {
	value,
	tokens,
	onChange,
	allowTokens,
	onClose,
	renderActions,
} ) {
	const slug = colourReference( value );
	const selected = tokens.find( ( token ) => token.slug === slug );
	const hasTokens = allowTokens && tokens.length > 0;
	const [ mode, setMode ] = useState(
		hasTokens && ( slug || ! value ) ? 'tokens' : 'custom'
	);
	const [ draft, setDraft ] = useState( null );
	const [ query, setQuery ] = useState( '' );
	const selectedOption = useRef( null );
	useEffect( () => {
		if ( mode === 'tokens' && ! query ) {
			selectedOption.current?.scrollIntoView( { block: 'nearest' } );
		}
	}, [ mode, slug, query ] );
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
				<Segments
					className="pigment-colour-modes"
					label={ __( 'Colour source', 'pigment' ) }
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
				</Segments>
			) }
			{ hasTokens && mode === 'tokens' && (
				<>
					<SearchControl
						__nextHasNoMarginBottom
						label={ __( 'Search colour tokens', 'pigment' ) }
						hideLabelFromVision
						placeholder={ __( 'Search tokens…', 'pigment' ) }
						value={ query }
						onChange={ setQuery }
					/>
					<div className={ styles.groups + ' pigment-colour-groups' }>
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
											ref={
												slug === token.slug
													? selectedOption
													: undefined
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
											{ slug === token.slug && (
												<ChromeIcon name="check" />
											) }
										</Button>
									) ) }
								</div>
							</TokenGroup>
						) ) }
						{ ! matches.length && (
							<PanelMessage>
								{ __(
									'No matching colour tokens.',
									'pigment'
								) }
							</PanelMessage>
						) }
					</div>
				</>
			) }
			{ ( ! hasTokens || mode === 'custom' ) && (
				<CustomColour
					value={ draft ?? ( slug ? selected?.color : value ) ?? '' }
					setDraft={ setDraft }
					linked={ Boolean( slug ) }
					onApply={ choose }
					renderActions={ renderActions }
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
	renderActions,
	hideLabelFromVision = false,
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
			key={ value }
			value={ value }
			tokens={ tokens }
			onChange={ onChange }
			allowTokens={ allowTokens }
			onClose={ inline ? undefined : close }
			renderActions={ renderActions }
		/>
	);
	if ( inline ) {
		return (
			<fieldset
				className={ styles.inline + ' pigment-colour-inline' }
				disabled={ disabled }
			>
				<legend
					className={
						hideLabelFromVision ? styles.hiddenLegend : undefined
					}
				>
					{ label }
				</legend>
				{ chooser }
			</fieldset>
		);
	}
	const narrow = window.matchMedia( '(max-width: 900px)' ).matches;
	return (
		<div className="pigment-colour-field">
			<Button
				className={ styles.trigger + ' pigment-colour-trigger' }
				aria-label={ label }
				aria-description={ display + ', ' + description }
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
					offset={ 8 }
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

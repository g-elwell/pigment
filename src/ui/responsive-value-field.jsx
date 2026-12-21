import { Button, Modal } from '@wordpress/components';
import { useEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { ChromeIcon } from './chrome-icon';
import { PRESET_FIELDS } from './field-definitions';
import { ValueField, hasCustomValue, referencedSlug } from './value-field';
import { weightLabel } from './weight-label';
import styles from './responsive-value-field.module.css';

const mobileQuery = '(max-width: 900px)';

function displayValue( value, definition, tokens ) {
	const slug = referencedSlug( value, definition.preset );
	if ( slug ) {
		const token = tokens.find( ( item ) => item.slug === slug );
		const metadata = PRESET_FIELDS[ definition.preset ];
		return {
			name: token?.name || slug,
			detail: token
				? String( token[ metadata.key ] ?? '' )
				: __( 'Missing token', 'pigment' ),
		};
	}
	const literal = String( value ?? '' );
	if ( ! literal ) {
		return { name: __( 'Choose…', 'pigment' ) };
	}
	if ( definition.css === 'font-weight' ) {
		return { name: weightLabel( literal ) };
	}
	return { name: literal };
}

// Mobile presentation only. The existing editor owns all value validation,
// native preset identity and the explicit custom Apply boundary.
export function ResponsiveValueField( props ) {
	const [ narrow, setNarrow ] = useState(
		() => window.matchMedia( mobileQuery ).matches
	);
	const [ open, setOpen ] = useState( false );
	useEffect( () => {
		const media = window.matchMedia( mobileQuery );
		const update = () => {
			setNarrow( media.matches );
			if ( ! media.matches ) {
				setOpen( false );
			}
		};
		update();
		media.addEventListener( 'change', update );
		return () => media.removeEventListener( 'change', update );
	}, [] );
	const { label, value, definition, tokens = [], onChange } = props;
	if (
		! narrow ||
		props.presetOnly ||
		! hasCustomValue( definition ) ||
		[ 'text-align', 'background-position' ].includes( definition.css )
	) {
		return <ValueField { ...props } />;
	}
	const display = displayValue( value, definition, tokens );
	const close = () => setOpen( false );
	return (
		<div className={ styles.field }>
			<Button
				className={ styles.trigger + ' pigment-compact-value-trigger' }
				aria-label={ label }
				aria-description={ [ display.name, display.detail ]
					.filter( Boolean )
					.join( ', ' ) }
				aria-haspopup="dialog"
				aria-expanded={ open }
				onClick={ () => setOpen( true ) }
			>
				<span className={ styles.summary }>
					<strong title={ display.name }>{ display.name }</strong>
					{ display.detail && (
						<small title={ display.detail }>
							{ display.detail }
						</small>
					) }
				</span>
				<ChromeIcon name="chevronDown" />
			</Button>
			{ open && (
				<Modal
					title={ label }
					className={ styles.modal + ' pigment-compact-value-dialog' }
					onRequestClose={ close }
				>
					<ValueField
						{ ...props }
						hideLabelFromVision
						onChange={ ( next ) => {
							onChange( next );
							close();
						} }
					/>
				</Modal>
			) }
		</div>
	);
}

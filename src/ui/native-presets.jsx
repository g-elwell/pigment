import { ComboboxControl, FontSizePicker } from '@wordpress/components';
import { useState } from '@wordpress/element';

/* Slug mode is available in the pinned 6.9 package. The callback also
 * supplies the selected item; never infer a slug by matching a size. */
export function FontPresetField( { slug, tokens, onChange } ) {
	return (
		<FontSizePicker
			fontSizes={ tokens }
			value={ slug }
			valueMode="slug"
			disableCustomFontSizes
			withReset={ false }
			__next40pxDefaultSize
			onChange={ ( next, item ) => {
				if ( item?.slug ) {
					onChange( 'var:preset|font-size|' + item.slug );
				}
			} }
		/>
	);
}

export function SearchSelect( {
	label,
	value,
	options,
	onChange,
	allowReset = false,
} ) {
	const [ query, setQuery ] = useState( '' );
	const filtered = options.filter(
		( option ) =>
			option.value === value ||
			option.label.toLowerCase().includes( query.toLowerCase() )
	);
	if ( value && ! options.some( ( option ) => option.value === value ) ) {
		filtered.unshift( { label: value, value } );
	}
	return (
		<ComboboxControl
			label={ label }
			value={ value || null }
			options={ filtered }
			allowReset={ allowReset }
			onFilterValueChange={ setQuery }
			onChange={ ( next ) => {
				if ( next !== undefined && next !== null ) {
					onChange( next );
				} else if ( allowReset ) {
					onChange( '' );
				}
			} }
			__next40pxDefaultSize
		/>
	);
}

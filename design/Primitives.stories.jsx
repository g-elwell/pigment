import { Button, TextControl, TextareaControl, SearchControl, SelectControl, ToggleControl, Notice, Spinner } from '@wordpress/components';
import { useArgs } from 'storybook/preview-api';
import { useState } from '@wordpress/element';
import { SearchSelect, Segments } from '../src/ui';
import { FieldStack } from '../src/ui/field-stack';
import { NativeNumber } from '../src/ui/native';

export default { title: 'Primitives/Controls', args: { disabled: false, label: 'Action' }, argTypes: { disabled: { control: 'boolean' }, label: { control: 'text' } } };
export const Buttons = {
	args: { variant: 'primary', isBusy: false, isDestructive: false },
	argTypes: { variant: { control: 'select', options: [ 'primary', 'secondary', 'tertiary' ] } },
	render: ( args ) => (
		<div className="pigment-story-demo pigment-inspector">
			<div className="pigment-story-row">
				<Button { ...args }>{ args.label }</Button>
			</div>
			<div className="pigment-story-row">
				<Button variant="primary">Primary</Button>
				<Button variant="secondary">Secondary</Button>
				<Button variant="tertiary" aria-pressed>Selected</Button>
				<Button disabled>Disabled</Button>
				<Button isDestructive>Delete</Button>
			</div>
		</div>
	),
};
export const Inputs = { render: function Render() { const [ value, setValue ] = useState( '16px' ); const [ css, setCss ] = useState( 'line-height: 1.5;' ); const [ segment, setSegment ] = useState( 'a' ); const [ enabled, setEnabled ] = useState( true ); const [ other, setOther ] = useState( false ); return <div className="pigment-story-demo pigment-inspector"><FieldStack variant="form"><TextControl label="Text" value={ value } onChange={ setValue } /><TextareaControl label="Custom CSS" value={ css } onChange={ setCss } rows={ 3 } /><TextControl label="Disabled" disabled value="Unavailable" /><SelectControl label="Choice" options={ [ { label: 'Default', value: 'default' }, { label: 'Alternative', value: 'alt' } ] } /><Segments label="Mode"><Button aria-pressed={ segment === 'a' } onClick={ () => setSegment( 'a' ) }>Simple</Button><Button aria-pressed={ segment === 'b' } onClick={ () => setSegment( 'b' ) }>Advanced</Button></Segments><ToggleControl label="Enabled" checked={ enabled } onChange={ setEnabled } /><ToggleControl label="Off" checked={ other } onChange={ setOther } /><ToggleControl label="Unavailable" checked disabled /></FieldStack></div>; } };
export const Search = { render: function Render() { const [ value, setValue ] = useState( '' ); const [ content, setContent ] = useState( 'home' ); return <div className="pigment-story-demo"><SearchControl label="Search properties" value={ value } onChange={ setValue } /><SearchSelect label="Content" value={ content } options={ [ { label: 'Home', value: 'home' }, { label: 'About', value: 'about' }, { label: 'Contact', value: 'contact' } ] } onChange={ setContent } /></div>; } };
export const Numeric = { args: { value: '16px', dimension: true, label: 'Size', units: [ 'px', 'rem', '%' ] }, render: function Render() { const [ args, updateArgs ] = useArgs(); return <div className="pigment-story-demo"><NativeNumber { ...args } onChange={ ( value ) => updateArgs( { value } ) } /></div>; } };
export const Feedback = { render: () => <div className="pigment-story-demo"><Notice status="success" isDismissible={ false }>Draft saved.</Notice><Notice status="warning" isDismissible={ false }>Unpublished changes.</Notice><Notice status="error" isDismissible={ false }>Preview unavailable.</Notice><Spinner /></div> };

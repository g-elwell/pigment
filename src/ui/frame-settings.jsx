import { FieldStack } from './field-stack';
import { useState } from '@wordpress/element';
import {
	Button,
	Modal,
	SelectControl,
	TextControl,
} from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { SearchSelect } from './native';
import { DialogActions } from './dialog-actions';
import styles from './frame-settings.module.css';
import { Disclosure } from './disclosure';
import { Segments } from './segments';
import { FrameRendererControl } from './frame-renderer';

export const title = ( item ) =>
	item.title?.raw ||
	item.title?.rendered ||
	( typeof item.title === 'string' ? item.title : '' ) ||
	item.name ||
	item.slug ||
	String( item.id );
const options = ( items ) =>
	items.map( ( item ) => ( {
		label: title( item ),
		value: String( item.id ),
	} ) );
export const sourceOptions = [
	{ value: 'style-book', label: __( 'Style book', 'pigment' ) },
	{ value: 'block', label: __( 'Individual block', 'pigment' ) },
	{
		value: 'composition',
		label: __( 'Custom block composition', 'pigment' ),
	},
	{ value: 'pattern', label: __( 'Pattern', 'pigment' ) },
	{ value: 'template', label: __( 'Template', 'pigment' ) },
	{ value: 'part', label: __( 'Template part', 'pigment' ) },
	{ value: 'post', label: __( 'Post or page', 'pigment' ) },
	{ value: 'url', label: __( 'Site URL', 'pigment' ) },
];
export function sourceRecords( source, data ) {
	const collections = {
		post: data.posts,
		template: data.templates,
		part: data.parts,
		pattern: data.patterns,
	};
	return collections[ source ] || null;
}
export function FrameSettings( {
	frame,
	adding,
	contentOnly = false,
	generateName = adding,
	data,
	blockTypes,
	home,
	onApply,
	onClose,
} ) {
	const [ draft, setDraft ] = useState( () => ( {
		...frame,
		renderer: frame.source === 'url' ? 'frontend' : frame.renderer,
	} ) );
	const update = ( patch ) =>
		setDraft( ( current ) => ( { ...current, ...patch } ) );
	const records = sourceRecords( draft.source, data );
	const presets = [
		[ 390, __( 'Mobile', 'pigment' ) ],
		[ 768, __( 'Tablet', 'pigment' ) ],
		[ 1200, __( 'Desktop', 'pigment' ) ],
	];
	const sourceLabel = sourceOptions.find(
		( item ) => item.value === draft.source
	)?.label;
	const suggestedName = ( candidate ) => {
		const record = sourceRecords( candidate.source, data )?.find(
			( item ) => String( item.id ) === candidate.record
		);
		const blockTitle =
			candidate.source === 'block' &&
			blockTypes.find( ( item ) => item.name === candidate.block )?.title;
		const subject = record ? title( record ) : blockTitle;
		const label = sourceOptions.find(
			( item ) => item.value === candidate.source
		)?.label;
		const viewport =
			presets.find(
				( [ width ] ) => width === Number( candidate.width )
			)?.[ 1 ] || candidate.width + 'px';
		return ( subject || label ) + ' – ' + viewport;
	};
	const [ name, setName ] = useState(
		generateName || ( contentOnly && frame.name === suggestedName( frame ) )
			? null
			: frame.name
	);
	const frameName = name ?? suggestedName( draft );
	let dialogTitle = __( 'Edit frame', 'pigment' );
	if ( adding ) {
		dialogTitle = __( 'Add frame', 'pigment' );
	} else if ( contentOnly ) {
		dialogTitle = __( 'Choose preview content', 'pigment' );
	}
	return (
		<Modal
			title={ dialogTitle }
			onRequestClose={ onClose }
			className={ styles.dialog + ' pigment-frame-dialog' }
		>
			<FieldStack variant="form">
				<SelectControl
					label={ __( 'Source', 'pigment' ) }
					value={ draft.source }
					options={ sourceOptions }
					onChange={ ( source ) => {
						update( {
							source,
							record: '',
							renderer:
								source === 'url' ? 'frontend' : draft.renderer,
						} );
					} }
				/>
				{ draft.source === 'block' && (
					<SearchSelect
						key="block"
						label={ __( 'Block', 'pigment' ) }
						value={ draft.block }
						options={ blockTypes.map( ( item ) => ( {
							label: item.title || item.name,
							value: item.name,
						} ) ) }
						onChange={ ( block ) => update( { block } ) }
					/>
				) }
				{ records && (
					<SearchSelect
						key={ draft.source }
						label={ sourceLabel }
						value={ draft.record }
						options={ options( records ) }
						onChange={ ( record ) => update( { record } ) }
					/>
				) }
				{ draft.source === 'url' && (
					<TextControl
						label={ __( 'Same-site URL', 'pigment' ) }
						value={ draft.url || home }
						onChange={ ( url ) => update( { url } ) }
					/>
				) }
				{ ! contentOnly && (
					<FieldStack>
						<Segments label={ __( 'Viewport presets', 'pigment' ) }>
							{ presets.map( ( [ width, label ] ) => (
								<Button
									key={ width }
									aria-pressed={
										Number( draft.width ) === width
									}
									onClick={ () => update( { width } ) }
								>
									{ label }
								</Button>
							) ) }
						</Segments>
						<TextControl
							type="number"
							min={ 240 }
							max={ 1920 }
							label={ __( 'Viewport width (px)', 'pigment' ) }
							value={ String( draft.width ) }
							onChange={ ( width ) => update( { width } ) }
						/>
					</FieldStack>
				) }
				<TextControl
					label={ __( 'Name', 'pigment' ) }
					value={ frameName }
					onChange={ setName }
				/>
				{ ! contentOnly && (
					<AdvancedFrameOptions
						draft={ draft }
						update={ update }
						data={ data }
					/>
				) }
			</FieldStack>
			<DialogActions sticky>
				<Button variant="secondary" onClick={ onClose }>
					{ __( 'Cancel', 'pigment' ) }
				</Button>
				<Button
					variant="primary"
					disabled={
						! frameName.trim() ||
						draft.width < 240 ||
						draft.width > 1920 ||
						( ( draft.renderer === 'frontend' ||
							draft.heightMode === 'fixed' ) &&
							( draft.height < 120 || draft.height > 2400 ) ) ||
						( !! records && ! draft.record )
					}
					onClick={ () =>
						onApply( { ...draft, name: frameName.trim() } )
					}
				>
					{ adding
						? __( 'Add frame', 'pigment' )
						: __( 'Save changes', 'pigment' ) }
				</Button>
			</DialogActions>
		</Modal>
	);
}

function AdvancedFrameOptions( { draft, update, data } ) {
	return (
		<Disclosure title={ __( 'Advanced', 'pigment' ) }>
			<FieldStack variant="form">
				{ draft.source !== 'url' && (
					<FrameRendererControl
						value={ draft.renderer }
						onChange={ ( renderer ) => update( { renderer } ) }
					/>
				) }
				{ draft.renderer === 'editor' && (
					<SelectControl
						label={ __( 'Editor preview height', 'pigment' ) }
						value={ draft.heightMode }
						options={ [
							{
								value: 'auto',
								label: __( 'Fit content', 'pigment' ),
							},
							{
								value: 'fixed',
								label: __( 'Fixed viewport', 'pigment' ),
							},
						] }
						onChange={ ( heightMode ) => update( { heightMode } ) }
					/>
				) }
				{ ( draft.heightMode === 'fixed' ||
					draft.source === 'url' ||
					draft.renderer === 'frontend' ) && (
					<TextControl
						type="number"
						min={ 120 }
						max={ 2400 }
						label={ __( 'Viewport height (px)', 'pigment' ) }
						value={ String( draft.height ) }
						onChange={ ( height ) => update( { height } ) }
					/>
				) }
				{ [
					'template',
					'part',
					'composition',
					'pattern',
					'block',
				].includes( draft.source ) && (
					<SearchSelect
						allowReset
						label={ __( 'Post context (optional)', 'pigment' ) }
						value={ draft.post }
						options={ options( data.posts ) }
						onChange={ ( post ) => update( { post } ) }
					/>
				) }
			</FieldStack>
		</Disclosure>
	);
}

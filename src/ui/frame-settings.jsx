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
	const [ name, setName ] = useState( generateName ? null : frame.name );
	const presets = [
		[ 390, __( 'Mobile', 'pigment' ) ],
		[ 768, __( 'Tablet', 'pigment' ) ],
		[ 1200, __( 'Desktop', 'pigment' ) ],
	];
	const sourceLabel = sourceOptions.find(
		( item ) => item.value === draft.source
	)?.label;
	const selectedRecord = records?.find(
		( item ) => String( item.id ) === draft.record
	);
	const blockTitle =
		draft.source === 'block' &&
		blockTypes.find( ( item ) => item.name === draft.block )?.title;
	const subject = selectedRecord ? title( selectedRecord ) : blockTitle;
	const viewport =
		presets.find(
			( [ width ] ) => width === Number( draft.width )
		)?.[ 1 ] || draft.width + 'px';
	const frameName = name ?? ( subject || sourceLabel ) + ' – ' + viewport;
	return (
		<Modal
			title={
				adding
					? __( 'Add frame', 'pigment' )
					: __( 'Edit frame', 'pigment' )
			}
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
				<FieldStack>
					<div
						className={ styles.viewportPresets }
						role="group"
						aria-label={ __( 'Viewport presets', 'pigment' ) }
					>
						{ presets.map( ( [ width, label ] ) => (
							<Button
								key={ width }
								className={ styles.viewportPreset }
								aria-pressed={ Number( draft.width ) === width }
								variant={
									Number( draft.width ) === width
										? 'primary'
										: 'secondary'
								}
								onClick={ () => update( { width } ) }
							>
								{ label }
							</Button>
						) ) }
					</div>
					<TextControl
						type="number"
						min={ 240 }
						max={ 1920 }
						label={ __( 'Viewport width (px)', 'pigment' ) }
						value={ String( draft.width ) }
						onChange={ ( width ) => update( { width } ) }
					/>
				</FieldStack>
				<TextControl
					label={ __( 'Name', 'pigment' ) }
					value={ frameName }
					onChange={ setName }
				/>
				<AdvancedFrameOptions
					draft={ draft }
					update={ update }
					data={ data }
				/>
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
					<div
						className={ styles.rendererSwitch }
						role="group"
						aria-label={ __( 'Preview renderer', 'pigment' ) }
						data-renderer={ draft.renderer }
					>
						<span
							className={ styles.rendererIndicator }
							aria-hidden="true"
						/>
						{ [
							[ 'editor', __( 'Editor', 'pigment' ) ],
							[ 'frontend', __( 'Front end', 'pigment' ) ],
						].map( ( [ renderer, label ] ) => (
							<Button
								key={ renderer }
								className="pigment-renderer-option"
								aria-pressed={ draft.renderer === renderer }
								onClick={ () => update( { renderer } ) }
							>
								{ label }
							</Button>
						) ) }
					</div>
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

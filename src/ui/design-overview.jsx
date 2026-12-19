import { Button } from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { designTokenRows, hasChangesAtPath } from '../document';
import { PRESET_FIELDS } from './field-definitions';
import { InspectorHeading } from './mobile-sheet';
import { ChromeIcon } from './chrome-icon';
import { TokenPreview } from './token-preview';
import { TokenTile } from './token-grid';
import { TokenDefinitionEditor } from './token-definition-editor';
import { ChangeIndicator } from './change-indicator';
import styles from './design-overview.module.css';

export function DesignOverview( {
	base,
	document,
	schema,
	onSelect,
	onChange,
	onRestore,
	changes = [],
	busy = false,
} ) {
	const [ editing, setEditing ] = useState( null );
	const groups = [
		[ 'color', __( 'Colours', 'pigment' ) ],
		[ 'font-family', __( 'Font families', 'pigment' ) ],
		[ 'font-size', __( 'Type scale', 'pigment' ) ],
		[ 'spacing', __( 'Spacing', 'pigment' ) ],
	];
	return (
		<>
			<InspectorHeading
				title={ __( 'Design overview', 'pigment' ) }
				mobileOnly
			/>
			<div
				className={ styles.overview + ' pigment-overview' }
				role="region"
				aria-label={ __( 'Design overview', 'pigment' ) }
			>
				{ groups.map( ( [ key, groupLabel ] ) => {
					const { path, key: field } = PRESET_FIELDS[ key ];
					const type = { path, field };
					const rows = designTokenRows(
						base,
						document,
						path,
						schema?.presetFlags
					).filter( ( row ) => row.available );
					if ( ! rows.length ) {
						return null;
					}
					const tokenChange = ( slug ) =>
						changes.find(
							( entry ) =>
								entry.tokenSlug === slug &&
								hasChangesAtPath(
									[ entry ],
									[ 'settings', ...path ]
								)
						);
					const row =
						editing?.key === key
							? rows.find(
									( entry ) =>
										entry.item.slug === editing.slug
								)
							: null;
					return (
						<section key={ key }>
							<Button
								className={
									styles.link + ' pigment-overview-link'
								}
								onClick={ () =>
									onSelect( { type: 'tokens' }, path )
								}
							>
								{ groupLabel }
								<ChromeIcon name="chevronRight" />
							</Button>
							<div
								data-family={ key }
								className={
									styles.samples + ' pigment-overview-samples'
								}
							>
								{ rows.slice( 0, 6 ).map( ( { item } ) => (
									<TokenTile
										key={ item.slug }
										aria-label={
											groupLabel +
											': ' +
											( item.name || item.slug )
										}
										aria-pressed={
											row?.item.slug === item.slug
										}
										selected={
											row?.item.slug === item.slug
										}
										disabled={ busy || ! onChange }
										onClick={ ( event ) =>
											setEditing( {
												key,
												slug: item.slug,
												anchor: event.currentTarget,
											} )
										}
									>
										<TokenPreview
											type={ type }
											item={ item }
										/>
										<span>
											{ item.name || item.slug }
											{ tokenChange( item.slug ) && (
												<ChangeIndicator />
											) }
										</span>
									</TokenTile>
								) ) }
							</div>
							{ row && onChange && ! busy && (
								<TokenDefinitionEditor
									type={ type }
									row={ row }
									document={ document }
									onChange={ onChange }
									changeEntry={ tokenChange( row.item.slug ) }
									onRestore={ onRestore }
									anchor={ editing.anchor }
									onClose={ () => setEditing( null ) }
								/>
							) }
						</section>
					);
				} ) }
				<Button
					className={ styles.link + ' pigment-overview-link' }
					onClick={ () => onSelect( { type: 'global-styles' } ) }
				>
					{ __( 'Global styles', 'pigment' ) }
					<ChromeIcon name="chevronRight" />
				</Button>
			</div>
		</>
	);
}

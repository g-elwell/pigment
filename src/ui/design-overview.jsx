import { Button } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { designTokenRows } from '../document';
import { PRESET_FIELDS } from './field-definitions';
import { InspectorHeading } from './mobile-sheet';
import { ChromeIcon } from './chrome-icon';
import { TokenPreview } from './token-preview';
import styles from './design-overview.module.css';

export function DesignOverview( { base, document, schema, onSelect } ) {
	const groups = [
		[ 'color', __( 'Colours', 'pigment' ) ],
		[ 'font-family', __( 'Font families', 'pigment' ) ],
		[ 'font-size', __( 'Type scale', 'pigment' ) ],
		[ 'spacing', __( 'Spacing', 'pigment' ) ],
	];
	return (
		<>
			<InspectorHeading title={ __( 'Design overview', 'pigment' ) } />
			<div className={ styles.overview + ' pigment-overview' }>
				{ groups.map( ( [ key, groupLabel ] ) => {
					const { path, key: field } = PRESET_FIELDS[ key ];
					const rows = designTokenRows(
						base,
						document,
						path,
						schema?.presetFlags
					).filter( ( row ) => row.available );
					if ( ! rows.length ) {
						return null;
					}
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
								className={
									styles.samples + ' pigment-overview-samples'
								}
							>
								{ rows.slice( 0, 6 ).map( ( { item } ) => (
									<div key={ item.slug } title={ item.name }>
										<TokenPreview
											type={ { path, field } }
											item={ item }
										/>
										<span>{ item.name || item.slug }</span>
									</div>
								) ) }
							</div>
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

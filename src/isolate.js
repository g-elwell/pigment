import { useMemo } from '@wordpress/element';
import { Button } from '@wordpress/components';
import { createBlock } from '@wordpress/blocks';
import { __ } from '@wordpress/i18n';
import {
	getDefaultPreview,
	getBlockPreview,
	getElementPreview,
} from './block-previews';
import { designTokenRows, groupTokens } from './document';
import { TokenGroup } from './ui';
import {
	blockStyleGroups,
	interactionTarget,
	targetName,
} from './style-targets';
import { previewStateForTarget } from './frames';
import styles from './isolate.module.css';
import { IsolateEmpty } from './ui/canvas-surface';

const headingLevels = [ 1, 2, 3, 4, 5, 6 ];

export function specimenBlocks( target ) {
	const block = target[ 0 ] === 'blocks' ? target[ 1 ] : '';
	const element = target.includes( 'elements' )
		? target[ target.indexOf( 'elements' ) + 1 ]
		: '';
	const variation = target.includes( 'variations' )
		? target[ target.indexOf( 'variations' ) + 1 ]
		: '';
	if ( block ) {
		const preview = getBlockPreview( block );
		return variation
			? preview.map( ( item ) =>
					createBlock(
						item.name,
						{
							...item.attributes,
							className: [
								...( item.attributes.className || '' )
									.split( /\s+/ )
									.filter(
										( name ) =>
											! name.startsWith( 'is-style-' )
									),
								'is-style-' + variation,
							]
								.filter( Boolean )
								.join( ' ' ),
						},
						item.innerBlocks
					)
				)
			: preview;
	}
	if ( /^h[1-6]$/.test( element ) ) {
		return [
			createBlock( 'core/heading', {
				level: Number( element.slice( 1 ) ),
				content: __( 'Heading example', 'pigment' ),
			} ),
		];
	}
	return element ? getElementPreview( element ) || [] : getDefaultPreview();
}

function tokenSpecimens( base, document, schema ) {
	const groups = [
		[
			__( 'Colours', 'pigment' ),
			[ 'color', 'palette' ],
			( item ) => ( {
				backgroundColor: item.slug,
				content: item.name || item.slug,
			} ),
		],
		[
			__( 'Font sizes', 'pigment' ),
			[ 'typography', 'fontSizes' ],
			( item ) => ( {
				fontSize: item.slug,
				content: __( 'Aa Bb Cc — The quick brown fox', 'pigment' ),
			} ),
		],
		[
			__( 'Font families', 'pigment' ),
			[ 'typography', 'fontFamilies' ],
			( item ) => ( {
				fontFamily: item.slug,
				content: __( 'Aa Bb Cc — The quick brown fox', 'pigment' ),
			} ),
		],
	];
	return groups.flatMap( ( [ title, path, attributes ] ) =>
		groupTokens(
			designTokenRows( base, document, path, schema?.presetFlags ).filter(
				( row ) => row.available
			)
		).map( ( group ) => ( {
			title,
			origin: group.group,
			items: group.items.map( ( { item } ) => ( {
				label: item.name || item.slug,
				blocks: [ createBlock( 'core/paragraph', attributes( item ) ) ],
			} ) ),
		} ) )
	);
}

export function specimenGroups(
	selection,
	target,
	schema,
	blocks,
	base,
	document
) {
	if ( selection.type === 'tokens' ) {
		return tokenSpecimens( base, document, schema );
	}
	if (
		! [
			'block',
			'style-target',
			'global-styles',
			'global-settings',
		].includes( selection.type )
	) {
		return [];
	}
	const path = interactionTarget( target, '' );
	const element = path.includes( 'elements' )
		? path[ path.indexOf( 'elements' ) + 1 ]
		: '';
	const block = path[ 0 ] === 'blocks' ? path[ 1 ] : '';
	if ( ! block && ( element === 'heading' || /^h[1-6]$/.test( element ) ) ) {
		return [
			{
				title: __( 'Heading hierarchy', 'pigment' ),
				items: headingLevels.map( ( level ) => {
					const next = [ 'elements', 'h' + level ];
					return {
						label: 'H' + level,
						target: next,
						blocks: specimenBlocks( next ),
					};
				} ),
			},
		];
	}
	const states = element
		? schema?.elementStates?.[ element ] || []
		: schema?.blockStates?.[ block ] || [];
	const scopes =
		block && ! element
			? blockStyleGroups( block, blocks, schema, base, document )
			: [
					{
						title:
							targetName( path, blocks ) ||
							__( 'Global styles', 'pigment' ),
						target: path,
					},
				];
	const groups = scopes.map( ( scope ) => ( {
		title: scope.title,
		items: [ '', ...states ].map( ( state ) => ( {
			label: state ? state.slice( 1 ) : __( 'Default', 'pigment' ),
			state,
			target: scope.target.length
				? interactionTarget( scope.target, state )
				: null,
			blocks: specimenBlocks( scope.target ),
		} ) ),
	} ) );
	return groups;
}

export function SpecimenLayout( {
	groups,
	target,
	onSelect,
	renderPreview,
	onAdd,
} ) {
	if ( ! groups.length ) {
		return (
			<IsolateEmpty>
				{ __(
					'Select Tokens, Global, an element or a block to isolate its styles.',
					'pigment'
				) }
			</IsolateEmpty>
		);
	}
	return (
		<div className={ styles.layout + ' pigment-isolate' }>
			{ groups.map( ( group ) => {
				const grid = (
					<div className={ styles.grid }>
						{ group.items.map( ( item, index ) => (
							<article
								key={ item.label + index }
								className={
									styles.specimen + ' pigment-specimen'
								}
							>
								<div className={ styles.heading }>
									{ item.target ? (
										<Button
											className={ styles.action }
											aria-pressed={
												item.target.join( '/' ) ===
												target.join( '/' )
											}
											onClick={ () =>
												onSelect( item.target )
											}
										>
											{ item.label }
										</Button>
									) : (
										<span>{ item.label }</span>
									) }
									{ onAdd && item.blocks?.length > 0 && (
										<Button
											className={ styles.action }
											icon="plus"
											label={ __(
												'Add to canvas',
												'pigment'
											) }
											variant="tertiary"
											onClick={ () =>
												onAdd( {
													...item,
													previewState:
														previewStateForTarget(
															item.target || []
														),
												} )
											}
										/>
									) }
								</div>
								<div className={ styles.preview }>
									{ renderPreview( item ) }
								</div>
							</article>
						) ) }
					</div>
				);
				return (
					<section
						key={ group.title + ( group.origin || '' ) }
						className="pigment-specimen-section"
					>
						<h2 className={ styles.sectionTitle }>
							{ group.title }
						</h2>
						{ group.origin ? (
							<TokenGroup
								group={ group.origin }
								count={ group.items.length }
							>
								{ grid }
							</TokenGroup>
						) : (
							grid
						) }
					</section>
				);
			} ) }
		</div>
	);
}

export default function Isolate( {
	selection,
	target,
	schema,
	blocks,
	base,
	document,
	onSelect,
	renderPreview,
	onAdd,
} ) {
	const groups = useMemo(
		() =>
			specimenGroups( selection, target, schema, blocks, base, document ),
		[ selection, target, schema, blocks, base, document ]
	);
	return (
		<SpecimenLayout
			groups={ groups }
			target={ target }
			onSelect={ onSelect }
			renderPreview={ renderPreview }
			onAdd={ onAdd }
		/>
	);
}

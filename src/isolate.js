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
import { interactionTarget, targetName } from './style-targets';
import { previewStateForTarget } from './frames';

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
								item.attributes.className,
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
	const groups = [
		{
			title:
				targetName( path, blocks ) || __( 'Global styles', 'pigment' ),
			items: [ '', ...states ].map( ( state ) => ( {
				label: state ? state.slice( 1 ) : __( 'Default', 'pigment' ),
				state,
				target: path.length ? interactionTarget( path, state ) : null,
				blocks: specimenBlocks( path ),
			} ) ),
		},
	];
	if ( block && ! element ) {
		const registered =
			blocks.find( ( item ) => item.name === block )?.styles || [];
		if ( registered.length ) {
			groups.push( {
				title: __( 'Style variations', 'pigment' ),
				items: registered.map( ( item ) => {
					const next = [ 'blocks', block, 'variations', item.name ];
					return {
						label: item.label || item.name,
						target: next,
						blocks: specimenBlocks( next ),
					};
				} ),
			} );
		}
	}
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
			<p className="pigment-isolate-empty">
				{ __(
					'Select Tokens, Global, an element or a block to isolate its styles.',
					'pigment'
				) }
			</p>
		);
	}
	return (
		<div className="pigment-isolate">
			{ groups.map( ( group ) => {
				const grid = (
					<div className="pigment-specimen-grid">
						{ group.items.map( ( item, index ) => (
							<article
								key={ item.label + index }
								className="pigment-specimen"
							>
								<div className="pigment-specimen-heading">
									{ item.target ? (
										<Button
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
										>
											{ __( 'Add to canvas', 'pigment' ) }
										</Button>
									) }
								</div>
								{ renderPreview( item ) }
							</article>
						) ) }
					</div>
				);
				return (
					<section
						key={ group.title + ( group.origin || '' ) }
						className="pigment-specimen-section"
					>
						<h2>{ group.title }</h2>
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

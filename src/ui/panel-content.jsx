import { Button } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import {
	Icon,
	color,
	typography,
	stretchFullWidth,
	resizeCornerNE,
	layout,
	border,
	shadow,
	filter,
	box,
	image,
	positionCenter,
	brush,
	formatUppercase,
	styles as styleIcon,
	aspectRatio,
	textColor,
	code,
} from '@wordpress/icons';
import { ChangeIndicator } from './change-indicator';
import { ChromeIcon } from './chrome-icon';
import { Disclosure } from './disclosure';
import styles from './panel-content.module.css';

const categoryIcons = {
	palette: color,
	text: typography,
	spacing: stretchFullWidth,
	frame: resizeCornerNE,
	layout,
	block: border,
	shadow,
	filter,
	outline: box,
	image,
	position: positionCenter,
	gradient: brush,
	typeSize: formatUppercase,
	duotone: styleIcon,
	radius: border,
	ratio: aspectRatio,
	textShadow: textColor,
	variables: code,
};

export function PanelTitle( { icon, modified, children } ) {
	return (
		<span className={ styles.sectionTitle + ' pigment-section-title' }>
			{ icon && (
				<span className={ styles.sectionIcon }>
					<Icon
						icon={ categoryIcons[ icon ] }
						size={ 24 }
						className="pigment-chrome-icon"
						aria-hidden="true"
						focusable="false"
					/>
				</span>
			) }
			{ children }
			{ modified && (
				<span className={ styles.sectionChange }>
					<ChangeIndicator />
				</span>
			) }
		</span>
	);
}

export function InspectorScope( { children, ...props } ) {
	return (
		<Disclosure
			{ ...props }
			className={ styles.scope + ' pigment-inspector-scope' }
		>
			{ children }
		</Disclosure>
	);
}

export function SectionListLabel( { children } ) {
	return <div className={ styles.listLabel }>{ children }</div>;
}

export function FrameInspectorSection( { children } ) {
	return (
		<div className={ styles.frame + ' pigment-frame-inspector' }>
			{ children }
		</div>
	);
}

export function PanelSearch( {
	navigation = false,
	changesOnly,
	onToggleChanges,
	children,
} ) {
	return (
		<div
			className={
				navigation
					? styles.targetSearch + ' pigment-target-search'
					: styles.propertySearch +
						' ' +
						styles.searchControls +
						' pigment-property-search'
			}
		>
			{ children }
			{ onToggleChanges && (
				<Button
					className={ styles.changeFilter }
					icon={ <ChromeIcon name="filter" /> }
					label={ __( 'Show changes only', 'pigment' ) }
					showTooltip
					aria-pressed={ changesOnly }
					onClick={ onToggleChanges }
				/>
			) }
		</div>
	);
}

export function PanelMessage( { variant = 'muted', children } ) {
	const classes = {
		muted: styles.muted + ' pigment-muted',
		layer: styles.layerMessage + ' pigment-layer-empty',
		search:
			styles.muted +
			' pigment-muted ' +
			styles.propertySearch +
			' pigment-property-search',
	};
	return <p className={ classes[ variant ] }>{ children }</p>;
}

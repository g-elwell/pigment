import { ChromeIcon } from './chrome-icon';
import { Disclosure } from './disclosure';
import styles from './panel-content.module.css';

export function PanelTitle( { icon, children } ) {
	return (
		<span className={ styles.sectionTitle + ' pigment-section-title' }>
			{ icon && (
				<span className={ styles.sectionIcon }>
					<ChromeIcon name={ icon } />
				</span>
			) }
			{ children }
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

export function PanelSearch( { navigation = false, children } ) {
	return (
		<div
			className={
				navigation
					? styles.targetSearch + ' pigment-target-search'
					: styles.propertySearch + ' pigment-property-search'
			}
		>
			{ children }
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

import styles from './panel-content.module.css';

export function InspectorScope( { children, ...props } ) {
	return (
		<details
			{ ...props }
			className={ styles.scope + ' pigment-inspector-scope' }
		>
			{ children }
		</details>
	);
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
	return (
		<p
			className={
				variant === 'layer'
					? styles.layerMessage + ' pigment-layer-empty'
					: styles.muted +
					  ' pigment-muted' +
					  ( variant === 'search'
							? ' ' + styles.propertySearch + ' pigment-property-search'
							: '' )
			}
		>
			{ children }
		</p>
	);
}

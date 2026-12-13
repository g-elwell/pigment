import { __ } from '@wordpress/i18n';
import styles from './design-status.module.css';

export function DesignState( { live, breadcrumb, children } ) {
	return (
		<span className={
				[
					styles.state,
					'pigment-design-state',
					live && styles.live,
					live && 'is-live',
					breadcrumb && styles.breadcrumb,
				]
					.filter( Boolean )
					.join( ' ' )
			}>
			{ children }
		</span>
	);
}

export function DraftStatus( { dirty, saved } ) {
	const savedLabel = saved
		? __( 'Saved draft', 'pigment' )
		: __( 'New draft', 'pigment' );
	let statusClass = '';
	if ( dirty ) {
		statusClass = ' ' + styles.dirty + ' is-dirty';
	} else if ( saved ) {
		statusClass = ' ' + styles.saved + ' is-saved';
	}
	return (
		<span className={ styles.draft + ' pigment-draft-label' + statusClass }>
			{ dirty ? __( 'Unsaved draft', 'pigment' ) : savedLabel }
		</span>
	);
}

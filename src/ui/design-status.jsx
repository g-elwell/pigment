import { __ } from '@wordpress/i18n';
import styles from './design-status.module.css';

export function DesignState( { live, children } ) {
	return (
		<span className={ styles.state + ' pigment-design-state' + ( live ? ' ' + styles.live + ' is-live' : '' ) }>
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

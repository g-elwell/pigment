import { AlignmentMatrixControl } from '@wordpress/components';
import styles from './position-field.module.css';

const positionMap = {
	'left top': 'top left',
	'center top': 'top center',
	'right top': 'top right',
	'left center': 'center left',
	'center center': 'center center',
	'right center': 'center right',
	'left bottom': 'bottom left',
	'center bottom': 'bottom center',
	'right bottom': 'bottom right',
};
export function PositionField( { label, value, onChange } ) {
	const normalized =
		positionMap[ value ] ||
		( value === 'center' ? 'center center' : undefined );
	return (
		<div className={ styles.position }>
			<AlignmentMatrixControl
				label={ label }
				value={ normalized }
				width={ 132 }
				onChange={ ( next ) => {
					const match = Object.entries( positionMap ).find(
						( [ , position ] ) => position === next
					);
					if ( match ) {
						onChange( match[ 0 ] );
					} else if ( next === 'center' ) {
						onChange( 'center center' );
					}
				} }
			/>
		</div>
	);
}

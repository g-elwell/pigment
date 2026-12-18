import { Button } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { Segments } from './segments';

export function FrameRendererControl( { value, onChange } ) {
	return (
		<Segments label={ __( 'Preview renderer', 'pigment' ) }>
			{ [
				[ 'editor', __( 'Editor', 'pigment' ) ],
				[ 'frontend', __( 'Front end', 'pigment' ) ],
			].map( ( [ renderer, label ] ) => (
				<Button
					key={ renderer }
					aria-pressed={ value === renderer }
					onClick={ () => onChange( renderer ) }
				>
					{ label }
				</Button>
			) ) }
		</Segments>
	);
}

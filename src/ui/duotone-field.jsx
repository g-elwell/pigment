import { NativeDuotoneField } from './native';

export function DuotoneField( props ) {
	return (
		<NativeDuotoneField
			key={ JSON.stringify( props.value ) }
			{ ...props }
		/>
	);
}

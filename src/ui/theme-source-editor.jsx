import { Button, Notice, TextareaControl } from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { EditorDialog } from './editor-dialog';

export function ThemeSourceEditor( { onLoad, onImport, onExport, onClose } ) {
	const [ source, setSource ] = useState( '' );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState( '' );
	const [ validated, setValidated ] = useState( null );
	const run = async ( operation ) => {
		setBusy( true );
		setError( '' );
		try {
			await operation();
		} catch ( failure ) {
			setError( failure.message );
		} finally {
			setBusy( false );
		}
	};
	const load = ( snapshot ) => {
		setSource( snapshot.source );
		setValidated( snapshot.source );
	};
	const close = () => {
		if (
			! busy &&
			( ! source ||
				window.confirm(
					__(
						'Close this temporary theme source session?',
						'pigment'
					)
				) )
		) {
			onClose();
		}
	};
	return (
		<EditorDialog
			title={ __( 'Theme source', 'pigment' ) }
			onRequestClose={ close }
		>
			<p>
				{ __(
					'Edit theme.json independently of site styles. Download your changes before closing. This does not change or preview the active theme.',
					'pigment'
				) }
			</p>
			<Button
				variant="secondary"
				disabled={ busy }
				onClick={ () =>
					run( async () => {
						if (
							! source ||
							window.confirm(
								__( 'Replace the current source?', 'pigment' )
							)
						) {
							load( await onLoad() );
						}
					} )
				}
			>
				{ __( 'Load active theme', 'pigment' ) }
			</Button>
			<p>
				<label>
					{ __( 'Import theme.json', 'pigment' ) }
					<input
						type="file"
						accept=".json,application/json"
						disabled={ busy }
						onChange={ ( event ) => {
							const file = event.target.files?.[ 0 ];
							event.target.value = '';
							if (
								! file ||
								( source &&
									! window.confirm(
										__(
											'Replace the current source?',
											'pigment'
										)
									) )
							) {
								return;
							}
							run( async () => {
								if ( file.size > 1048576 ) {
									throw new Error(
										__(
											'Theme document must be under 1 MB.',
											'pigment'
										)
									);
								}
								const text = new TextDecoder( 'utf-8', {
									fatal: true,
									ignoreBOM: true,
								} ).decode( await file.arrayBuffer() );
								load( await onImport( text ) );
							} );
						} }
					/>
				</label>
			</p>
			<TextareaControl
				label={ __( 'Theme JSON', 'pigment' ) }
				value={ source }
				onChange={ setSource }
				disabled={ busy }
				rows={ 16 }
			/>
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			{ validated !== null && validated === source && (
				<p>
					{ __(
						'JSON structure validated. WordPress schema and rendering are not checked.',
						'pigment'
					) }
				</p>
			) }
			<Button
				variant="secondary"
				disabled={ busy || ! source }
				onClick={ () =>
					run( async () => load( await onImport( source ) ) )
				}
			>
				{ __( 'Validate JSON', 'pigment' ) }
			</Button>
			<Button
				variant="primary"
				disabled={ busy || ! source }
				onClick={ () =>
					run( async () => {
						const snapshot = await onImport( source );
						load( snapshot );
						onExport( snapshot.source );
					} )
				}
			>
				{ __( 'Download theme.json', 'pigment' ) }
			</Button>
		</EditorDialog>
	);
}

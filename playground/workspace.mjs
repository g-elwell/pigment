import { expect } from '@playwright/test';

// Candidate bundles remain read-only; published bundles must use an immutable SHA.
export async function openWorkspace( page, { minimized = false } = {} ) {
	const ref = process.env.PLAYGROUND_BUILD_REF;
	const candidate = process.env.PLAYGROUND_CANDIDATE_BUNDLE;
	if ( ! candidate && ! /^[a-f0-9]{40}$/.test( ref || '' ) ) {
		throw new Error( 'Set PLAYGROUND_BUILD_REF or PLAYGROUND_CANDIDATE_BUNDLE.' );
	}
	const bundle = candidate ? 'https://pigment-candidate.invalid/playground.zip' : `https://raw.githubusercontent.com/g-elwell/pigment/${ ref }/playground.zip`;
	if ( candidate ) {
		await page.context().route( bundle, ( route ) => route.fulfill( {
			path: candidate,
			contentType: 'application/zip',
			headers: { 'access-control-allow-origin': '*' },
		} ) );
	}
	console.log( 'Testing bundle:', candidate || bundle );
	await page.goto( `https://playground.wordpress.net/?blueprint-url=${ encodeURIComponent( bundle ) }${ minimized ? '&dock=minimized' : '' }`, { waitUntil: 'domcontentloaded' } );
	// Do not assume the service-worker-backed WordPress frame's origin or nesting.
	let admin;
	await expect.poll( async () => {
		for ( const frame of page.frames() ) {
			if ( await frame.locator( '#pigment-root .pigment-preview-card' ).count().catch( () => 0 ) ) {
				admin = frame;
				return true;
			}
		}
		return false;
	}, { timeout: 180000, message: 'Pigment must open with a preview frame' } ).toBe( true );
	return admin;
}

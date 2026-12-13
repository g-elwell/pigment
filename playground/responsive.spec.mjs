import { test, expect } from '@playwright/test';

test( '[STYLES-003] WordPress 7.2 resolves responsive Global Styles at custom viewport boundaries', async ( { page } ) => {
	const ref = process.env.PLAYGROUND_BUILD_REF;
	const candidate = process.env.PLAYGROUND_CANDIDATE_BUNDLE;
	let bundle;
	if ( candidate ) {
		bundle = 'https://pigment-candidate.invalid/playground.zip';
		await page.context().route( bundle, ( route ) =>
			route.fulfill( {
				path: candidate,
				contentType: 'application/zip',
				headers: { 'access-control-allow-origin': '*' },
			} )
		);
	} else {
		if ( ! /^[a-f0-9]{40}$/.test( ref || '' ) ) {
			throw new Error( 'Set PLAYGROUND_BUILD_REF or PLAYGROUND_CANDIDATE_BUNDLE.' );
		}
		bundle = `https://raw.githubusercontent.com/g-elwell/pigment/${ ref }/playground.zip`;
	}
	await page.goto( `https://playground.wordpress.net/?blueprint-url=${ encodeURIComponent( bundle ) }`, { waitUntil: 'domcontentloaded' } );
	let admin;
	await expect.poll( async () => {
		for ( const frame of page.frames() ) {
			if ( await frame.locator( '#pigment-root .pigment-preview-card' ).count().catch( () => 0 ) ) {
				admin = frame;
				return true;
			}
		}
		return false;
	}, { timeout: 180000 } ).toBe( true );

	const result = await admin.evaluate( async () => {
		const api = window.wp.apiFetch;
		const initial = await api( { path: '/pigment/v1/bootstrap' } );
		const draft = JSON.parse( initial.live.document );
		draft.settings.viewport = { mobile: '600px', tablet: '900px' };
		draft.styles.blocks ||= {};
		draft.styles.blocks[ 'core/paragraph' ] = {
			color: { text: '#112233' },
			'@mobile': { color: { text: '#445566' } },
			'@tablet': { color: { text: '#778899' } },
		};
		const resolve = () => api( {
			path: '/pigment/v1/resolve',
			method: 'POST',
			data: { document: JSON.stringify( draft ) },
		} );
		const resolved = await resolve();
		const readColour = async ( css, width ) => {
			const iframe = document.createElement( 'iframe' );
			iframe.style.cssText = 'position:fixed;left:-10000px;border:0;width:' + width + 'px;height:200px';
			try {
				const loaded = new Promise( ( done ) => iframe.addEventListener( 'load', done, { once: true } ) );
				iframe.srcdoc = '<!doctype html><html><head></head><body><p class="wp-block-paragraph">Responsive sample</p></body></html>';
				document.body.appendChild( iframe );
				await loaded;
				const doc = iframe.contentDocument;
				const style = doc.createElement( 'style' );
				style.textContent = css;
				doc.head.appendChild( style );
				return iframe.contentWindow.getComputedStyle( doc.querySelector( 'p' ) ).color;
			} finally {
				iframe.remove();
			}
		};
		const colours = [];
		for ( const width of [ 600, 601, 900, 901 ] ) {
			colours.push( await readColour( resolved.css, width ) );
		}
		delete draft.styles.blocks[ 'core/paragraph' ][ '@mobile' ];
		const reset = await resolve();
		const live = await api( { path: '/pigment/v1/bootstrap' } );
		return {
			queries: resolved.viewportMediaQueries,
			colours,
			resetColour: await readColour( reset.css, 600 ),
			unchanged: JSON.stringify( initial.live ) === JSON.stringify( live.live ),
		};
	} );
	expect( result.queries ).toEqual( {
		'@mobile': '@media (width <= 600px)',
		'@tablet': '@media (600px < width <= 900px)',
	} );
	expect( result.colours ).toEqual( [ 'rgb(68, 85, 102)', 'rgb(119, 136, 153)', 'rgb(119, 136, 153)', 'rgb(17, 34, 51)' ] );
	expect( result.resetColour ).toBe( 'rgb(17, 34, 51)' );
	expect( result.unchanged ).toBe( true );
} );

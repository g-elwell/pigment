import { chromium } from '@playwright/test';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';

const [ beforeDir, afterDir, outputDir ] = process.argv.slice( 2 );
if ( ! beforeDir || ! afterDir || ! outputDir ) {
	throw new Error( 'Usage: node design/compare.mjs before-dir after-dir output-dir' );
}
const manifest = JSON.parse( await readFile( new URL( './public/manifest.json', import.meta.url ), 'utf8' ) );
const ids = JSON.parse( await readFile( new URL( './comparison.json', import.meta.url ), 'utf8' ) );
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
async function serve( directory ) {
	const root = resolve( directory );
	const server = createServer( async ( request, response ) => {
		try {
			const pathname = decodeURIComponent( new URL( request.url, 'http://localhost' ).pathname );
			const path = resolve( root, '.' + pathname );
			if ( ! path.startsWith( root + sep ) ) {
				response.writeHead( 403 ).end();
				return;
			}
			const data = await readFile( path );
			response.writeHead( 200, { 'Content-Type': types[ extname( path ) ] || 'application/octet-stream' } ).end( data );
		} catch {
			response.writeHead( 404 ).end();
		}
	} );
	await new Promise( ( done ) => server.listen( 0, '127.0.0.1', done ) );
	return { server, url: 'http://127.0.0.1:' + server.address().port };
}
const escape = ( value ) => String( value ).replaceAll( '&', '&amp;' ).replaceAll( '<', '&lt;' ).replaceAll( '>', '&gt;' ).replaceAll( '"', '&quot;' );
await mkdir( outputDir, { recursive: true } );
const before = await serve( beforeDir );
const after = await serve( afterDir );
let browser;
try {
	browser = await chromium.launch();
	const baseIndex = await fetch( before.url + '/index.json' ).then( ( response ) => {
		if ( ! response.ok ) {
			throw new Error( 'Base Storybook index unavailable' );
		}
		return response.json();
	} );
	const rows = [];
	for ( const id of ids ) {
		const item = manifest.find( ( entry ) => entry.id === id );
		if ( ! item || ! /^[a-z0-9-]+$/.test( id ) ) {
			throw new Error( 'Unknown comparison story: ' + id );
		}
		const page = await browser.newPage( { viewport: { width: item.width, height: item.height }, deviceScaleFactor: 1, reducedMotion: 'reduce' } );
		async function capture( url, name ) {
			await page.goto( url + '/iframe.html?id=' + id + '&viewMode=story' );
			await page.locator( '#storybook-root .pigment-ui-scope' ).waitFor();
			await page.evaluate( async () => {
				await document.fonts.ready;
				await Promise.all( Array.from( document.images, ( image ) => image.decode().catch( () => {} ) ) );
			} );
			if ( await page.locator( '#error-message:visible, .sb-errordisplay:visible' ).count() ) {
				throw new Error( 'Storybook error: ' + id );
			}
			return page.screenshot( { path: resolve( outputDir, id + '-' + name + '.png' ), animations: 'disabled', caret: 'hide' } );
		}
		const a = baseIndex.entries[ id ] ? await capture( before.url, 'before' ) : null;
		const b = await capture( after.url, 'after' );
		let diff = '';
		if ( a ) {
			await page.goto( 'about:blank' );
			const result = await page.evaluate( async ( { left, right, width, height } ) => {
				async function pixels( src ) {
					const image = new Image();
					image.src = 'data:image/png;base64,' + src;
					await image.decode();
					const canvas = document.createElement( 'canvas' );
					canvas.width = width;
					canvas.height = height;
					const context = canvas.getContext( '2d' );
					context.drawImage( image, 0, 0 );
					return context.getImageData( 0, 0, width, height );
				}
				const old = await pixels( left );
				const next = await pixels( right );
				const canvas = document.createElement( 'canvas' );
				canvas.width = width;
				canvas.height = height;
				const context = canvas.getContext( '2d' );
				const out = context.createImageData( width, height );
				let changed = 0;
				for ( let i = 0; i < out.data.length; i += 4 ) {
					const delta = Math.max( ...[ 0, 1, 2 ].map( ( n ) => Math.abs( old.data[ i + n ] - next.data[ i + n ] ) ) );
					if ( delta > 0 ) {
						changed++;
						out.data.set( [ 225, 30, 95, 255 ], i );
					} else {
						const shade = Math.round( 220 + ( next.data[ i ] + next.data[ i + 1 ] + next.data[ i + 2 ] ) / 3 * 35 / 255 );
						out.data.set( [ shade, shade, shade, 255 ], i );
					}
				}
				context.putImageData( out, 0, 0 );
				return { png: canvas.toDataURL().split( ',' )[ 1 ], percent: ( changed / ( width * height ) * 100 ).toFixed( 2 ) };
			}, { left: a.toString( 'base64' ), right: b.toString( 'base64' ), width: item.width, height: item.height } );
			await writeFile( resolve( outputDir, id + '-diff.png' ), Buffer.from( result.png, 'base64' ) );
			diff = '<figure><a href="' + id + '-diff.png"><img src="' + id + '-diff.png"></a><figcaption>Changed pixels: ' + result.percent + '%</figcaption></figure>';
		}
		await page.close();
		const panel = ( name ) => '<figure><a href="' + id + '-' + name + '.png"><img src="' + id + '-' + name + '.png"></a><figcaption>' + name + '</figcaption></figure>';
		rows.push( '<section><h2>' + escape( item.title ) + ' — ' + item.width + ' × ' + item.height + '</h2><div class="comparison">' + ( a ? panel( 'before' ) : '<p>New story — no base capture</p>' ) + panel( 'after' ) + diff + '</div></section>' );
	}
	const html = '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pigment visual comparison</title><style>body{font:15px system-ui;margin:24px;background:#f5f5f5;color:#17171b}section{margin:32px 0}.comparison{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}figure{margin:0}img{width:100%;height:auto;border:1px solid #ddd}figcaption{padding:6px}h2{font-size:16px}@media(max-width:800px){.comparison{grid-template-columns:1fr}}</style><h1>Pigment visual comparison</h1><p>Base versus proposed merge build. Click an image for full resolution. Pink marks any changed RGB pixel; it is not a quality score.</p><p>Base: ' + escape( process.env.PIGMENT_BASE_SHA || 'local' ) + '<br>Proposed: ' + escape( process.env.GITHUB_SHA || 'local' ) + '</p>' + rows.join( '' ) + '</html>';
	await writeFile( resolve( outputDir, 'index.html' ), html );
} finally {
	await browser?.close();
	before.server.close();
	after.server.close();
}

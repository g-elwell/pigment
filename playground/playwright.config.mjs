import { defineConfig } from '@playwright/test';

const acceptance = [ 'homepage.spec.mjs', 'responsive.spec.mjs', '**/acceptance/**/*.spec.mjs' ];
const media = process.env.PLAYGROUND_README_MEDIA === '1';
const gallery = media || process.env.PLAYGROUND_README_MEDIA === 'gallery';
const recording = JSON.parse( process.env.PLAYGROUND_ACCEPTANCE_RECORD || '{"all":false,"files":[]}' );
const recorded = recording.all ? acceptance : recording.files.map( ( path ) => '**/' + path.replace( /^playground\//, '' ) );
const projects = ! gallery && recorded.length ? [
	{ name: 'recorded-acceptance', testMatch: recorded, use: { video: 'on' } },
	...( recording.all ? [] : [ { name: 'acceptance', testMatch: acceptance, testIgnore: recorded } ] ),
] : undefined;

export default defineConfig( {
	testDir: '.',
	testMatch: [
		...acceptance,
		...( media ? [ 'readme-demo.spec.mjs' ] : [] ),
		...( gallery ? [ 'theme-gallery.spec.mjs' ] : [] ),
	],
	...( projects ? { projects } : {} ),
	timeout: 240000,
	expect: { timeout: 30000 },
	workers: 1,
	forbidOnly: Boolean( process.env.CI ),
	outputDir: '../playground-results',
	use: {
		browserName: 'chromium',
		viewport: { width: 1440, height: 1000 },
		trace: 'retain-on-failure',
		video: gallery ? 'off' : 'retain-on-failure',
		screenshot: 'only-on-failure',
	},
} );

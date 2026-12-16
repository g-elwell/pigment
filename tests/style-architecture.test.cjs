const { test } = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const { readdirSync, readFileSync, existsSync } = require( 'node:fs' );
const { join } = require( 'node:path' );

const root = join( __dirname, '..' );
function filesIn( directory ) {
	return readdirSync( join( root, directory ), { withFileTypes: true } )
		.flatMap( ( entry ) => {
			const path = directory + '/' + entry.name;
			return entry.isDirectory() ? filesIn( path ) : [ path ];
		} );
}

const sources = filesIn( 'src' );
const globalStyles = new Set( [
	'src/ui/foundations.css',
	'src/ui/wordpress.css',
] );

function lineCount( path ) {
	return readFileSync( join( root, path ), 'utf8' )
		.replace( /\n$/, '' ).split( '\n' ).length;
}

test( 'new production styles are component modules or approved integration styles', () => {
	for ( const path of sources.filter( ( file ) => file.endsWith( '.css' ) ) ) {
		assert.ok( path.endsWith( '.module.css' ) || globalStyles.has( path ), path );
	}
} );

test( 'component modules and their colocated owners have bounded size', () => {
	for ( const path of sources.filter( ( file ) => file.endsWith( '.module.css' ) ) ) {
		assert.ok( lineCount( path ) <= 250, path + ' exceeds 250 lines' );
		const stem = path.replace( /\.module\.css$/, '' );
		const directory = path.slice( 0, path.lastIndexOf( '/' ) );
		const owner = [ stem + '.jsx', stem + '.js', directory + '/index.jsx', directory + '/index.js' ]
			.find( ( candidate ) => existsSync( join( root, candidate ) ) );
		assert.ok( owner, path + ' needs a colocated component' );
		assert.ok( lineCount( owner ) <= 300, owner + ' exceeds 300 lines' );
	}
	for ( const path of sources.filter( ( file ) => /^src\/ui\/components\/.*\.jsx?$/.test( file ) ) ) {
		assert.ok( lineCount( path ) <= 300, path + ' exceeds 300 lines' );
	}
} );

test( 'the shared UI barrel stays declarative', () => {
	assert.doesNotMatch(
		readFileSync( join( root, 'src/ui/index.jsx' ), 'utf8' ),
		/^(?:import |(?:export )?function |(?:export )?const )/m
	);
} );

test( 'retired global stylesheets cannot return', () => {
	for ( const path of [
		'src/index.css',
		'src/shell.css',
		'src/tokens.css',
		'src/ui/studio.css',
	] ) {
		assert.ok( ! existsSync( join( root, path ) ), path );
	}
} );

// Native primitives are welcome inside the shared abstraction, never as
// unstyled one-off accordions in product components.
test( 'application disclosures use the shared Pigment component', () => {
	for ( const path of sources.filter( ( file ) => /\.jsx?$/.test( file ) && file !== 'src/ui/disclosure.jsx' ) ) {
		assert.doesNotMatch(
			readFileSync( join( root, path ), 'utf8' ),
			/<(?:details|summary|PanelBody)\b/,
			path + ' must use Disclosure'
		);
	}
} );


test( 'all application accordions share one implementation', () => {
	for ( const path of sources.filter( ( file ) => /\.jsx?$/.test( file ) ) ) {
		assert.doesNotMatch( readFileSync( join( root, path ), 'utf8' ), /\bDisclosureSection\b/, path );
	}
} );

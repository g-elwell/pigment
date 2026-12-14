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
	'src/index.css',
	'src/shell.css',
	'src/ui/foundations.css',
	'src/ui/studio.css',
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

test( 'migrated inspector styles do not return to legacy stylesheets', () => {
	const migrated = /\.pigment-(?:field(?:-heading)?|property-(?:label|source|reset|control|complex)|change-(?:detail|popover|values|list)|sidebar-tabs)(?![\w-])/;
	for ( const file of [
		'src/index.css',
		'src/shell.css',
		'src/ui/studio.css',
	] ) {
		assert.doesNotMatch( readFileSync( join( root, file ), 'utf8' ), migrated, file );
	}
} );

test( 'migrated colour and token group styles stay in their modules', () => {
	const migrated = /\.pigment-(?:colour-(?:trigger|swatch|option-label|popover|chooser|modes|options|option|custom|inline|modal)|token-group)(?![\w-])/;
	for ( const file of [
		'src/index.css',
		'src/shell.css',
		'src/ui/studio.css',
	] ) {
		assert.doesNotMatch( readFileSync( join( root, file ), 'utf8' ), migrated, file );
	}
} );

test( 'migrated value and box field styles stay in their modules', () => {
	const migrated = /\.pigment-(?:value-(?:field|custom|sample|input)|visual-choices|alignment-mark|shadow-layers?|shadow-layer-actions|box-(?:field|modes|grid)|unit-options)(?![\w-])/;
	for ( const file of [
		'src/index.css',
		'src/shell.css',
		'src/ui/studio.css',
	] ) {
		assert.doesNotMatch( readFileSync( join( root, file ), 'utf8' ), migrated, file );
	}
} );

test( 'migrated lifecycle styles stay in their modules', () => {
	const migrated = /\.pigment-(?:header(?:-actions|-back|-more|-publish|-menu)?|brand|mark|draft-label|draft-menu(?:-toggle|-content|-actions)?|design-(?:header|breadcrumb|switcher(?:-toggle)?|theme|separator|name|choice(?:-name)?|state|chevron|menu(?:-heading)?|rename|list(?:-heading)?|new)|site-action|menu-section|publication-(?:transition|actions)|review-(?:label|count|trigger)|sidebar-toggles)(?![\w-])/;
	for ( const file of [
		'src/index.css',
		'src/shell.css',
		'src/ui/studio.css',
	] ) {
		assert.doesNotMatch( readFileSync( join( root, file ), 'utf8' ), migrated, file );
	}
} );

test( 'migrated workspace styles stay in their modules', () => {
	const migrated = /\.pigment-(?:mobile-tabs|mobile-sheet-controls|sheet-(?:grabber|label|close)|inspector-heading|panel-resizer)(?![\w-])/;
	for ( const file of [
		'src/index.css',
		'src/shell.css',
		'src/ui/studio.css',
	] ) {
		assert.doesNotMatch( readFileSync( join( root, file ), 'utf8' ), migrated, file );
	}
} );

test( 'canvas chrome styles stay in their modules and the UI barrel stays declarative', () => {
	const migrated = /\.pigment-(?:frame-bar|frame-name|frame-size|floating-tools|segment|zoom)(?![\w-])/;
	for ( const file of [
		'src/index.css',
		'src/shell.css',
		'src/ui/studio.css',
	] ) {
		assert.doesNotMatch( readFileSync( join( root, file ), 'utf8' ), migrated, file );
	}
	assert.doesNotMatch(
		readFileSync( join( root, 'src/ui/index.jsx' ), 'utf8' ),
		/^(?:import |(?:export )?function |(?:export )?const )/m
	);
} );

test( 'token presentation stays in its modules', () => {
	const migrated = /\.pigment-(?:palette-grid|token(?:-title|-grid|-preview|-origin|-detail|-layers|-close|-popover|-sheet)?|spacing-sample|shadow-sample|duotone-sample|overview(?:-link|-samples)?)(?![\w-])/;
	for ( const file of [
		'src/index.css',
		'src/shell.css',
		'src/ui/studio.css',
	] ) {
		assert.doesNotMatch( readFileSync( join( root, file ), 'utf8' ), migrated, file );
	}
} );

test( 'preview presentation stays in its shared component modules', () => {
	const migrated = /\.pigment-(?:canvas|stage|board|preview-card|frame-viewport|frame-render|frame-placeholder|measured-preview|frame-updating|empty-canvas|preview-error|isolate-empty)(?![\w-])/;
	for ( const file of [
		'src/index.css',
		'src/shell.css',
		'src/ui/studio.css',
	] ) {
		assert.doesNotMatch( readFileSync( join( root, file ), 'utf8' ), migrated, file );
	}
	assert.ok( ! existsSync( join( root, 'src/tokens.css' ) ) );
} );

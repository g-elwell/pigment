const { readFileSync } = require( 'node:fs' );
const { join } = require( 'node:path' );

const source = readFileSync( join( __dirname, '../src/frames.js' ), 'utf8' );
const starter = readFileSync( join( __dirname, '../inc/initial-canvas.json' ), 'utf8' );
const moduleSource = source.replace(
	"import starterCanvas from '../inc/initial-canvas.json';",
	'const starterCanvas = ' + starter + ';'
);
module.exports = 'data:text/javascript;base64,' + Buffer.from( moduleSource ).toString( 'base64' );

import { test, expect } from '@playwright/test';

test( 'theme source loads and validates exact text @merge', async ( { page } ) => {
	await page.goto( '/iframe.html?id=compositions-theme-source--editor&viewMode=story' );
	await page.getByRole( 'button', { name: 'Load active theme' } ).click();
	const source = page.getByRole( 'textbox', { name: 'Theme JSON' } );
	await expect( source ).toHaveValue( /"version": 3/ );
	const edited = '{ "version": 3, "unknown": {"value":9007199254740993} }';
	await source.fill( edited );
	await page.getByRole( 'button', { name: 'Validate JSON' } ).click();
	await expect( page.getByText( 'JSON structure validated.', { exact: false } ) ).toBeVisible();
	await expect( source ).toHaveValue( edited );
	await source.fill( '{' );
	await page.getByRole( 'button', { name: 'Validate JSON' } ).click();
	await expect( page.getByRole( 'alert' ) ).toBeVisible();
	await expect( source ).toHaveValue( '{' );
} );

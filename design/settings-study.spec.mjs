import { test, expect } from '@playwright/test';

for ( const width of [ 320, 390, 900, 1100 ] ) {
	test( `Settings study at ${ width }px`, async ( { page } ) => {
		await page.setViewportSize( { width, height: 850 } );
		const story = width > 900 ? 'comparison' : 'narrow';
		await page.goto( '/iframe.html?id=settings-study--' + story + '&viewMode=story' );
		const panel = page.getByRole( 'region', { name: 'Aligned' } );
		const toggle = panel.getByLabel( 'Custom colours', { exact: true } );
		await expect( toggle ).toBeChecked();
		const edge = () => toggle.evaluate( ( node ) => node.getBoundingClientRect().right );
		const initial = await edge();
		await toggle.press( 'Space' );
		await expect( toggle ).not.toBeChecked();
		await expect( panel.getByRole( 'button', { name: 'Inspect unsaved change: Custom colours' } ) ).toBeVisible();
		expect( await edge() ).toBeCloseTo( initial, 0 );
		await panel.getByRole( 'button', { name: 'Reset: Custom colours' } ).click();
		await expect( toggle ).toBeChecked();
		await expect( panel.getByRole( 'button', { name: 'Reset: Custom colours' } ) ).toHaveCount( 0 );
		expect( await panel.evaluate( ( node ) => node.scrollWidth <= node.clientWidth ) ).toBeTruthy();
	} );
}

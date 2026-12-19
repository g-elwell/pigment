import { test, expect } from '@playwright/test';

for ( const width of [ 320, 390, 900, 1100 ] ) {
	test( `Settings study at ${ width }px`, { tag: '@merge' }, async ( { page }, info ) => {
		await page.setViewportSize( { width, height: 850 } );
		const story = width > 900 ? 'comparison' : 'narrow';
		await page.goto( '/iframe.html?id=settings-study--' + story + '&viewMode=story' );
		const panel = page.getByRole( 'region', { name: 'Aligned' } );
		const toggle = panel.getByLabel( 'Custom colours', { exact: true } );
		await expect( toggle ).toBeChecked();
		const edge = () => toggle.evaluate( ( node ) => node.getBoundingClientRect().right );
		await page.evaluate( () => document.fonts.ready );
		const initial = await edge();
		const checkRows = async () => {
			const names = panel.locator( '.is-toggle .pigment-property-label strong' );
			await expect( names ).toHaveCount( 4 );
			for ( const name of await names.all() ) {
				expect( await name.evaluate( ( node ) => node.getBoundingClientRect().width ) ).toBeGreaterThan( 80 );
			}
			for ( const input of await panel.getByRole( 'checkbox' ).all() ) {
				expect( await input.evaluate( ( node ) => node.getBoundingClientRect().right ) ).toBeCloseTo( initial, 0 );
			}
		};
		await checkRows();
		await page.screenshot( { path: info.outputPath( 'settings-initial.png' ), fullPage: true, animations: 'disabled' } );
		const details = panel.getByRole( 'button', { name: 'Style sources: Custom colours' } );
		await details.click();
		await expect( page.locator( '.pigment-change-popover' ).getByText( 'Inherited', { exact: true } ) ).toBeVisible();
		await page.keyboard.press( 'Escape' );
		await expect( details ).toHaveAttribute( 'aria-expanded', 'false' );
		await toggle.press( 'Space' );
		await expect( toggle ).not.toBeChecked();
		await details.click();
		await expect( page.getByText( 'Inherited value: On', { exact: true } ) ).toBeVisible();
		await page.keyboard.press( 'Escape' );
		await expect( panel.getByRole( 'button', { name: 'Inspect unsaved change: Custom colours' } ) ).toBeVisible();
		await page.screenshot( { path: info.outputPath( 'settings-edited.png' ), fullPage: true, animations: 'disabled' } );
		await checkRows();
		expect( await edge() ).toBeCloseTo( initial, 0 );
		await panel.getByRole( 'button', { name: 'Reset: Custom colours' } ).click();
		await expect( toggle ).toBeChecked();
		await expect( panel.getByRole( 'button', { name: 'Reset: Custom colours' } ) ).toHaveCount( 0 );
		expect( await panel.evaluate( ( node ) => node.scrollWidth <= node.clientWidth ) ).toBeTruthy();
	} );
}

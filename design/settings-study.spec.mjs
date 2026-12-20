import { test, expect } from '@playwright/test';

for ( const width of [ 320, 390, 900, 1100 ] ) {
	test(
		`Settings study at ${ width }px`,
		{ tag: '@merge' },
		async ( { page }, info ) => {
			await page.setViewportSize( { width, height: 850 } );
			const story = width > 900 ? 'comparison' : 'narrow';
			await page.goto(
				'/iframe.html?id=settings-study--' + story + '&viewMode=story'
			);
			const panel = page.getByRole( 'region', { name: 'Aligned' } );
			const toggle = panel.getByLabel( 'Custom colours', {
				exact: true,
			} );
			await expect( toggle ).toBeChecked();
			const edge = () =>
				toggle.evaluate(
					( node ) => node.getBoundingClientRect().right
				);
			await page.evaluate( () => document.fonts.ready );
			const initial = await edge();
			const checkRows = async () => {
				const names = panel.locator(
					'.is-toggle .pigment-property-label strong'
				);
				await expect( names ).toHaveCount( 4 );
				for ( const name of await names.all() ) {
					expect(
						await name.evaluate(
							( node ) => node.getBoundingClientRect().width
						)
					).toBeGreaterThan( 80 );
				}
				for ( const input of await panel
					.getByRole( 'checkbox' )
					.all() ) {
					expect(
						await input.evaluate(
							( node ) => node.getBoundingClientRect().right
						)
					).toBeCloseTo( initial, 0 );
				}
			};
			await checkRows();
			await page.screenshot( {
				path: info.outputPath( 'settings-initial.png' ),
				fullPage: true,
				animations: 'disabled',
			} );
			const details = panel.getByRole( 'button', {
				name: 'Style sources: Custom colours',
			} );
			await details.click();
			await expect(
				page
					.locator( '.pigment-change-popover' )
					.getByText( 'Inherited', { exact: true } )
			).toBeVisible();
			await page.keyboard.press( 'Escape' );
			await expect( details ).toHaveAttribute( 'aria-expanded', 'false' );
			await toggle.press( 'Space' );
			await expect( toggle ).not.toBeChecked();
			await details.click();
			await expect(
				page.getByText( 'Inherited value: On', { exact: true } )
			).toBeVisible();
			await page.keyboard.press( 'Escape' );
			await expect(
				panel.getByRole( 'button', {
					name: 'Inspect unsaved change: Custom colours',
				} )
			).toBeVisible();
			await page.screenshot( {
				path: info.outputPath( 'settings-edited.png' ),
				fullPage: true,
				animations: 'disabled',
			} );
			await checkRows();
			expect( await edge() ).toBeCloseTo( initial, 0 );
			await panel
				.getByRole( 'button', { name: 'Reset: Custom colours' } )
				.click();
			await expect( toggle ).toBeChecked();
			await expect(
				panel.getByRole( 'button', { name: 'Reset: Custom colours' } )
			).toHaveCount( 0 );
			expect(
				await panel.evaluate(
					( node ) => node.scrollWidth <= node.clientWidth
				)
			).toBeTruthy();
		}
	);
}

for ( const width of [ 320, 390, 900, 1100 ] ) {
	test(
		`Mixed Settings at ${ width }px`,
		{ tag: '@merge' },
		async ( { page }, info ) => {
			await page.setViewportSize( { width, height: 950 } );
			await page.goto(
				'/iframe.html?id=settings-study--mixed&viewMode=story'
			);
			const panel = page.getByRole( 'region', {
				name: 'Contextual sources',
			} );
			const unit = panel.getByRole( 'combobox' );
			await expect( unit ).toHaveValue( 'px' );
			await page.evaluate( () => document.fonts.ready );
			await page.screenshot( {
				path: info.outputPath( 'settings-mixed.png' ),
				fullPage: true,
			} );
			const source = panel.getByRole( 'button', {
				name: 'Style sources: Custom colours',
			} );
			await source.focus();
			await expect( source ).toHaveCSS( 'opacity', '1' );
			await panel
				.getByLabel( 'Custom colours', { exact: true } )
				.press( 'Space' );
			await unit.selectOption( 'em' );
			await panel.getByLabel( 'Steps', { exact: true } ).fill( '9' );
			await panel
				.getByLabel( 'Scale name', { exact: true } )
				.fill( 'Compact' );
			const indicators = panel.getByRole( 'button', {
				name: /^Inspect unsaved change:/,
			} );
			await expect( indicators ).toHaveCount( 4 );
			const positions = await indicators.evaluateAll( ( buttons ) =>
				buttons.map( ( button ) => button.getBoundingClientRect().left )
			);
			expect( new Set( positions ).size ).toBe( 1 );
			const label = panel
				.locator( 'strong' )
				.filter( { hasText: 'Measurement unit' } );
			expect(
				await label.evaluate( ( node ) => {
					const word = document.createRange();
					word.setStart( node.firstChild, 0 );
					word.setEnd( node.firstChild, 'Measurement'.length );
					return word.getClientRects().length;
				} )
			).toBe( 1 );
			await page.screenshot( {
				path: info.outputPath( 'settings-mixed-edited.png' ),
				fullPage: true,
			} );
			expect(
				await panel.evaluate(
					( node ) => node.scrollWidth <= node.clientWidth
				)
			).toBeTruthy();
			await panel
				.getByRole( 'button', { name: 'Reset: Measurement unit' } )
				.click();
			await expect( unit ).toHaveValue( 'rem' );
			await panel
				.getByRole( 'button', {
					name: 'Inspect unsaved change: Measurement unit',
				} )
				.click();
			await page
				.getByRole( 'button', { name: 'Restore saved value' } )
				.click();
			await expect( unit ).toHaveValue( 'px' );
		}
	);
}

for ( const width of [ 320, 1100 ] ) {
	test(
		`Allowed units at ${ width }px`,
		{ tag: '@merge' },
		async ( { page }, info ) => {
			await page.setViewportSize( { width, height: 640 } );
			await page.goto(
				'/iframe.html?id=property-fields-settings--allowed-units&viewMode=story'
			);
			const group = page.getByRole( 'group', { name: 'Allowed units' } );
			const buttons = group.getByRole( 'button' );
			await expect( buttons ).toHaveCount( 9 );
			await page.evaluate( () => document.fonts.ready );
			const positions = () =>
				buttons.evaluateAll( ( items ) =>
					items.map( ( item ) => {
						const { left, top, height } = item.getBoundingClientRect();
						return { left, top, height };
					} )
				);
			const initial = await positions();
			expect( new Set( initial.map( ( item ) => item.left ) ).size ).toBe(
				3
			);
			for ( const item of initial ) {
				expect( item.height ).toBeGreaterThanOrEqual(
					width === 320 ? 44 : 32
				);
			}
			const vmax = group.getByRole( 'button', { name: 'vmax' } );
			await vmax.press( 'Space' );
			await expect( vmax ).toHaveAttribute( 'aria-pressed', 'true' );
			await expect( vmax.locator( 'svg' ) ).toBeVisible();
			await expect(
				group.getByRole( 'button', { pressed: true } )
			).toHaveCount( 3 );
			expect( await positions() ).toEqual( initial );
			await page.screenshot( {
				path: info.outputPath( 'settings-units.png' ),
			} );
			await page
				.getByRole( 'button', { name: 'Reset: Allowed units' } )
				.click();
			await expect( vmax ).toHaveAttribute( 'aria-pressed', 'false' );
			await expect(
				group.getByRole( 'button', { pressed: true } )
			).toHaveCount( 2 );
			expect( await positions() ).toEqual( initial );
		}
	);
}

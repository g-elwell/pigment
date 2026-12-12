// Preview-only adapter: augment native CSS selectors in the rendered document.
// Declarations, order and specificity stay authoritative.
const marker = 'data-pigment-preview-state';
const wrappers = '[data-type], [data-pigment-block]';
const interactive = 'a, button, input, select, textarea, [tabindex]';
const states = [
	'hover',
	'focus',
	'focus-visible',
	'focus-within',
	'active',
	'visited',
	'link',
	'any-link',
];
const fallbackElements = {
	button: '.wp-element-button, .wp-block-button__link, button',
	link: 'a:not(.wp-element-button):not(.wp-block-button__link)',
	heading: 'h1,h2,h3,h4,h5,h6',
	caption: 'figcaption, .wp-element-caption',
	cite: 'cite',
};

// Skip strings, escaped characters, attribute selectors and pseudo-elements.
// :is() adds an alternative with the specificity of the original pseudo-class.
export function simulatedSelector( selector, activeState = '' ) {
	return selector.replace(
		/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\\.|\[(?:\\.|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^\]"'])*\]|::[\w-]+|:([\w-]+)/g,
		( match, state ) => {
			if ( ! states.includes( state ) ) {
				return match;
			}
			const attr = '[' + marker + '~="' + state + '"]';
			if ( state === 'visited' ) {
				// Never inspect or rely on browser history.
				return activeState === 'visited' ? attr : match;
			}
			if ( state === 'link' ) {
				return (
					':is(:link,' +
					attr +
					'):not(:where([' +
					marker +
					'~="visited"]))'
				);
			}
			return ':is(' + match + ',' + attr + ')';
		}
	);
}

function query( root, selector ) {
	try {
		return Array.from( root.querySelectorAll( selector ) );
	} catch {
		return [];
	}
}

function targetNodes( doc, target, selectors ) {
	const block = target.includes( 'blocks' )
		? target[ target.indexOf( 'blocks' ) + 1 ]
		: '';
	const element = target.includes( 'elements' )
		? target[ target.indexOf( 'elements' ) + 1 ]
		: '';
	const variation = target.includes( 'variations' )
		? target[ target.indexOf( 'variations' ) + 1 ]
		: '';
	const nativeElement = selectors?.elements?.[ element ];
	const elementSelector =
		element &&
		( typeof nativeElement === 'string'
			? nativeElement
			: fallbackElements[ element ] ||
				( /^h[1-6]$/.test( element )
					? element
					: '.wp-element-' + element ) );
	if ( ! block ) {
		return elementSelector ? query( doc, elementSelector ) : [];
	}
	const roots = query(
		doc,
		'[data-type="' + block + '"], [data-pigment-block="' + block + '"]'
	);
	if ( ! roots.length ) {
		roots.push(
			...query(
				doc,
				'.wp-block-' +
					block.replace( /^core\//, '' ).replace( '/', '-' )
			)
		);
	}
	const matches = [];
	for ( const root of roots ) {
		if ( variation && ! root.matches( '.is-style-' + variation ) ) {
			continue;
		}
		if ( elementSelector ) {
			if ( query( doc, elementSelector ).includes( root ) ) {
				matches.push( root );
			}
			matches.push( ...query( root, elementSelector ) );
			continue;
		}
		// A block's own controls can inherit element styles. Do not mark
		// controls belonging to unrelated nested child blocks.
		const owned = ( node ) => {
			const owner = node.closest( wrappers );
			return ! owner || owner === root;
		};
		const native = selectors?.blocks?.[ block ];
		const nodes =
			typeof native === 'string'
				? query( doc, native ).filter(
						( node ) =>
							( node === root || root.contains( node ) ) &&
							owned( node )
					)
				: [];
		const nativeControls = nodes.filter( ( node ) => node !== root );
		const controls = nativeControls.length
			? nativeControls
			: query( root, interactive ).filter( owned );
		matches.push( ...( controls.length ? controls : [ root ] ) );
	}
	return matches;
}

/**
 * Apply reversible state to one preview document, including late-loaded styles.
 * @param {Document} doc       The preview document.
 * @param {Object}   preview   State and native style target.
 * @param {Object}   selectors Native element and block selectors.
 * @return {() => void} Restore native selectors and remove simulated state.
 */
export function simulateDocument( doc, preview, selectors ) {
	const state = preview?.state?.slice( 1 );
	if (
		! states.includes( state ) ||
		! Array.isArray( preview.target ) ||
		! preview.target.length ||
		! doc?.documentElement ||
		! doc.defaultView
	) {
		return () => {};
	}
	const view = doc.defaultView;
	const modified = new Map();
	const marked = new Set();
	let scheduled = 0;
	const apply = () => {
		scheduled = 0;
		const targets = targetNodes( doc, preview.target, selectors );
		const next = new Map();
		const add = ( node, name ) => {
			if ( ! next.has( node ) ) {
				next.set( node, new Set() );
			}
			next.get( node ).add( name );
		};
		for ( const node of targets ) {
			add( node, state );
			if ( state === 'focus-visible' ) {
				add( node, 'focus' );
			}
			if (
				[ 'hover', 'focus', 'focus-visible', 'focus-within' ].includes(
					state
				)
			) {
				for (
					let ancestor = node;
					ancestor;
					ancestor = ancestor.parentElement
				) {
					add(
						ancestor,
						state === 'hover' ? 'hover' : 'focus-within'
					);
				}
			}
		}
		for ( const node of marked ) {
			if ( ! next.has( node ) ) {
				node.removeAttribute( marker );
				marked.delete( node );
			}
		}
		for ( const [ node, names ] of next ) {
			const value = [ ...names ].join( ' ' );
			if ( node.getAttribute( marker ) !== value ) {
				node.setAttribute( marker, value );
			}
			marked.add( node );
		}
		if ( ! targets.length ) {
			for ( const [ rule, pair ] of modified ) {
				if ( rule.selectorText === pair.after ) {
					rule.selectorText = pair.before;
				}
			}
			modified.clear();
			return;
		}
		const seen = new Set();
		const currentRules = new Set();
		const visit = ( sheet ) => {
			if ( ! sheet || seen.has( sheet ) ) {
				return;
			}
			seen.add( sheet );
			try {
				for ( const rule of Array.from( sheet.cssRules || [] ) ) {
					if ( typeof rule.selectorText === 'string' ) {
						currentRules.add( rule );
						const current = rule.selectorText;
						const previous = modified.get( rule );
						if ( ! previous || current !== previous.after ) {
							const selector = simulatedSelector(
								current,
								state
							);
							if ( selector !== current ) {
								rule.selectorText = selector;
								if ( rule.selectorText !== current ) {
									modified.set( rule, {
										before: current,
										after: rule.selectorText,
									} );
								}
							}
						}
					}
					if ( rule.styleSheet ) {
						visit( rule.styleSheet );
					}
					if ( rule.cssRules ) {
						visit( rule );
					}
				}
			} catch {
				// Inaccessible cross-origin sheets remain native and untouched.
			}
		};
		for ( const sheet of [
			...doc.styleSheets,
			...( doc.adoptedStyleSheets || [] ),
		] ) {
			visit( sheet );
		}
		for ( const rule of modified.keys() ) {
			if ( ! currentRules.has( rule ) ) {
				modified.delete( rule );
			}
		}
	};
	const schedule = () => {
		if ( ! scheduled ) {
			scheduled = view.requestAnimationFrame( apply );
		}
	};
	const observer = new view.MutationObserver( schedule );
	observer.observe( doc.documentElement, {
		subtree: true,
		childList: true,
		characterData: true,
		attributes: true,
		attributeFilter: [ 'class', 'data-type', 'data-pigment-block' ],
	} );
	doc.addEventListener( 'load', schedule, true );
	apply();
	return () => {
		observer.disconnect();
		doc.removeEventListener( 'load', schedule, true );
		if ( scheduled ) {
			view.cancelAnimationFrame( scheduled );
		}
		for ( const [ rule, pair ] of modified ) {
			if ( rule.selectorText === pair.after ) {
				rule.selectorText = pair.before;
			}
		}
		for ( const node of marked ) {
			node.removeAttribute( marker );
		}
	};
}

/**
 * Bind only this preview's own iframes, rebinding on native navigation.
 * @param {HTMLElement} root      Preview frame container.
 * @param {Object}      preview   State and native style target.
 * @param {Object}      selectors Native element and block selectors.
 * @return {() => void} Disconnect and restore each preview.
 */
export function connectPreviewState( root, preview, selectors ) {
	if ( ! root || ! preview?.state ) {
		return () => {};
	}
	const cleanups = new Map();
	const attach = () => {
		for ( const [ iframe, cleanup ] of cleanups ) {
			if ( ! root.contains( iframe ) ) {
				cleanup();
				cleanups.delete( iframe );
			}
		}
		for ( const iframe of root.querySelectorAll( 'iframe' ) ) {
			if ( cleanups.has( iframe ) ) {
				continue;
			}
			let remove;
			const bind = () => {
				remove?.();
				try {
					remove = simulateDocument(
						iframe.contentDocument,
						preview,
						selectors
					);
				} catch {
					// Navigations can make the document inaccessible.
				}
			};
			iframe.addEventListener( 'load', bind );
			bind();
			cleanups.set( iframe, () => {
				iframe.removeEventListener( 'load', bind );
				remove?.();
			} );
		}
	};
	const observer = new root.ownerDocument.defaultView.MutationObserver(
		attach
	);
	observer.observe( root, { subtree: true, childList: true } );
	attach();
	return () => {
		observer.disconnect();
		cleanups.forEach( ( cleanup ) => cleanup() );
	};
}

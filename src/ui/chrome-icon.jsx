import {
	AlignLeft,
	AlignCenter,
	AlignRight,
	AlignJustify,
	ArrowLeft,
	ArrowLeftRight,
	ArrowUp,
	Check,
	Component,
	ChevronDown,
	ChevronLeft,
	ChevronRight,
	Ellipsis,
	ExternalLink,
	Frame,
	Filter,
	Globe,
	Grid2X2,
	Group,
	Image,
	LayoutGrid,
	Minus,
	Move,
	Layers2,
	PanelLeft,
	PanelRight,
	Plus,
	RotateCcw,
	Settings,
	SlidersHorizontal,
	Square,
	SquareDashed,
	Type,
	X,
} from 'lucide-react';
import styles from './chrome-icon.module.css';

const chromeIcons = {
	left: AlignLeft,
	center: AlignCenter,
	right: AlignRight,
	justify: AlignJustify,
	tokens: Component,
	global: Globe,
	palette: Grid2X2,
	styles: SlidersHorizontal,
	settings: Settings,
	layers: PanelLeft,
	inspector: PanelRight,
	plus: Plus,
	minus: Minus,
	back: ArrowLeft,
	arrowUp: ArrowUp,
	swap: ArrowLeftRight,
	external: ExternalLink,
	check: Check,
	chevronDown: ChevronDown,
	chevronLeft: ChevronLeft,
	chevronRight: ChevronRight,
	frame: Frame,
	spacing: ArrowLeftRight,
	layout: LayoutGrid,
	shadow: Layers2,
	filter: Filter,
	outline: SquareDashed,
	position: Move,
	block: Square,
	text: Type,
	image: Image,
	group: Group,
	reset: RotateCcw,
	more: Ellipsis,
	close: X,
};

export function ChromeIcon( { name } ) {
	const Glyph = chromeIcons[ name ] || Square;
	return (
		<Glyph
			aria-hidden="true"
			focusable="false"
			className={ styles.icon + ' pigment-chrome-icon' }
			size={ 16 }
			strokeWidth={ 1.8 }
		/>
	);
}

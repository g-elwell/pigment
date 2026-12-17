import { ThemeSourceEditor } from '../src/ui/theme-source-editor';

const source = '{\n  "version": 3,\n  "settings": {},\n  "styles": {}\n}';

export default { title: 'Compositions/Theme source', component: ThemeSourceEditor };

export const Editor = {
	args: {
		onLoad: async () => ( { source } ),
		onImport: async ( text ) => {
			JSON.parse( text );
			return { source: text };
		},
		onExport: () => {},
		onClose: () => {},
	},
};

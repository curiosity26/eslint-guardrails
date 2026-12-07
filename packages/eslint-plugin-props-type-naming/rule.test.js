'use strict'

const { createTsTester, skipWithoutParser } = require('../../test-kit')
const rule = require('./rule')

const tsTester = createTsTester()

if (tsTester) {
	tsTester.run('props-type-naming', rule, {
		valid: [
			{
				name: 'an FC with its exported props type',
				code: `export type DataListProps = { readonly listId: string }; export const DataList: FC<DataListProps> = ({ listId }) => null`,
				filename: 'DataList.tsx',
			},
			{ name: 'a component with no props', code: `export const RecorderScreen: FC = () => null`, filename: 'RecorderScreen.tsx' },
			{
				name: 'a generic component',
				code: `export type ItemListProps<T> = { readonly items: readonly T[] }; export const ItemList = <T,>({ items }: ItemListProps<T>): ReactNode => null`,
				filename: 'ItemList.tsx',
			},
			{
				name: 'a props type exported in a list',
				code: `type CardProps = { readonly title: string }; const Card: React.FC<CardProps> = () => null; export { Card, type CardProps }`,
				filename: 'Card.tsx',
			},
			{ name: 'an uppercase function outside a JSX file is not treated as a component', code: `export const Parse = (input: Options) => input`, filename: 'Parse.ts' },
			{
				name: 'an unexported props type when export is not required',
				code: `type CardProps = { readonly title: string }; export const Card: FC<CardProps> = () => null`,
				filename: 'Card.tsx',
				options: [{ requireExport: false }],
			},
		],
		invalid: [
			{
				name: 'a props type named for something else',
				code: `export type SomeProps = { readonly name: string }; export const MyComponent: FC<SomeProps> = ({ name }) => null`,
				filename: 'MyComponent.tsx',
				errors: [{ messageId: 'wrongName', data: { component: 'MyComponent', expected: 'MyComponentProps', actual: 'SomeProps' } }],
			},
			{
				name: 'inline props',
				code: `export const Badge: FC<{ readonly label: string }> = ({ label }) => null`,
				filename: 'Badge.tsx',
				errors: [{ messageId: 'inlineProps', data: { component: 'Badge', expected: 'BadgeProps' } }],
			},
			{
				name: 'a props type that is not exported',
				code: `type CardProps = { readonly title: string }; export const Card: FC<CardProps> = () => null`,
				filename: 'Card.tsx',
				errors: [{ messageId: 'notExported', data: { component: 'Card', expected: 'CardProps' } }],
			},
			{
				name: 'a function declaration component in a TSX file',
				code: `export type Options = { readonly a: string }; export function Panel(props: Options) { return null }`,
				filename: 'Panel.tsx',
				errors: [{ messageId: 'wrongName', data: { component: 'Panel', expected: 'PanelProps', actual: 'Options' } }],
			},
			{
				name: 'a different suffix',
				code: `export type CardProps = {}; export const Card: FC<CardProps> = () => null`,
				filename: 'Card.tsx',
				options: [{ suffix: 'Properties' }],
				errors: [{ messageId: 'wrongName', data: { component: 'Card', expected: 'CardProperties', actual: 'CardProps' } }],
			},
		],
	})
} else {
	skipWithoutParser('props-type-naming')
}

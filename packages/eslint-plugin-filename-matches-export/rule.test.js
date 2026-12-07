'use strict'

const { createJsTester, createTsTester, skipWithoutParser } = require('../../test-kit')
const rule = require('./rule')

createJsTester().run('filename-matches-export', rule, {
	valid: [
		{ name: 'a function in a file named after it', code: `const pad = (n) => n; export const formatTrackLength = (s) => pad(s)`, filename: 'src/formatTrackLength.js' },
		{ name: 'a component', code: `export const DataList = () => null`, filename: 'DataList.jsx' },
		{ name: 'a barrel file', code: `export { a } from './a'; export { b } from './b'`, filename: 'src/things/index.js' },
		{ name: 'a re-export only file is left alone', code: `export { a } from './a'`, filename: 'public.js' },
		{ name: 'a test file', code: `export const helper = 1; export const other = 2`, filename: 'thing.test.js' },
		{ name: 'a config file with a default export', code: `export default { plugins: [] }`, filename: 'vite.config.js' },
		{ name: 'an anonymous default export has no name to match', code: `export default () => null`, filename: 'anything.js' },
		{ name: 'a raised export limit', code: `export const a = 1; export const b = 2`, filename: 'constants.js', options: [{ maxValueExports: 2 }] },
	],
	invalid: [
		{
			name: 'a component whose file has another name',
			code: `export const MyBadlyNamedComponent = () => null`,
			filename: 'src/MyComponent.jsx',
			errors: [{ messageId: 'mismatch', data: { name: 'MyBadlyNamedComponent', extension: '.jsx', file: 'MyComponent.jsx' } }],
		},
		{
			name: 'wrong casing',
			code: `export function FormatDate() {}`,
			filename: 'formatDate.js',
			errors: [{ messageId: 'mismatch' }],
		},
		{
			name: 'a helper exported beside the main export',
			code: `export const padTwoDigits = (n) => n; export const formatTrackLength = (s) => s`,
			filename: 'formatTrackLength.js',
			errors: [{ messageId: 'tooManyExports', data: { count: 2, max: 1, names: 'padTwoDigits, formatTrackLength' } }],
		},
		{
			name: 'a named default export that does not match',
			code: `const formatTrackLength = (s) => s; export default formatTrackLength`,
			filename: 'format.js',
			errors: [{ messageId: 'mismatch', data: { name: 'formatTrackLength', extension: '.js', file: 'format.js' } }],
		},
		{
			name: 'a local export list',
			code: `const a = 1; const b = 2; export { a, b }`,
			filename: 'a.js',
			errors: [{ messageId: 'tooManyExports' }],
		},
	],
})

const tsTester = createTsTester()

if (tsTester) {
	tsTester.run('filename-matches-export (TypeScript)', rule, {
		valid: [
			{
				name: 'a component with its props type',
				code: `export type DataListProps = { readonly listId: string }; export const DataList = (props: DataListProps) => null`,
				filename: 'DataList.tsx',
			},
			{
				name: 'a const and the union type derived from it',
				code: `export const ListStatus = { Draft: 'draft' } as const; export type ListStatus = (typeof ListStatus)[keyof typeof ListStatus]`,
				filename: 'ListStatus.ts',
			},
			{ name: 'a file that is only one type', code: `export type SaveState = { readonly status: 'idle' }`, filename: 'SaveState.ts' },
			{ name: 'a shared types file', code: `export type A = string; export type B = number`, filename: 'types.ts' },
			{
				name: 'overloads count as one export',
				code: `export function formatDate(value: Date): string; export function formatDate(value: Date | null): string | null; export function formatDate(value: Date | null): string | null { return null }`,
				filename: 'formatDate.ts',
			},
			{ name: 'a declaration file', code: `export const a: number; export const b: number`, filename: 'globals.d.ts' },
		],
		invalid: [
			{
				name: 'a single type in a file with another name',
				code: `export type SaveState = { readonly status: 'idle' }`,
				filename: 'state.ts',
				errors: [{ messageId: 'mismatch', data: { name: 'SaveState', extension: '.ts', file: 'state.ts' } }],
			},
			{
				name: 'types count when companions are off',
				code: `export type FooProps = {}; export const Foo = (props: FooProps) => null`,
				filename: 'Foo.tsx',
				options: [{ allowTypeCompanions: false }],
				errors: [{ messageId: 'tooManyExports', data: { count: 2, max: 1, names: 'Foo, FooProps' } }],
			},
		],
	})
} else {
	skipWithoutParser('filename-matches-export (TypeScript)')
}

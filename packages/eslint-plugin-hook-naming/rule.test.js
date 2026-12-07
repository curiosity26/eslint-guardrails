'use strict'

const { createJsTester, createTsTester, skipWithoutParser } = require('../../test-kit')
const rule = require('./rule')

createJsTester().run('hook-naming', rule, {
	valid: [
		{ name: 'a JavaScript hook has no return type to check', code: `export const useDataList = (id) => ({ id })`, filename: 'useDataList.js' },
		{ name: 'not a hook', code: `export const user = () => null; export const used = 1`, filename: 'user.js' },
		{ name: 'an unexported hook is not checked', code: `const useData = () => null`, filename: 'thing.js' },
	],
	invalid: [
		{
			name: 'a vague name',
			code: `export const useData = () => null`,
			filename: 'useData.js',
			errors: [{ messageId: 'bannedName', data: { name: 'useData' } }],
		},
		{
			name: 'a project-specific banned name',
			code: `export function useThing() {}`,
			filename: 'useThing.js',
			options: [{ bannedNames: ['useThing'] }],
			errors: [{ messageId: 'bannedName', data: { name: 'useThing' } }],
		},
	],
})

const tsTester = createTsTester()

if (tsTester) {
	tsTester.run('hook-naming (TypeScript)', rule, {
		valid: [
			{
				name: 'a hook with its result type',
				code: `export type UseDataListResult = { readonly query: string }; export const useDataList = (listId: string): UseDataListResult => ({ query: listId })`,
				filename: 'useDataList.ts',
			},
			{ name: 'a function declaration', code: `export function useRecorder(): UseRecorderResult { return value }`, filename: 'useRecorder.ts' },
			{ name: 'a simple return needs no named type', code: `export const useIsOnline = (): boolean => true; export const useToggle = (): readonly [boolean, () => void] => [true, () => {}]`, filename: 'hooks.ts' },
			{ name: 'the result type check turned off', code: `export const useDataList = (id: string) => ({ id })`, filename: 'useDataList.ts', options: [{ requireResultType: false }] },
		],
		invalid: [
			{
				name: 'no return type',
				code: `export const useDataList = (listId: string) => ({ listId })`,
				filename: 'useDataList.ts',
				errors: [{ messageId: 'missingResultType', data: { name: 'useDataList', expected: 'UseDataListResult' } }],
			},
			{
				name: 'a result type with another name',
				code: `export const useDataList = (listId: string): ListState => state`,
				filename: 'useDataList.ts',
				errors: [{ messageId: 'wrongResultType', data: { name: 'useDataList', expected: 'UseDataListResult', actual: 'ListState' } }],
			},
			{
				name: 'an inline object type',
				code: `export function useRecorder(): { isRecording: boolean } { return value }`,
				filename: 'useRecorder.ts',
				errors: [{ messageId: 'wrongResultType' }],
			},
			{
				name: 'a simple return rejected when the exception is off',
				code: `export const useIsOnline = (): boolean => true`,
				filename: 'useIsOnline.ts',
				options: [{ allowSimpleReturn: false }],
				errors: [{ messageId: 'wrongResultType', data: { name: 'useIsOnline', expected: 'UseIsOnlineResult', actual: 'boolean' } }],
			},
		],
	})
} else {
	skipWithoutParser('hook-naming (TypeScript)')
}

'use strict'

const { createTsTester, skipWithoutParser } = require('../../test-kit')
const rule = require('./rule')

const tsTester = createTsTester()

if (tsTester) {
	tsTester.run('unknown-only-in-guards', rule, {
		valid: [
			{ name: 'a type guard', code: `export const isListItem = (value: unknown): value is ListItem => typeof value === 'object'` },
			{ name: 'an assertion function', code: `export function assertIsListItem(value: unknown): asserts value is ListItem {}` },
			{ name: 'a guard recognised by its name', code: `const isRecord = (value: unknown): boolean => typeof value === 'object'` },
			{ name: 'a caught error', code: `try { run() } catch (error: unknown) { report(error) }` },
			{ name: 'a function that handles a caught error', code: `export const getErrorMessage = (error: unknown): string => String(error)` },
			{ name: 'a raw value on its way into a guard', code: `const data: unknown = await response.json()` },
			{ name: 'unknown inside another type', code: `const fields: Readonly<Record<string, unknown>> = {}; type Fn = <T extends unknown>(items: unknown[]) => T` },
			{ name: 'a project guard naming convention', code: `const checkShape = (input: unknown): boolean => true`, options: [{ guardPattern: '^check[A-Z]' }] },
		],
		invalid: [
			{
				name: 'an ordinary function that takes unknown',
				code: `export const save = (answer: unknown): void => { send(answer) }`,
				errors: [{ messageId: 'parameter', data: { name: 'answer' } }],
			},
			{
				name: 'a parameter with a default value',
				code: `function render(config: unknown = {}) {}`,
				errors: [{ messageId: 'parameter', data: { name: 'config' } }],
			},
			{
				name: 'a function that returns unknown',
				code: `export const parse = (text: string): unknown => JSON.parse(text)`,
				errors: [{ messageId: 'returnType' }],
			},
			{
				name: 'asserting through unknown',
				code: `const items = data as unknown as ListItem[]`,
				errors: [{ messageId: 'assertion' }],
			},
			{
				name: 'a property typed as unknown',
				code: `type Message = { readonly payload: unknown }`,
				errors: [{ messageId: 'other' }],
			},
			{
				name: 'a held variable when variables are not allowed',
				code: `const data: unknown = load()`,
				options: [{ allowVariables: false }],
				errors: [{ messageId: 'variable' }],
			},
			{
				name: 'nested unknown when nesting is not allowed',
				code: `const fields: Record<string, unknown> = {}`,
				options: [{ allowNested: false }],
				errors: [{ messageId: 'other' }],
			},
		],
	})
} else {
	skipWithoutParser('unknown-only-in-guards')
}

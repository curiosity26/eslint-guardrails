'use strict'

const path = require('node:path')

const { createJsTester, createTypedTester, skipWithoutParser } = require('../../test-kit')
const rule = require('./rule')

const fixturesDir = path.join(__dirname, 'fixtures')
const filename = path.join(fixturesDir, 'file.ts')

const prelude = `
	type SaveState =
		| { readonly status: 'idle' }
		| { readonly status: 'saving' }
		| { readonly status: 'failed'; readonly error: Error }
	declare const assertNever: (value: never) => never
	declare const fail: (value: never) => never
	declare const state: SaveState
`

createJsTester().run('require-assert-never (without type information)', rule, {
	valid: [
		{ name: 'stays quiet when it cannot tell which switches are on unions', code: `switch (x) { case 1: break }` },
		{
			name: 'a complete switch with unionsOnly off',
			code: `switch (x) { case 1: break; default: assertNever(x) }`,
			options: [{ unionsOnly: false }],
		},
	],
	invalid: [
		{
			name: 'every switch is checked with unionsOnly off',
			code: `switch (x) { case 1: break }`,
			options: [{ unionsOnly: false }],
			errors: [{ messageId: 'missingDefault', data: { helper: 'assertNever' } }],
		},
		{
			name: 'a call inside a nested function does not count',
			code: `switch (x) { case 1: break; default: later(() => assertNever(x)) }`,
			options: [{ unionsOnly: false }],
			errors: [{ messageId: 'defaultWithoutHelper', data: { helper: 'assertNever' } }],
		},
	],
})

const typedTester = createTypedTester(fixturesDir)

if (typedTester) {
	typedTester.run('require-assert-never', rule, {
		valid: [
			{
				name: 'a switch on a union that ends with assertNever',
				filename,
				code: `${prelude}
					export const message = (): string => {
						switch (state.status) {
							case 'idle': return ''
							case 'saving': return 'Saving'
							case 'failed': return state.error.message
							default: return assertNever(state)
						}
					}
				`,
			},
			{
				name: 'a switch on a plain string is left alone',
				filename,
				code: `${prelude}
					declare const key: string
					switch (key) { case 'a': break }
				`,
			},
			{
				name: 'a project helper name',
				filename,
				code: `${prelude}
					switch (state.status) { case 'idle': break; default: fail(state as never) }
				`,
				options: [{ helperNames: ['fail'] }],
			},
		],
		invalid: [
			{
				name: 'a switch on a union with no default',
				filename,
				code: `${prelude}
					switch (state.status) { case 'idle': break; case 'saving': break; case 'failed': break }
				`,
				errors: [{ messageId: 'missingDefault', data: { helper: 'assertNever' } }],
			},
			{
				name: 'a default that swallows unhandled members',
				filename,
				code: `${prelude}
					export const message = (): string => {
						switch (state.status) {
							case 'saving': return 'Saving'
							default: return ''
						}
					}
				`,
				errors: [{ messageId: 'defaultWithoutHelper', data: { helper: 'assertNever' } }],
			},
		],
	})
} else {
	skipWithoutParser('require-assert-never (typed)')
}

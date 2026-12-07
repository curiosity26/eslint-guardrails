'use strict'

const { createJsTester, createTsTester, skipWithoutParser } = require('../../test-kit')
const rule = require('./rule')

createJsTester().run('no-module-state', rule, {
	valid: [
		{ name: 'constants', code: `const limit = 20; export const labels = { a: 'A' }; const pattern = new RegExp('x')` },
		{
			name: 'state inside a function',
			code: `
				export const makeCounter = () => {
					let count = 0
					const seen = new Set()
					return () => count++
				}
			`,
		},
		{ name: 'a constructor that is not in the list', code: `const cache = new Map()`, options: [{ mutableConstructors: ['Set'] }] },
	],
	invalid: [
		{
			name: 'a module-level let',
			code: `let isRecording = false`,
			errors: [{ messageId: 'mutableBinding', data: { kind: 'let', name: 'isRecording' } }],
		},
		{
			name: 'an exported var',
			code: `export var current = null`,
			errors: [{ messageId: 'mutableBinding', data: { kind: 'var', name: 'current' } }],
		},
		{
			name: 'a module-level Map and Set',
			code: `const cache = new Map(); export const seen = new Set()`,
			errors: [
				{ messageId: 'mutableValue', data: { name: 'cache', constructor: 'Map' } },
				{ messageId: 'mutableValue', data: { name: 'seen', constructor: 'Set' } },
			],
		},
		{
			name: 'a project class added to the list',
			code: `const store = new Registry()`,
			options: [{ mutableConstructors: ['Registry'] }],
			errors: [{ messageId: 'mutableValue', data: { name: 'store', constructor: 'Registry' } }],
		},
	],
})

const tsTester = createTsTester()

if (tsTester) {
	tsTester.run('no-module-state (TypeScript)', rule, {
		valid: [{ name: 'an ambient declaration', code: `declare let injected: string` }],
		invalid: [
			{
				name: 'a typed Map behind a type assertion',
				code: `const cache = new Map<string, Promise<number>>() as Map<string, Promise<number>>`,
				errors: [{ messageId: 'mutableValue', data: { name: 'cache', constructor: 'Map' } }],
			},
		],
	})
} else {
	skipWithoutParser('no-module-state (TypeScript)')
}

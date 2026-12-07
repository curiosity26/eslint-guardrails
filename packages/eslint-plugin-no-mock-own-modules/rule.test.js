'use strict'

const { createJsTester } = require('../../test-kit')
const rule = require('./rule')

createJsTester().run('no-mock-own-modules', rule, {
	valid: [
		{ name: 'mocking a package', code: `vi.mock('react-native-sound'); jest.mock('node:fs')` },
		{ name: 'a path that cannot be read statically', code: `vi.mock(somePath)` },
		{ name: 'other vi functions', code: `vi.fn(); vi.spyOn(console, 'error'); vi.importActual('./x')` },
		{
			name: 'an allowed wrapper around a native module',
			code: `vi.mock('@/bridge/nativeAudio')`,
			options: [{ allow: ['^@/bridge/'] }],
		},
	],
	invalid: [
		{
			name: 'a sibling module',
			code: `vi.mock('./getListItems', () => ({ getListItems: vi.fn() }))`,
			errors: [{ messageId: 'ownModule', data: { path: './getListItems' } }],
		},
		{
			name: 'an alias import and a parent import, with jest',
			code: `jest.mock('@/api/fetchListItems'); jest.doMock('../shared/formatDate')`,
			errors: [
				{ messageId: 'ownModule', data: { path: '@/api/fetchListItems' } },
				{ messageId: 'ownModule', data: { path: '../shared/formatDate' } },
			],
		},
		{
			name: 'the import() form',
			code: `vi.mock(import('./isListItem'))`,
			errors: [{ messageId: 'ownModule', data: { path: './isListItem' } }],
		},
		{
			name: 'a project-specific alias',
			code: `vi.mock('#app/store')`,
			options: [{ ownPatterns: ['^#app/'] }],
			errors: [{ messageId: 'ownModule', data: { path: '#app/store' } }],
		},
	],
})

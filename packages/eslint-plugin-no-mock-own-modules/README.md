# @curiosity26/eslint-plugin-no-mock-own-modules

Disallow mocking modules the project owns.

A test that mocks the project's own modules checks how the code is wired together, not what it does. It keeps passing when the real module breaks. Replace only what's outside the project's control: the network, the clock, native modules.

This plugin holds one rule, `@curiosity26/no-mock-own-modules/no-mock-own-modules`. It supports ESLint 8, 9 and 10.

## Install

```bash
npm install --save-dev @curiosity26/eslint-plugin-no-mock-own-modules
```

## Use

Flat config (`eslint.config.js`):

```js
const plugin = require('@curiosity26/eslint-plugin-no-mock-own-modules')

module.exports = [
	plugin.configs.recommended,
]
```

Or set it up yourself, to choose the severity, the files and the options:

```js
const plugin = require('@curiosity26/eslint-plugin-no-mock-own-modules')

module.exports = [
	{
		plugins: { '@curiosity26/no-mock-own-modules': plugin },
		rules: {
			'@curiosity26/no-mock-own-modules/no-mock-own-modules': ['error', { ownPatterns: ['...'] }],
		},
	},
]
```

`.eslintrc` (ESLint 8):

```json
{
	"extends": ["plugin:@curiosity26/no-mock-own-modules/recommended-legacy"]
}
```

The recommended configs turn the rule on as a warning. To skip files or folders, use your ESLint config's own `files` and `ignores`.

## Options

| Option | Type | Default | What it does |
| --- | --- | --- | --- |
| `ownPatterns` | string[] | `^\\.{1,2}(/\|$)`, `^@/`, `^~/` | Regular expressions for module paths that belong to the project. Setting this replaces the defaults. |
| `allow` | string[] | none | Regular expressions for own modules that may be mocked anyway, such as a thin wrapper around a native module. |
| `mockFunctions` | string[] | `vi.mock`, `vi.doMock`, `jest.mock`, `jest.doMock` | The mocking calls to check. |

## Examples

Reported:

```ts
vi.mock('./getListItems', () => ({
	getListItems: vi.fn(() => Promise.resolve([])),
}))
```

Not reported:

```ts
// Fake the network instead, and let the real module run.
fetchMock.mockResponse(JSON.stringify([{ id: '1', label: 'Banana' }]))
```

## Notes

- Only paths written as a string, a plain template literal, or `import('...')` are checked.

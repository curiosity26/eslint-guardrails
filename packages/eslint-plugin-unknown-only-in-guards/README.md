# @curiosity26/eslint-plugin-unknown-only-in-guards

Allow `unknown` only as a type guard's parameter, a caught error, or a raw value on its way into a guard.

`unknown` is how unchecked data enters a program. If it can be passed around, returned and stored, the check that should happen at the boundary gets put off or skipped. This rule keeps `unknown` at the edges, where a guard turns it into a real type.

This plugin holds one rule, `@curiosity26/unknown-only-in-guards/unknown-only-in-guards`. It supports ESLint 8, 9 and 10.

## Install

```bash
npm install --save-dev @curiosity26/eslint-plugin-unknown-only-in-guards
```

This rule checks TypeScript syntax, so the project needs `@typescript-eslint/parser` (a peer dependency).

## Use

Flat config (`eslint.config.js`):

```js
const plugin = require('@curiosity26/eslint-plugin-unknown-only-in-guards')

module.exports = [
	plugin.configs.recommended,
]
```

Or set it up yourself, to choose the severity, the files and the options:

```js
const plugin = require('@curiosity26/eslint-plugin-unknown-only-in-guards')

module.exports = [
	{
		plugins: { '@curiosity26/unknown-only-in-guards': plugin },
		rules: {
			'@curiosity26/unknown-only-in-guards/unknown-only-in-guards': ['error', { guardPattern: '^check[A-Z]' }],
		},
	},
]
```

`.eslintrc` (ESLint 8):

```json
{
	"extends": ["plugin:@curiosity26/unknown-only-in-guards/recommended-legacy"]
}
```

The recommended configs turn the rule on as a warning. To skip files or folders, use your ESLint config's own `files` and `ignores`.

## Options

| Option | Type | Default | What it does |
| --- | --- | --- | --- |
| `guardPattern` | string | `^(is\|assert)[A-Z]` | Regular expression for function names treated as guards. A function that returns `value is T` or `asserts value is T` is always a guard. |
| `allowedParameterNames` | string[] | `error`, `err`, `e`, `cause`, `reason` | Parameter names that may be `unknown` in any function, for code that handles caught errors. |
| `allowVariables` | boolean | `true` | Allow `const data: unknown = ...`, the usual way to hold a raw value for the one line before it goes into a guard. |
| `allowNested` | boolean | `true` | Allow `unknown` inside another type, such as `Record<string, unknown>`, `unknown[]` or `T extends unknown`. |

## Examples

Reported:

```ts
export const save = (answer: unknown): void => {
	send(answer)
}

export const parse = (text: string): unknown => JSON.parse(text)

const items = data as unknown as ListItem[]
```

Not reported:

```ts
export const isListItem = (value: unknown): value is ListItem => {
	// ...checks every field
}

const data: unknown = await response.json()

if (!isListItem(data)) {
	throw new Error('Unexpected response')
}
```

## Notes

- The rule only looks at where `unknown` is written. It doesn't need type information, so it works without a typed lint setup.
- TypeScript itself already stops code from reading properties off an `unknown` value.

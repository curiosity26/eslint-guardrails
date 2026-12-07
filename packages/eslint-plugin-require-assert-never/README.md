# @curiosity26/eslint-plugin-require-assert-never

Require a switch on a union to end with a default case that calls assertNever.

A `default` that returns something quietly handles every member the `switch` doesn't name, including ones added later. Ending with `default: return assertNever(value)` turns a missed member into a compile error, and into a thrown error if an unexpected value arrives at runtime.

This plugin holds one rule, `@curiosity26/require-assert-never/require-assert-never`. It supports ESLint 8, 9 and 10.

## Install

```bash
npm install --save-dev @curiosity26/eslint-plugin-require-assert-never
```

By default this rule uses type information, so the project needs `@typescript-eslint/parser` and `typescript` (peer dependencies) and a typed lint setup. See the notes for what happens without one.

## Use

Flat config (`eslint.config.js`):

```js
const plugin = require('@curiosity26/eslint-plugin-require-assert-never')

module.exports = [
	plugin.configs.recommended,
]
```

Or set it up yourself, to choose the severity, the files and the options:

```js
const plugin = require('@curiosity26/eslint-plugin-require-assert-never')

module.exports = [
	{
		plugins: { '@curiosity26/require-assert-never': plugin },
		rules: {
			'@curiosity26/require-assert-never/require-assert-never': ['error', { helperNames: ['...'] }],
		},
	},
]
```

`.eslintrc` (ESLint 8):

```json
{
	"extends": ["plugin:@curiosity26/require-assert-never/recommended-legacy"]
}
```

The recommended configs turn the rule on as a warning. To skip files or folders, use your ESLint config's own `files` and `ignores`.

## Options

| Option | Type | Default | What it does |
| --- | --- | --- | --- |
| `helperNames` | string[] | `assertNever` | Names of the exhaustiveness helpers a default case may call. The first is used in messages. |
| `unionsOnly` | boolean | `true` | Check only switches on a union of literals, which needs type information. When `false`, every switch is checked and no type information is needed. |

## Examples

Reported:

```ts
switch (state.status) {
	case 'saving':
		return 'Saving…'
	default:
		return ''
}
```

Not reported:

```ts
switch (state.status) {
	case 'idle':
		return ''
	case 'saving':
		return 'Saving…'
	default:
		return assertNever(state)
}
```

## Notes

- With `unionsOnly: true`, the rule needs typed linting: `@typescript-eslint/parser` with `projectService: true` or `project` set in `parserOptions`. In a file without type information, such as a JavaScript file, it reports nothing instead of failing.
- It pairs with `@typescript-eslint/switch-exhaustiveness-check`, which reports the missing cases themselves.

# @curiosity26/eslint-plugin-hook-naming

Require exported hooks to be named for their domain and to return a named result type.

A hook named `useDataList` that returns `UseDataListResult` says what it's for, and gives its return value a name that shows up in editor hints and compiler errors.

This plugin holds one rule, `@curiosity26/hook-naming/hook-naming`. It supports ESLint 8, 9 and 10.

## Install

```bash
npm install --save-dev @curiosity26/eslint-plugin-hook-naming
```

It works in JavaScript files. To check TypeScript files, the project needs `@typescript-eslint/parser` (an optional peer dependency).

## Use

Flat config (`eslint.config.js`):

```js
const plugin = require('@curiosity26/eslint-plugin-hook-naming')

module.exports = [
	plugin.configs.recommended,
]
```

Or set it up yourself, to choose the severity, the files and the options:

```js
const plugin = require('@curiosity26/eslint-plugin-hook-naming')

module.exports = [
	{
		plugins: { '@curiosity26/hook-naming': plugin },
		rules: {
			'@curiosity26/hook-naming/hook-naming': ['error', { requireResultType: false }],
		},
	},
]
```

`.eslintrc` (ESLint 8):

```json
{
	"extends": ["plugin:@curiosity26/hook-naming/recommended-legacy"]
}
```

The recommended configs turn the rule on as a warning. To skip files or folders, use your ESLint config's own `files` and `ignores`.

## Options

| Option | Type | Default | What it does |
| --- | --- | --- | --- |
| `requireResultType` | boolean | `true` | Require an explicit return type named `Use<Name>Result`. Only checked in TypeScript files. |
| `allowSimpleReturn` | boolean | `true` | Skip the named type when the hook returns a primitive, a tuple, or an array or union of those. |
| `bannedNames` | string[] | `useData`, `useHelper`, `useHelpers`, `useUtil`, `useUtils`, `useStuff`, `useLogic` | Hook names too vague to allow. Setting this replaces the defaults. |

## Examples

Reported:

```tsx
export const useData = (listId: string) => {
	// ...
	return { items, query }
}
```

Not reported:

```tsx
export type UseDataListResult = {
	readonly items: readonly ListItem[]
	readonly query: string
}

export const useDataList = (listId: string): UseDataListResult => {
	// ...
}
```

## Notes

- Only exported hooks are checked.
- In JavaScript files only the name is checked.

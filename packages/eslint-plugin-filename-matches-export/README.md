# @curiosity26/eslint-plugin-filename-matches-export

Require a file to be named after the one thing it exports.

When every file is named after its export, anyone looking for a function or component can find it by file name, and a file can't quietly collect unrelated exports.

This plugin holds one rule, `@curiosity26/filename-matches-export/filename-matches-export`. It supports ESLint 8, 9 and 10.

## Install

```bash
npm install --save-dev @curiosity26/eslint-plugin-filename-matches-export
```

It works in JavaScript files. To check TypeScript files, the project needs `@typescript-eslint/parser` (an optional peer dependency).

## Use

Flat config (`eslint.config.js`):

```js
const plugin = require('@curiosity26/eslint-plugin-filename-matches-export')

module.exports = [
	plugin.configs.recommended,
]
```

Or set it up yourself, to choose the severity, the files and the options:

```js
const plugin = require('@curiosity26/eslint-plugin-filename-matches-export')

module.exports = [
	{
		plugins: { '@curiosity26/filename-matches-export': plugin },
		rules: {
			'@curiosity26/filename-matches-export/filename-matches-export': ['error', { maxValueExports: 3 }],
		},
	},
]
```

`.eslintrc` (ESLint 8):

```json
{
	"extends": ["plugin:@curiosity26/filename-matches-export/recommended-legacy"]
}
```

The recommended configs turn the rule on as a warning. To skip files or folders, use your ESLint config's own `files` and `ignores`.

## Options

| Option | Type | Default | What it does |
| --- | --- | --- | --- |
| `maxValueExports` | integer | `1` | How many non-type exports a file may have. Raise it to keep the naming check but relax the one-export rule. |
| `allowTypeCompanions` | boolean | `true` | Let a file also export types, such as `FooProps` beside `Foo`. When `false`, types count toward `maxValueExports`. |
| `ignorePatterns` | string[] | index, types, test, spec, stories, config and `.d.ts` files | Regular expressions matched against the file name. Files that match are skipped. Setting this replaces the defaults. |

## Examples

Reported:

```ts
// MyComponent.tsx
export const helper = (value: string) => value.trim()

export const MyBadlyNamedComponent = () => null
```

Not reported:

```ts
// MyComponent.tsx
const helper = (value: string) => value.trim()

export type MyComponentProps = { readonly name: string }

export const MyComponent = ({ name }: MyComponentProps) => null
```

## Notes

- Barrel files that only re-export from other files (`export { x } from './x'`) are left alone.
- Overload signatures count as one export, and so does a `const` that shares its name with a type.
- A file with no value exports and exactly one type is named after that type.

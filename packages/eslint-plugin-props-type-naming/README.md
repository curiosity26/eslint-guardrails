# @curiosity26/eslint-plugin-props-type-naming

Require a component's props type to be named after the component and exported from its file.

A props type named `<Component>Props`, exported beside its component, is easy to find and to reuse in wrappers and tests. An inline or oddly named props type is neither.

This plugin holds one rule, `@curiosity26/props-type-naming/props-type-naming`. It supports ESLint 8, 9 and 10.

## Install

```bash
npm install --save-dev @curiosity26/eslint-plugin-props-type-naming
```

This rule checks TypeScript syntax, so the project needs `@typescript-eslint/parser` (a peer dependency).

## Use

Flat config (`eslint.config.js`):

```js
const plugin = require('@curiosity26/eslint-plugin-props-type-naming')

module.exports = [
	plugin.configs.recommended,
]
```

Or set it up yourself, to choose the severity, the files and the options:

```js
const plugin = require('@curiosity26/eslint-plugin-props-type-naming')

module.exports = [
	{
		plugins: { '@curiosity26/props-type-naming': plugin },
		rules: {
			'@curiosity26/props-type-naming/props-type-naming': ['error', { suffix: '^check[A-Z]' }],
		},
	},
]
```

`.eslintrc` (ESLint 8):

```json
{
	"extends": ["plugin:@curiosity26/props-type-naming/recommended-legacy"]
}
```

The recommended configs turn the rule on as a warning. To skip files or folders, use your ESLint config's own `files` and `ignores`.

## Options

| Option | Type | Default | What it does |
| --- | --- | --- | --- |
| `suffix` | string | `Props` | What the props type name ends with. |
| `requireExport` | boolean | `true` | Require the props type to be exported from the component's file. |
| `componentTypes` | string[] | `FC`, `FunctionComponent` | Type names that mark a variable as a component, as in `const Foo: FC<FooProps>`. |

## Examples

Reported:

```tsx
type SomeProps = { readonly name: string }

export const MyComponent: FC<SomeProps> = ({ name }) => <div>{name}</div>
```

Not reported:

```tsx
export type MyComponentProps = { readonly name: string }

export const MyComponent: FC<MyComponentProps> = ({ name }) => <div>{name}</div>
```

## Notes

- A variable annotated with one of `componentTypes` is always checked. A function with an uppercase name and a typed first parameter is checked only in `.tsx` and `.jsx` files.
- Components with no props are skipped.

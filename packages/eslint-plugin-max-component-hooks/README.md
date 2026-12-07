# @curiosity26/eslint-plugin-max-component-hooks

Limit how many state hooks and effects one component holds before the logic moves into a custom hook.

A component with a little state of its own is fine. Past a couple of state hooks and one effect, it's doing a hook's job, and the logic is easier to read, reuse and test in a `use<Domain>` hook.

This plugin holds one rule, `@curiosity26/max-component-hooks/max-component-hooks`. It supports ESLint 8, 9 and 10.

## Install

```bash
npm install --save-dev @curiosity26/eslint-plugin-max-component-hooks
```

## Use

Flat config (`eslint.config.js`):

```js
const plugin = require('@curiosity26/eslint-plugin-max-component-hooks')

module.exports = [
	plugin.configs.recommended,
]
```

Or set it up yourself, to choose the severity, the files and the options:

```js
const plugin = require('@curiosity26/eslint-plugin-max-component-hooks')

module.exports = [
	{
		plugins: { '@curiosity26/max-component-hooks': plugin },
		rules: {
			'@curiosity26/max-component-hooks/max-component-hooks': ['error', { maxState: 3 }],
		},
	},
]
```

`.eslintrc` (ESLint 8):

```json
{
	"extends": ["plugin:@curiosity26/max-component-hooks/recommended-legacy"]
}
```

The recommended configs turn the rule on as a warning. To skip files or folders, use your ESLint config's own `files` and `ignores`.

## Options

| Option | Type | Default | What it does |
| --- | --- | --- | --- |
| `maxState` | integer | `2` | How many state hook calls a component may make. |
| `maxEffects` | integer | `1` | How many effect hook calls a component may make. |
| `stateHooks` | string[] | `useState`, `useReducer` | Hook names counted as state. Add project wrappers here. |
| `effectHooks` | string[] | `useEffect`, `useLayoutEffect` | Hook names counted as effects. |

## Examples

Reported:

```tsx
const Editor = () => {
	const [title, setTitle] = useState('')
	const [tracks, setTracks] = useState([])
	const [isDirty, setIsDirty] = useState(false)

	useEffect(() => { /* ... */ })
	useEffect(() => { /* ... */ })

	return <form />
}
```

Not reported:

```tsx
const Editor = () => {
	const { title, tracks, isDirty, save } = useEditor()

	return <form />
}
```

## Notes

- A component is any function whose name starts with an uppercase letter, including ones wrapped in `memo`, `forwardRef` or `observer`.
- Custom hooks (`use*` functions) are never limited.

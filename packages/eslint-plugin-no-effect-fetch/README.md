# @curiosity26/eslint-plugin-no-effect-fetch

Disallow fetching data inside a component's effect.

Fetching in `useEffect` means hand-written loading and error state, and a race when the inputs change faster than the responses arrive. Read data with `use()` under Suspense, or call a hook that owns the fetching.

This plugin holds one rule, `@curiosity26/no-effect-fetch/no-effect-fetch`. It supports ESLint 8, 9 and 10.

## Install

```bash
npm install --save-dev @curiosity26/eslint-plugin-no-effect-fetch
```

## Use

Flat config (`eslint.config.js`):

```js
const plugin = require('@curiosity26/eslint-plugin-no-effect-fetch')

module.exports = [
	plugin.configs.recommended,
]
```

Or set it up yourself, to choose the severity, the files and the options:

```js
const plugin = require('@curiosity26/eslint-plugin-no-effect-fetch')

module.exports = [
	{
		plugins: { '@curiosity26/no-effect-fetch': plugin },
		rules: {
			'@curiosity26/no-effect-fetch/no-effect-fetch': ['error', { fetchFunctions: ['...'] }],
		},
	},
]
```

`.eslintrc` (ESLint 8):

```json
{
	"extends": ["plugin:@curiosity26/no-effect-fetch/recommended-legacy"]
}
```

The recommended configs turn the rule on as a warning. To skip files or folders, use your ESLint config's own `files` and `ignores`.

## Options

| Option | Type | Default | What it does |
| --- | --- | --- | --- |
| `fetchFunctions` | string[] | `^fetch$`, `^fetch[A-Z]`, `^load[A-Z]`, `^axios(\\.\|$)` | Regular expressions for calls treated as fetching. Each is tested against the whole call name (`axios.get`) and its last part (`get`). Setting this replaces the defaults. |
| `effectHooks` | string[] | `useEffect`, `useLayoutEffect` | Hook names treated as effects. |
| `allowInHooks` | boolean | `true` | Allow fetching in an effect inside a custom `use*` hook. When `false`, hooks are checked too. |

## Examples

Reported:

```tsx
const DataList = ({ listId }) => {
	const [items, setItems] = useState([])

	useEffect(() => {
		fetchListItems(listId).then(setItems)
	}, [listId])

	return <ul />
}
```

Not reported:

```tsx
const DataListContent = ({ listId }) => {
	const items = use(getListItems(listId))

	return <ul />
}
```

## Notes

- The rule matches calls by name, so it can't tell whether a function really fetches. Projects whose data functions have other names should set `fetchFunctions`.
- Calls inside functions defined in the effect, such as an inner `async` function, are checked too.

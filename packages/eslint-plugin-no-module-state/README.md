# @curiosity26/eslint-plugin-no-module-state

Disallow mutable state at the top level of a module.

A `let` or a `Map` at the top of a file outlives the component tree. It survives unmounts and hot reloads, leaks from one test into the next, and changes without React knowing, so nothing re-renders.

This plugin holds one rule, `@curiosity26/no-module-state/no-module-state`. It supports ESLint 8, 9 and 10.

## Install

```bash
npm install --save-dev @curiosity26/eslint-plugin-no-module-state
```

## Use

Flat config (`eslint.config.js`):

```js
const plugin = require('@curiosity26/eslint-plugin-no-module-state')

module.exports = [
	plugin.configs.recommended,
]
```

Or set it up yourself, to choose the severity, the files and the options:

```js
const plugin = require('@curiosity26/eslint-plugin-no-module-state')

module.exports = [
	{
		plugins: { '@curiosity26/no-module-state': plugin },
		rules: {
			'@curiosity26/no-module-state/no-module-state': ['error', { mutableConstructors: ['...'] }],
		},
	},
]
```

`.eslintrc` (ESLint 8):

```json
{
	"extends": ["plugin:@curiosity26/no-module-state/recommended-legacy"]
}
```

The recommended configs turn the rule on as a warning. To skip files or folders, use your ESLint config's own `files` and `ignores`.

## Options

| Option | Type | Default | What it does |
| --- | --- | --- | --- |
| `mutableConstructors` | string[] | `Map`, `Set`, `WeakMap`, `WeakSet`, `Array` | Constructors whose instances count as mutable state when created at the top level with `new`. Setting this replaces the defaults. |

## Examples

Reported:

```ts
let isRecording = false

const cache = new Map<string, Promise<Item[]>>()
```

Not reported:

```ts
const maxCachedLists = 20

export const RecorderProvider = ({ children }) => {
	const [isRecording, setIsRecording] = useState(false)
	// ...
}
```

## Notes

- This rule is meant for UI code. Turn it on for component and hook files with your config's `files`, and leave it off for data-access files that hold a deliberate cache.
- It flags `let` and `var` declarations and `new` calls. It doesn't flag object or array literals, which are usually constants.

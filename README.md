# eslint-guardrails

Single-rule ESLint plugins that enforce parts of the [ts-agent-guardrails](https://github.com/curiosity26/ts-agent-guardrails) code style guide.

Each rule is its own npm package, with its own version, published on its own. Install only the ones your team wants. Nothing here is required by the guide: linting is a matter of team preference, and these rules are suggestions.

## Packages

| Package | For | What the rule does | Needs beyond ESLint |
| --- | --- | --- | --- |
| [`@curiosity26/eslint-plugin-filename-matches-export`](packages/eslint-plugin-filename-matches-export) | TypeScript and JavaScript | Require a file to be named after the one thing it exports | Nothing (TypeScript parser optional) |
| [`@curiosity26/eslint-plugin-unknown-only-in-guards`](packages/eslint-plugin-unknown-only-in-guards) | TypeScript | Allow `unknown` only as a type guard's parameter, a caught error, or a raw value on its way into a guard | TypeScript parser |
| [`@curiosity26/eslint-plugin-max-component-hooks`](packages/eslint-plugin-max-component-hooks) | React | Limit how many state hooks and effects one component holds before the logic moves into a custom hook | Nothing |
| [`@curiosity26/eslint-plugin-no-effect-fetch`](packages/eslint-plugin-no-effect-fetch) | React | Disallow fetching data inside a component's effect | Nothing |
| [`@curiosity26/eslint-plugin-hook-naming`](packages/eslint-plugin-hook-naming) | React | Require exported hooks to be named for their domain and to return a named result type | Nothing (TypeScript parser optional) |
| [`@curiosity26/eslint-plugin-no-module-state`](packages/eslint-plugin-no-module-state) | TypeScript and JavaScript | Disallow mutable state at the top level of a module | Nothing |
| [`@curiosity26/eslint-plugin-no-mock-own-modules`](packages/eslint-plugin-no-mock-own-modules) | Testing | Disallow mocking modules the project owns | Nothing |
| [`@curiosity26/eslint-plugin-require-assert-never`](packages/eslint-plugin-require-assert-never) | TypeScript | Require a switch on a union to end with a default case that calls assertNever | TypeScript parser and type information |
| [`@curiosity26/eslint-plugin-props-type-naming`](packages/eslint-plugin-props-type-naming) | React | Require a component's props type to be named after the component and exported from its file | TypeScript parser |

Every package supports ESLint 8, 9 and 10, in both flat config and `.eslintrc`. Each package's README has its options and examples.

## Using a rule

```bash
npm install --save-dev @curiosity26/eslint-plugin-max-component-hooks
```

Flat config:

```js
const maxComponentHooks = require('@curiosity26/eslint-plugin-max-component-hooks')

module.exports = [
	maxComponentHooks.configs.recommended,
]
```

`.eslintrc` (ESLint 8):

```json
{
	"extends": ["plugin:@curiosity26/max-component-hooks/recommended-legacy"]
}
```

Each plugin's recommended config turns its rule on as a **warning**. To make it an error, to pass options, or to limit it to some files, configure the rule yourself as the package README shows. The rule ID is the package's short name twice: `@curiosity26/max-component-hooks/max-component-hooks`.

The rules have no "ignore these files" options. Use your ESLint config's own `files` and `ignores` for that.

## How the repo is organized

```
packages/eslint-plugin-<rule>/
  index.js        the plugin: one rule and two recommended configs
  rule.js         the rule
  rule.test.js    its tests
  package.json    name, version and peer dependencies
  README.md
test-kit/         shared test helpers and the checks every package must pass (not published)
.changeset/       pending version bumps
```

The packages are plain CommonJS with no build step, and they don't depend on each other.

Rules that read TypeScript syntax declare `@typescript-eslint/parser` as a peer dependency. `require-assert-never` also declares `typescript`, because it uses type information by default. In a file without type information it reports nothing rather than failing.

## Development

```bash
npm install
npm test
```

Tests use ESLint's own `RuleTester` with Node's test runner. Tests that need the TypeScript parser are skipped when it isn't installed. CI sets `REQUIRE_TS_PARSER=1`, which makes a missing parser a failure, and runs everything against ESLint 8, 9 and 10.

To add a rule, copy a package folder, rename it, and write `rule.js` and `rule.test.js`. `test-kit/plugins.test.js` checks every package for the same shape: one rule named after the package, both recommended configs, an options schema, and a README row for every option.

## Versioning and publishing

Versions are managed with [Changesets](https://github.com/changesets/changesets), independently for each package.

1. In a pull request that changes a package, run `npm run changeset`, pick the packages it affects, and say whether each change is a patch, minor or major.
2. To cut releases, run `npm run version-packages`. It bumps only the affected packages and writes their changelogs. Commit the result.
3. Run the **Release** workflow from the Actions tab. It publishes every package whose version isn't on npm yet. It needs an `NPM_TOKEN` repository secret that can publish to the `@curiosity26` scope.

## Status

Verified by running the tests against ESLint 10:

- `max-component-hooks`, `no-effect-fetch`, `no-module-state` and `no-mock-own-modules`, in full;
- the JavaScript cases of `filename-matches-export` and `hook-naming`, and the untyped mode of `require-assert-never`;
- every plugin loads in a real ESLint run with its recommended flat config.

**Not yet run anywhere**: every test that needs `@typescript-eslint/parser`. That covers all of `unknown-only-in-guards` and `props-type-naming`, the typed mode of `require-assert-never`, and the TypeScript cases of the others. They were written without access to the parser, so their first run is in CI. ESLint 8 and 9 are also first exercised in CI, and nothing has been published to npm.

## License

MIT. See [LICENSE](LICENSE).
